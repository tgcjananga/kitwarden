import { describe, expect, it } from 'vitest';
import { splitFrontmatter } from './frontmatter.ts';

describe('splitFrontmatter', () => {
  it('splits frontmatter and body', () => {
    const result = splitFrontmatter('---\nname: demo\n---\n\n# Demo\n');
    expect(result).toEqual({ frontmatter: 'name: demo', body: '# Demo\n' });
  });

  it('handles CRLF line endings and a BOM', () => {
    const result = splitFrontmatter('\uFEFF---\r\nname: demo\r\n---\r\nBody');
    expect(result).toEqual({ frontmatter: 'name: demo', body: 'Body' });
  });

  it('returns null frontmatter when the file has none', () => {
    const result = splitFrontmatter('# Just markdown');
    expect(result).toEqual({ frontmatter: null, body: '# Just markdown' });
  });

  it('reports an unterminated frontmatter block', () => {
    const result = splitFrontmatter('---\nname: demo\n# no closing fence');
    expect(result.frontmatter).toBeNull();
    expect(result.error).toBe('unterminated-frontmatter');
  });

  it('allows empty frontmatter', () => {
    expect(splitFrontmatter('---\n---\nBody')).toEqual({ frontmatter: '', body: 'Body' });
  });
});
