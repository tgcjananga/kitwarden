import type { Diagnostic } from './diagnostics.ts';
import type { FsAdapter } from './fs-adapter.ts';
import { lintSkill } from './lint.ts';
import { collisionKey, invalidFolderNameReason, isReservedName } from './names.ts';
import { parseSkill } from './parse-skill.ts';
import { baseName, joinPath, parentDir, resolvePathTemplate, type PathContext } from './paths.ts';
import { LIMITS } from './fields.ts';
import type { AgentAdapter, ScopeDefinition, ScopeKind } from './types.ts';

export type SkillOverride = 'on' | 'name-only' | 'user-invocable-only' | 'off';
const OVERRIDE_VALUES: ReadonlySet<string> = new Set([
  'on',
  'name-only',
  'user-invocable-only',
  'off',
]);

/**
 * - `active`:   loads under its name
 * - `shadowed`: a same-named skill in a higher-precedence scope wins
 * - `off`:      turned off with `skillOverrides`
 * - `invalid`:  the agent refuses to load it (bad folder name, reserved name)
 */
export type SkillStatus = 'active' | 'shadowed' | 'off' | 'invalid';

export interface SkillScopeRef {
  kind: ScopeKind;
  label: string;
  /** Skills directory this skill was found in. */
  root: string;
  writable: boolean;
}

export interface SkillRecord {
  /** Absolute path of the skill folder; unique per inspection. */
  id: string;
  folderName: string;
  file: string;
  scope: SkillScopeRef;
  name: string;
  nameSource: 'frontmatter' | 'folder';
  /** Name the user types after `/`. Differs from `name` for renamed synced skills. */
  invokeAs: string;
  description: string | null;
  descriptionSource: 'frontmatter' | 'body' | 'none';
  whenToUse: string | null;
  disableModelInvocation: boolean;
  userInvocable: boolean;
  fields: Record<string, unknown>;
  bodyLines: number;
  status: SkillStatus;
  /** `id` of the skill that hides this one. */
  shadowedBy: string | null;
  override: { value: SkillOverride; source: string } | null;
  /** What Claude gets in its skill listing on every turn. */
  context: SkillContext;
  diagnostics: Diagnostic[];
}

export interface SkillContext {
  /** Whether the skill appears in the listing Claude sees. */
  listed: boolean;
  /** The listing text, or `null` when not listed. */
  text: string | null;
  truncated: boolean;
  /** Rough token estimate (characters / 4). */
  estimatedTokens: number;
}

export interface ScopeReport {
  kind: ScopeKind;
  label: string;
  writable: boolean;
  /** Directories scanned for this scope (several when walking up to the git root). */
  paths: string[];
  exists: boolean;
  skillCount: number;
}

export interface Inspection {
  agent: { id: string; displayName: string };
  project: string | null;
  scopes: ScopeReport[];
  skills: SkillRecord[];
  /** Problems outside individual skills (unreadable settings, plugin folders). */
  notes: Diagnostic[];
}

export interface InspectOptions extends PathContext {
  fs: FsAdapter;
}

/** Scan every scope of an agent and work out which skills load, and why. */
export async function inspect(adapter: AgentAdapter, options: InspectOptions): Promise<Inspection> {
  const { fs } = options;
  const notes: Diagnostic[] = [];
  const scopes: ScopeReport[] = [];
  const found: Array<SkillRecord & { precedence: number }> = [];
  // A folder can belong to two scopes (project = home folder): read it only for the first.
  const scanned = new Set<string>();

  for (const [scopeIndex, scope] of adapter.scopes.entries()) {
    const roots = await scopeRoots(scope, options);
    const report: ScopeReport = {
      kind: scope.kind,
      label: scope.label,
      writable: scope.writable,
      paths: roots,
      exists: false,
      skillCount: 0,
    };

    for (const [rootIndex, root] of roots.entries()) {
      if (!(await fs.exists(root))) continue;
      report.exists = true;
      if (scanned.has(root)) continue;
      scanned.add(root);

      const dirs = scope.layout === 'bucketed' ? await subdirs(fs, root, scope) : [root];
      for (const dir of dirs) {
        for (const folder of await subdirs(fs, dir, scope)) {
          const record = await readSkill(fs, folder, scope, dir, notes);
          if (!record) continue;
          found.push({ ...record, precedence: scopeIndex * 1000 + rootIndex });
          report.skillCount++;
        }
      }
    }
    scopes.push(report);
  }

  const overrides = await readOverrides(adapter, options, notes);
  resolve(found, overrides);

  found.sort((a, b) => a.precedence - b.precedence || a.name.localeCompare(b.name));
  const skills = found.map(({ precedence: _precedence, ...rest }) => rest);

  return {
    agent: { id: adapter.id, displayName: adapter.displayName },
    project: options.project ?? null,
    scopes,
    skills,
    notes,
  };
}

