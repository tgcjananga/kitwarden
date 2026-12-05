import { describe, expect, it } from 'vitest';
import { resolvePathTemplate } from './paths.ts';

describe('resolvePathTemplate', () => {
  it('expands home and project', () => {
    expect(resolvePathTemplate('{home}/.claude/skills', { home: '/home/me' })).toBe(
      '/home/me/.claude/skills',
    );
    expect(
      resolvePathTemplate('{project}/.claude/skills', { home: '/home/me', project: '/work/app/' }),
    ).toBe('/work/app/.claude/skills');
  });

  it('returns null when a project is required but missing', () => {
    expect(resolvePathTemplate('{project}/.claude/skills', { home: '/home/me' })).toBeNull();
  });

  it('normalizes Windows separators', () => {
    expect(resolvePathTemplate('{home}/.claude/skills', { home: 'C:\\Users\\me' })).toBe(
      'C:/Users/me/.claude/skills',
    );
  });
});
