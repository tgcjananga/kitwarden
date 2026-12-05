import { describe, expect, it } from 'vitest';
import { baseName, joinPath, parentDir, resolvePathTemplate } from './paths.ts';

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

  it('picks the template for the platform', () => {
    const t = { linux: '/etc/x', darwin: '/Library/x' };
    expect(resolvePathTemplate(t, { home: '/h', platform: 'darwin' })).toBe('/Library/x');
    expect(resolvePathTemplate(t, { home: '/h', platform: 'win32' })).toBeNull();
  });
});

describe('path helpers', () => {
  it('joins segments', () => {
    expect(joinPath('/a/', 'b', '/c/')).toBe('/a/b/c');
    expect(joinPath('C:\\x', 'y')).toBe('C:/x/y');
    expect(joinPath('/', 'etc')).toBe('/etc');
  });

  it('finds parent directories up to the root', () => {
    expect(parentDir('/a/b')).toBe('/a');
    expect(parentDir('/a')).toBe('/');
    expect(parentDir('/')).toBeNull();
    expect(parentDir('C:/Users')).toBe('C:/');
    expect(parentDir('C:/')).toBeNull();
  });

  it('returns the base name', () => {
    expect(baseName('/a/b/my-skill/')).toBe('my-skill');
  });
});