export interface InspectionSummary {
  /** Skills per status. */
  byStatus: Record<SkillStatus, number>;
  /** Estimated tokens the listed skills add to every turn. */
  tokens: number;
}

/** Totals shown by the CLI `list` command and the UI header. */
export function summarize(result: Inspection): InspectionSummary {
  const byStatus: Record<SkillStatus, number> = { active: 0, shadowed: 0, off: 0, invalid: 0 };
  let tokens = 0;
  for (const skill of result.skills) {
    byStatus[skill.status]++;
    tokens += skill.context.estimatedTokens;
  }
  return { byStatus, tokens };
}

async function scopeRoots(
  scope: ScopeDefinition,
  ctx: PathContext & { fs: FsAdapter },
): Promise<string[]> {
  const first = resolvePathTemplate(scope.root, ctx);
  if (first === null) return [];
  if (!scope.walkUpToGitRoot || ctx.project === undefined) return [first];

  // Collect the project dir and its parents up to (and including) the git root.
  const dirs: string[] = [];
  let current: string | null = ctx.project;
  let foundGitRoot = false;
  while (current !== null) {
    dirs.push(current);
    if (await ctx.fs.exists(joinPath(current, '.git'))) {
      foundGitRoot = true;
      break;
    }
    current = parentDir(current);
  }
  const chain = foundGitRoot ? dirs : [ctx.project];
  return chain
    .map((dir) => resolvePathTemplate(scope.root, { ...ctx, project: dir }))
    .filter((p): p is string => p !== null);
}

async function subdirs(fs: FsAdapter, dir: string, scope: ScopeDefinition): Promise<string[]> {
  const exclude = new Set((scope.exclude ?? []).map((e) => e.toLowerCase()));
  let entries;
  try {
    entries = await fs.readDir(dir);
  } catch {
    return [];
  }
  return entries
    .filter((e) => (e.kind === 'directory' || e.kind === 'symlink') && !e.name.startsWith('.'))
    .filter((e) => !exclude.has(e.name.toLowerCase()))
    .map((e) => joinPath(dir, e.name))
    .sort();
}

async function readSkill(
  fs: FsAdapter,
  folder: string,
  scope: ScopeDefinition,
  root: string,
  notes: Diagnostic[],
): Promise<SkillRecord | null> {
  const folderName = baseName(folder);
  const file = joinPath(folder, 'SKILL.md');

  if (await fs.exists(joinPath(folder, '.claude-plugin', 'plugin.json'))) {
    notes.push({
      code: 'skills-dir-plugin',
      severity: 'info',
      message: `${folder} has .claude-plugin/plugin.json, so it loads as a plugin, not a skill.`,
    });
    return null;
  }
  if (!(await fs.exists(file))) return null;

  let text: string;
  try {
    text = await fs.readText(file);
  } catch (error) {
    notes.push({
      code: 'skill-unreadable',
      severity: 'error',
      message: `Cannot read ${file}: ${(error as Error).message}`,
    });
    return null;
  }

  const parsed = parseSkill(text, folderName);
  const diagnostics = [...parsed.diagnostics, ...lintSkill(parsed, folderName)];

  let status: SkillStatus = 'active';
  const badFolder = invalidFolderNameReason(folderName);
  if (badFolder) {
    status = 'invalid';
    diagnostics.unshift({
      code: 'folder-name-invalid',
      severity: 'error',
      message: `Folder name ${badFolder}. Claude Code will not load this skill.`,
    });
  } else if (scope.kind !== 'plugin' && scope.kind !== 'synced' && isReservedName(parsed.name)) {
    status = 'invalid';
    diagnostics.unshift({
      code: 'name-reserved',
      severity: 'error',
      field: 'name',
      message: `\`${parsed.name}\` is reserved and does not load outside a plugin.`,
    });
  }

  return {
    id: folder,
    folderName,
    file,
    scope: { kind: scope.kind, label: scope.label, root, writable: scope.writable },
    name: parsed.name,
    nameSource: parsed.nameSource,
    invokeAs: parsed.name,
    description: parsed.description,
    descriptionSource: parsed.descriptionSource,
    whenToUse: parsed.whenToUse,
    disableModelInvocation: parsed.disableModelInvocation,
    userInvocable: parsed.userInvocable,
    fields: parsed.fields,
    bodyLines: parsed.bodyLines,
    status,
    shadowedBy: null,
    override: null,
    context: { listed: false, text: null, truncated: false, estimatedTokens: 0 },
    diagnostics,
  };
}

