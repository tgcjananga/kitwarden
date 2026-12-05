/**
 * Where a skill comes from. Agents differ in which kinds they support;
 * each agent adapter declares its own scopes using these kinds.
 */
export type ScopeKind =
  | 'managed' // enterprise / admin-managed, read-only
  | 'personal' // user-level, e.g. ~/.claude/skills
  | 'project' // repo-level, e.g. <project>/.claude/skills
  | 'nested' // sub-directory skills inside a project (monorepos)
  | 'add-dir' // extra directories passed to the agent
  | 'plugin' // provided by an installed plugin, read-only
  | 'synced'; // synced from a cloud account, read-only

export type Platform = 'linux' | 'darwin' | 'win32';

/**
 * A path template. Supported placeholders:
 * - `{home}`    the user's home directory
 * - `{project}` the project root being inspected
 */
export type PathTemplate = string;

/** A template that differs per operating system. */
export type PlatformPaths = Partial<Record<Platform, PathTemplate>>;

export interface ScopeDefinition {
  kind: ScopeKind;
  /** Human-readable label shown in the UI. */
  label: string;
  /** Directory that contains the skills. */
  root: PathTemplate | PlatformPaths;
  /** Whether kitwarden may write into this scope. */
  writable: boolean;
  /**
   * - `flat` (default): `<root>/<skill>/SKILL.md`
   * - `bucketed`: `<root>/<bucket>/<skill>/SKILL.md` (e.g. synced account skills)
   */
  layout?: 'flat' | 'bucketed';
  /**
   * Also look in the same relative location in every parent directory up to the
   * git root (closest directory first). Only meaningful for `{project}` roots.
   */
  walkUpToGitRoot?: boolean;
  /** Folder names to skip in this scope (case-insensitive). Dot-folders are always skipped. */
  exclude?: readonly string[];
}

export interface AgentAdapter {
  /** Stable identifier, e.g. `claude-code`. */
  id: string;
  displayName: string;
  /**
   * Scopes in precedence order: when two scopes contain a skill with the
   * same name, the scope listed first wins.
   */
  scopes: readonly ScopeDefinition[];
  /**
   * Settings files that may hold per-skill overrides, lowest precedence first.
   * Later files override earlier ones.
   */
  settingsFiles?: readonly PathTemplate[];
}
