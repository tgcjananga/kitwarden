/**
 * SKILL.md frontmatter fields, in three tiers.
 * Source: Claude Code skills docs and the agentskills.io specification (Dec 2026).
 */

/** Fields defined by the open Agent Skills standard. Accepted by claude.ai and the API. */
export const PORTABLE_FIELDS = [
  'name',
  'description',
  'license',
  'compatibility',
  'metadata',
  'allowed-tools',
] as const;

/** Extra fields Claude Code understands. claude.ai uploads and the API reject them. */
export const CLAUDE_CODE_FIELDS = [
  'when_to_use',
  'argument-hint',
  'arguments',
  'disable-model-invocation',
  'user-invocable',
  'disallowed-tools',
  'model',
  'effort',
  'context',
  'agent',
  'background',
  'hooks',
  'paths',
  'shell',
] as const;

export const BOOLEAN_FIELDS = ['disable-model-invocation', 'user-invocable', 'background'] as const;

export const KNOWN_FIELDS: ReadonlySet<string> = new Set([
  ...PORTABLE_FIELDS,
  ...CLAUDE_CODE_FIELDS,
]);
export const PORTABLE_FIELD_SET: ReadonlySet<string> = new Set(PORTABLE_FIELDS);

/** Limits. */
export const LIMITS = {
  /** Claude Code truncates description + when_to_use at this length in the skill listing. */
  listingChars: 1536,
  /** agentskills.io / API maximum description length. */
  portableDescriptionChars: 1024,
  /** agentskills.io / API maximum name length. */
  portableNameChars: 64,
  compatibilityChars: 500,
  /** Recommended maximum SKILL.md length. */
  recommendedBodyLines: 500,
} as const;

/**
 * Claude Code booleans accept true/false, yes/no, on/off and 1/0 in any case.
 * Returns `undefined` for anything else.
 */
export function parseLooseBoolean(value: unknown): boolean | undefined {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value === 1 ? true : value === 0 ? false : undefined;
  if (typeof value !== 'string') return undefined;
  const v = value.trim().toLowerCase();
  if (['true', 'yes', 'on', '1'].includes(v)) return true;
  if (['false', 'no', 'off', '0'].includes(v)) return false;
  return undefined;
}

/** Closest known field name for a likely typo, or `undefined`. */
export function suggestField(unknown: string): string | undefined {
  let best: { field: string; distance: number } | undefined;
  for (const field of KNOWN_FIELDS) {
    const d = editDistance(unknown.toLowerCase().replace(/_/g, '-'), field.replace(/_/g, '-'));
    if (d <= 2 && (best === undefined || d < best.distance)) best = { field, distance: d };
  }
  return best?.field;
}

function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0]!;
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j]!;
      dp[j] = Math.min(dp[j]! + 1, dp[j - 1]! + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length]!;
}
