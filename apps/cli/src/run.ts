import { parseArgs } from 'node:util';
import { getAdapter } from '@kitwarden/adapters';
import {
  baseName,
  countBySeverity,
  inspect,
  joinPath,
  lintSkill,
  parentDir,
  parseSkill,
  resolvePath,
  type Diagnostic,
  type FsAdapter,
  type Inspection,
  type Platform,
  type SkillRecord,
} from '@kitwarden/core';
import pkg from '../package.json' with { type: 'json' };

export interface RunContext {
  fs: FsAdapter;
  home: string;
  cwd: string;
  platform: Platform;
  out: (line: string) => void;
  err: (line: string) => void;
  /** Starts the web UI server; provided by the real CLI entry point. */
  startUi?: (options: UiOptions) => Promise<number>;
}

export interface UiOptions {
  port: number;
  open: boolean;
  inspect: () => Promise<Inspection>;
  /** Directories that hold skills or settings, to watch for changes. */
  watch: () => Promise<WatchTarget[]>;
}

export interface WatchTarget {
  path: string;
  recursive: boolean;
}

const HELP = `kitwarden ${pkg.version}
See which agent skills load in your project, and why.

Usage:
  kitwarden          [--project <dir>] [--port <n>] [--no-open]   Open the web UI
  kitwarden list     [--project <dir>] [--json]   Skills that load here, and which are hidden
  kitwarden validate [path] [--strict] [--json]   Check SKILL.md files (exit 1 on errors)
  kitwarden scopes   [--project <dir>] [--json]   Where skills are loaded from
  kitwarden --version | --help

Options:
  -p, --project <dir>   Project to inspect (default: current directory)
      --json            Machine-readable output
      --strict          validate: also fail on warnings and show portability notes
      --port <n>        Web UI port (default: a free port)
      --no-open         Do not open the browser

validate with no path checks every skill Claude Code would load here.
validate <path> checks one skill folder, or every skill folder inside <path>.`;

/** Runs the CLI and returns the process exit code. */
export async function run(argv: string[], ctx: RunContext): Promise<number> {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      allowNegative: true,
      options: {
        help: { type: 'boolean', short: 'h' },
        version: { type: 'boolean', short: 'v' },
        json: { type: 'boolean' },
        strict: { type: 'boolean' },
        project: { type: 'string', short: 'p' },
        port: { type: 'string' },
        open: { type: 'boolean', default: true },
      },
    });
  } catch (error) {
    ctx.err((error as Error).message);
    return 2;
  }

  const { values, positionals } = parsed;
  const [command, target] = positionals;

  if (values.version) {
    ctx.out(pkg.version);
    return 0;
  }
  if (values.help || command === 'help') {
    ctx.out(HELP);
    return 0;
  }

  const project = resolvePath(ctx.cwd, values.project ?? '.');
  const json = values.json ?? false;

  switch (command ?? 'ui') {
    case 'ui': {
      if (!ctx.startUi) {
        ctx.err('The web UI is not available in this build.');
        return 2;
      }
      const port = values.port === undefined ? 0 : Number(values.port);
      if (!Number.isInteger(port) || port < 0 || port > 65535) {
        ctx.err(`Invalid --port: ${values.port}`);
        return 2;
      }
      return ctx.startUi({
        port,
        open: values.open ?? true,
        inspect: () => inspectHere(ctx, project),
        watch: async () => watchRoots(ctx, await inspectHere(ctx, project)),
      });
    }
    case 'list':
      return list(ctx, await inspectHere(ctx, project), json);
    case 'scopes':
      return scopes(ctx, await inspectHere(ctx, project), json);
    case 'validate':
      return target === undefined
        ? validateInspection(ctx, await inspectHere(ctx, project), values.strict ?? false, json)
        : validatePath(ctx, resolvePath(ctx.cwd, target), values.strict ?? false, json);
    default:
      ctx.err(`Unknown command: ${command}\n\n${HELP}`);
      return 2;
  }
}

function inspectHere(ctx: RunContext, project: string): Promise<Inspection> {
  const adapter = getAdapter('claude-code');
  if (!adapter) throw new Error('claude-code adapter missing');
  return inspect(adapter, { fs: ctx.fs, home: ctx.home, project, platform: ctx.platform });
}

