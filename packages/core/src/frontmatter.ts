export interface FrontmatterSplit {
  /** Raw YAML between the `---` fences, or `null` if the file has none. */
  frontmatter: string | null;
  /** Markdown after the closing fence (or the whole file if no frontmatter). */
  body: string;
  /** Set when an opening fence exists but no closing fence was found. */
  error?: 'unterminated-frontmatter';
}

const FENCE = /^---[ \t]*$/;

/**
 * Split a SKILL.md file into its YAML frontmatter and Markdown body.
 * Handles a UTF-8 BOM and CRLF line endings. Does not parse the YAML.
 */
export function splitFrontmatter(text: string): FrontmatterSplit {
  const normalized = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const lines = normalized.split('\n');

  if (lines.length === 0 || !FENCE.test(lines[0] ?? '')) {
    return { frontmatter: null, body: normalized };
  }

  const closing = lines.findIndex((line, i) => i > 0 && FENCE.test(line));
  if (closing === -1) {
    return { frontmatter: null, body: normalized, error: 'unterminated-frontmatter' };
  }

  return {
    frontmatter: lines.slice(1, closing).join('\n'),
    body: lines
      .slice(closing + 1)
      .join('\n')
      .replace(/^\n/, ''),
  };
}
