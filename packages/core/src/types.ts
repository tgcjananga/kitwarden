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

/**
 * A path template. Supported placeholders:
 * - `{home}`    the user's home directory
 * - `{project}` the project root being inspected
 */
export type PathTemplate = string;

export interface ScopeDefinition {
  kind: ScopeKind;
  /** Human-readable label shown in the UI. */
  label: string;
  /** Directory that contains one sub-folder per skill. */
  root: PathTemplate;
  /** Whether kitwarden may write into this scope. */
  writable: boolean;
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
}