/** Folders whose changes can alter the result: skill roots and settings folders. */
function watchRoots(ctx: RunContext, result: Inspection): WatchTarget[] {
  const targets: WatchTarget[] = result.scopes
    .flatMap((s) => s.paths)
    .map((path) => ({ path, recursive: true }));
  targets.push({ path: joinPath(ctx.home, '.claude'), recursive: false });
  if (result.project) {
    // Non-recursive: notice a new .claude folder or settings file without watching node_modules.
    targets.push({ path: result.project, recursive: false });
    targets.push({ path: joinPath(result.project, '.claude'), recursive: false });
  }
  return targets;
}

// --- list -------------------------------------------------------------------

function list(ctx: RunContext, result: Inspection, json: boolean): number {
  if (json) {
    ctx.out(JSON.stringify(result, null, 2));
    return 0;
  }

  ctx.out(`${result.agent.displayName} skills for ${result.project}`);
  ctx.out('');
  if (result.skills.length === 0) {
    ctx.out('No skills found. Run `kitwarden scopes` to see where kitwarden looked.');
    return 0;
  }

  const rows = result.skills.map((s) => [s.status, s.invokeAs, s.scope.label, detail(s, result)]);
  table(ctx, ['STATUS', 'NAME', 'SCOPE', 'DETAIL'], rows);

  const count = (status: string) => result.skills.filter((s) => s.status === status).length;
  const tokens = result.skills.reduce((sum, s) => sum + s.context.estimatedTokens, 0);
  const problems = result.skills.reduce(
    (sum, s) => sum + s.diagnostics.filter((d) => d.severity === 'error').length,
    0,
  );
  ctx.out('');
  ctx.out(
    `${result.skills.length} skills · ${count('active')} active · ${count('shadowed')} shadowed · ` +
      `${count('off')} off · ${count('invalid')} invalid · ~${tokens} tokens per turn in the skill listing`,
  );
  if (problems > 0) ctx.out(`${problems} error(s). Run \`kitwarden validate\` for details.`);
  for (const note of result.notes) ctx.out(`note: ${note.message}`);
  return 0;
}

function detail(skill: SkillRecord, result: Inspection): string {
  if (skill.status === 'shadowed') {
    const winner = result.skills.find((s) => s.id === skill.shadowedBy);
    return `hidden by ${winner?.scope.label ?? 'another'} skill`;
  }
  if (skill.status === 'off') return `turned off (${skill.override?.source ?? 'settings'})`;
  if (skill.status === 'invalid') return skill.diagnostics[0]?.message ?? 'will not load';
  const flags: string[] = [];
  if (skill.override && skill.override.value !== 'on') flags.push(`[${skill.override.value}]`);
  if (skill.disableModelInvocation) flags.push('[manual only]');
  if (skill.diagnostics.some((d) => d.severity === 'error')) flags.push('[errors]');
  return [...flags, skill.description ?? '(no description)'].join(' ');
}

// --- scopes -----------------------------------------------------------------

function scopes(ctx: RunContext, result: Inspection, json: boolean): number {
  if (json) {
    ctx.out(
      JSON.stringify(
        { agent: result.agent.id, project: result.project, scopes: result.scopes },
        null,
        2,
      ),
    );
    return 0;
  }
  ctx.out(`${result.agent.displayName} skill scopes (highest precedence first):`);
  const rows = result.scopes.flatMap((s) => {
    const paths = s.paths.length > 0 ? s.paths : ['-'];
    return paths.map((path, i) => [
      i === 0 ? s.label : '',
      i === 0 ? (s.exists ? `found (${s.skillCount})` : 'missing') : '',
      i === 0 ? (s.writable ? 'writable' : 'read-only') : '',
      path,
    ]);
  });
  table(ctx, ['SCOPE', 'STATUS', 'ACCESS', 'PATH'], rows);
  return 0;
}

// --- validate ---------------------------------------------------------------

interface ValidatedSkill {
  name: string;
  label: string;
  file: string;
  diagnostics: Diagnostic[];
}