type OverrideMap = Map<string, { value: SkillOverride; source: string }>;

async function readOverrides(
  adapter: AgentAdapter,
  options: InspectOptions,
  notes: Diagnostic[],
): Promise<OverrideMap> {
  const overrides: OverrideMap = new Map();
  for (const template of adapter.settingsFiles ?? []) {
    const path = resolvePathTemplate(template, options);
    if (path === null || !(await options.fs.exists(path))) continue;

    let settings: unknown;
    try {
      settings = JSON.parse(await options.fs.readText(path));
    } catch (error) {
      notes.push({
        code: 'settings-invalid',
        severity: 'warning',
        message: `Cannot parse ${path}: ${(error as Error).message}`,
      });
      continue;
    }

    const map = (settings as { skillOverrides?: unknown } | null)?.skillOverrides;
    if (map === undefined) continue;
    if (map === null || typeof map !== 'object' || Array.isArray(map)) {
      notes.push({
        code: 'settings-invalid',
        severity: 'warning',
        message: `${path}: skillOverrides must be an object.`,
      });
      continue;
    }
    for (const [name, value] of Object.entries(map)) {
      if (typeof value === 'string' && OVERRIDE_VALUES.has(value)) {
        // Later files have higher precedence.
        overrides.set(collisionKey(name), { value: value as SkillOverride, source: path });
      } else {
        notes.push({
          code: 'settings-invalid',
          severity: 'warning',
          message: `${path}: skillOverrides.${name} must be one of on, name-only, user-invocable-only, off.`,
        });
      }
    }
  }
  return overrides;
}

function resolve(
  skills: Array<SkillRecord & { precedence: number }>,
  overrides: OverrideMap,
): void {
  const byKey = new Map<string, Array<SkillRecord & { precedence: number }>>();
  for (const skill of skills) {
    if (skill.status === 'invalid' || skill.scope.kind === 'synced') continue;
    const key = collisionKey(skill.name);
    byKey.set(key, [...(byKey.get(key) ?? []), skill]);
  }

  for (const group of byKey.values()) {
    group.sort((a, b) => a.precedence - b.precedence);
    const [winner, ...losers] = group;
    if (!winner) continue;
    for (const loser of losers) {
      loser.status = 'shadowed';
      loser.shadowedBy = winner.id;
      loser.diagnostics.unshift({
        code: 'shadowed',
        severity: 'warning',
        message: `Hidden: the ${winner.scope.label} skill "${winner.name}" (${winner.id}) wins on this name.`,
      });
    }
    if (losers.length > 0) {
      winner.diagnostics.unshift({
        code: 'shadows',
        severity: 'info',
        message: `Overrides ${losers.length} same-named skill(s) in: ${losers.map((l) => l.scope.label).join(', ')}.`,
      });
    }
  }

  // Synced skills never hide anything. Claude Code lists them as
  // `anthropic-skills:<name>` (observed in v2.1.33x); the short `/name` alias
  // only works when no other skill or command uses the name.
  for (const skill of skills) {
    if (skill.scope.kind !== 'synced' || skill.status === 'invalid') continue;
    skill.invokeAs = `anthropic-skills:${skill.name}`;
    if (byKey.has(collisionKey(skill.name))) {
      skill.diagnostics.unshift({
        code: 'synced-renamed',
        severity: 'info',
        message: `Another skill is named "${skill.name}", so the short /${skill.name} runs that one. Use /${skill.invokeAs}.`,
      });
    }
  }

  for (const skill of skills) {
    const override = overrides.get(collisionKey(skill.name)) ?? null;
    skill.override = override;
    if (skill.status === 'active' && override?.value === 'off') skill.status = 'off';
    skill.context = contextFor(skill);
  }
}

function contextFor(skill: SkillRecord): SkillContext {
  const none: SkillContext = { listed: false, text: null, truncated: false, estimatedTokens: 0 };
  if (skill.status !== 'active') return none;
  const mode = skill.override?.value ?? 'on';
  if (mode === 'user-invocable-only' || skill.disableModelInvocation) return none;

  let text = skill.invokeAs;
  let truncated = false;
  if (mode !== 'name-only' && skill.description) {
    let listing = skill.whenToUse ? `${skill.description} ${skill.whenToUse}` : skill.description;
    if (listing.length > LIMITS.listingChars) {
      listing = listing.slice(0, LIMITS.listingChars);
      truncated = true;
    }
    text = `${skill.invokeAs}: ${listing}`;
  }
  return { listed: true, text, truncated, estimatedTokens: Math.ceil(text.length / 4) };
}
