/**
 * Skill name rules.
 * Source: Claude Code skills docs and the agentskills.io specification (Dec 2026).
 */

// Zero-width, bidi-control and other invisible characters.
const INVISIBLE = /[\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF\u00AD]/g;
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001F\u007F-\u009F]/;
const PRIVATE_USE = /[\uE000-\uF8FF]/;
const DASH_VARIANTS = /[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/g;

/**
 * Key used to detect name collisions. Claude Code compares names ignoring
 * case, spacing and invisible characters, and normalizes fullwidth and dash
 * variants.
 */
export function collisionKey(name: string): string {
  return name
    .normalize('NFKC')
    .replace(INVISIBLE, '')
    .replace(DASH_VARIANTS, '-')
    .replace(/\s+/g, '')
    .toLowerCase();
}

/**
 * Why Claude Code would refuse to load a skill folder with this name, or
 * `undefined` if the name is acceptable.
 */
export function invalidFolderNameReason(name: string): string | undefined {
  if (CONTROL.test(name)) return 'contains control characters';
  if (new RegExp(INVISIBLE.source).test(name))
    return 'contains invisible or bidi-control characters';
  if (PRIVATE_USE.test(name)) return 'contains private-use characters';
  if (/[<>]/.test(name)) return 'contains < or >';
  if (/\u00A0/.test(name)) return 'contains a non-breaking space';
  if (name !== name.trim()) return 'has leading or trailing spaces';
  if (/ {2}/.test(name)) return 'contains doubled spaces';
  return undefined;
}

/** Names Claude Code reserves outside plugins. */
export function isReservedName(name: string): boolean {
  const key = collisionKey(name);
  return key === 'anthropic-skills' || key.startsWith('anthropic-skills:');
}

/** agentskills.io: 1–64 chars, lowercase a-z, 0-9 and single hyphens, no leading/trailing hyphen. */
export function isPortableName(name: string): boolean {
  return name.length >= 1 && name.length <= 64 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(name);
}

/** The Claude API rejects names containing these words. */
export function containsApiReservedWord(name: string): boolean {
  return /anthropic|claude/i.test(name);
}