function validateInspection(
  ctx: RunContext,
  result: Inspection,
  strict: boolean,
  json: boolean,
): number {
  const items = result.skills.map((s) => ({
    name: s.invokeAs,
    label: s.scope.label,
    file: s.file,
    diagnostics: s.diagnostics,
  }));
  return report(ctx, items, strict, json);
}

async function validatePath(
  ctx: RunContext,
  path: string,
  strict: boolean,
  json: boolean,
): Promise<number> {
  // `validate my-skill/SKILL.md` means the skill folder.
  if (baseName(path) === 'SKILL.md') path = parentDir(path) ?? path;

  const folders: string[] = [];
  if (await ctx.fs.exists(joinPath(path, 'SKILL.md'))) {
    folders.push(path);
  } else if (await ctx.fs.exists(path)) {
    let entries;
    try {
      entries = await ctx.fs.readDir(path);
    } catch {
      ctx.err(`Not a skill folder or SKILL.md file: ${path}`);
      return 2;
    }
    for (const entry of entries) {
      if (entry.kind === 'file' || entry.name.startsWith('.')) continue;
      const folder = joinPath(path, entry.name);
      if (await ctx.fs.exists(joinPath(folder, 'SKILL.md'))) folders.push(folder);
    }
  } else {
    ctx.err(`Not found: ${path}`);
    return 2;
  }

  if (folders.length === 0) {
    ctx.err(`No SKILL.md found in ${path} or its sub-folders.`);
    return 2;
  }

  const items: ValidatedSkill[] = [];
  for (const folder of folders.sort()) {
    const folderName = folder.slice(folder.lastIndexOf('/') + 1);
    const file = joinPath(folder, 'SKILL.md');
    const parsed = parseSkill(await ctx.fs.readText(file), folderName);
    items.push({
      name: parsed.name,
      label: 'path',
      file,
      diagnostics: [...parsed.diagnostics, ...lintSkill(parsed, folderName)],
    });
  }
  return report(ctx, items, strict, json);
}

function report(ctx: RunContext, items: ValidatedSkill[], strict: boolean, json: boolean): number {
  const shown = (d: Diagnostic) => strict || d.severity !== 'info';
  const all = items.flatMap((i) => i.diagnostics);
  const counts = countBySeverity(all);
  const failed = counts.error > 0 || (strict && counts.warning > 0);

  if (json) {
    ctx.out(JSON.stringify({ ok: !failed, counts, skills: items }, null, 2));
    return failed ? 1 : 0;
  }

  for (const item of items) {
    const visible = item.diagnostics.filter(shown);
    const c = countBySeverity(item.diagnostics);
    const mark = c.error > 0 ? '✖' : c.warning > 0 ? '!' : visible.length > 0 ? 'i' : '✔';
    if (visible.length === 0 && !strict) continue;
    ctx.out(`${mark} ${item.name}  (${item.label})  ${item.file}`);
    for (const d of visible)
      ctx.out(`    ${d.severity.padEnd(8)} ${d.code.padEnd(26)} ${d.message}`);
  }

  const clean = items.filter((i) => !i.diagnostics.some(shown)).length;
  ctx.out('');
  ctx.out(
    `${items.length} skills checked · ${counts.error} errors · ${counts.warning} warnings · ` +
      `${counts.info} notes · ${clean} clean${strict ? '' : ' (use --strict to see notes)'}`,
  );
  return failed ? 1 : 0;
}

// --- helpers ----------------------------------------------------------------

function table(ctx: RunContext, header: string[], rows: string[][]): void {
  const maxDetail = 70;
  const all = [header, ...rows].map((r) =>
    r.map((cell, i) =>
      i === r.length - 1 && cell.length > maxDetail ? `${cell.slice(0, maxDetail - 1)}…` : cell,
    ),
  );
  const widths = header.map((_, i) => Math.max(...all.map((r) => (r[i] ?? '').length)));
  for (const row of all) {
    ctx.out(
      row
        .map((cell, i) => (i === row.length - 1 ? cell : cell.padEnd(widths[i] ?? 0)))
        .join('  ')
        .trimEnd(),
    );
  }
}
