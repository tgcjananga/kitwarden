/**
 * - `error`:   Claude Code will not load the skill, or silently drops its fields.
 * - `warning`: likely a mistake, or degrades how Claude finds the skill.
 * - `info`:    portability notes (claude.ai, the Claude API, other agents).
 */
export type Severity = 'error' | 'warning' | 'info';

export interface Diagnostic {
  /** Stable rule id, e.g. `yaml-invalid`. */
  code: string;
  severity: Severity;
  message: string;
  /** Frontmatter field the diagnostic is about, if any. */
  field?: string;
}

export function countBySeverity(diagnostics: readonly Diagnostic[]): Record<Severity, number> {
  const counts: Record<Severity, number> = { error: 0, warning: 0, info: 0 };
  for (const d of diagnostics) counts[d.severity]++;
  return counts;
}
