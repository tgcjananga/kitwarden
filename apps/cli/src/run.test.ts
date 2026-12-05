import type { FsAdapter } from '@kitwarden/core';
import { describe, expect, it } from 'vitest';
import { run, type RunContext } from './run.ts';

function makeContext(existing: string[] = []) {
  const out: string[] = [];
  const err: string[] = [];
  const fs: FsAdapter = {
    readText: () => Promise.reject(new Error('not used')),
    readDir: () => Promise.resolve([]),
    exists: (path) => Promise.resolve(existing.includes(path)),
  };
  const ctx: RunContext = {
    fs,
    home: '/home/me',
    cwd: '/work/app',
    out: (l) => out.push(l),
    err: (l) => err.push(l),
  };
  return { ctx, out, err };
}

describe('kitwarden CLI', () => {
  it('prints help with no arguments', async () => {
    const { ctx, out } = makeContext();
    expect(await run([], ctx)).toBe(0);
    expect(out.join('\n')).toContain('Usage:');
  });

  it('prints the version', async () => {
    const { ctx, out } = makeContext();
    expect(await run(['--version'], ctx)).toBe(0);
    expect(out[0]).toMatch(/^\d+\.\d+\.\d+/);
  });

  it('lists Claude Code scopes as JSON', async () => {
    const { ctx, out } = makeContext(['/home/me/.claude/skills']);
    expect(await run(['scopes', '--json'], ctx)).toBe(0);

    const result = JSON.parse(out.join('\n'));
    expect(result.agent).toBe('claude-code');
    expect(result.scopes.map((s: { kind: string }) => s.kind)).toEqual([
      'managed',
      'personal',
      'project',
    ]);
    expect(result.scopes[1]).toMatchObject({ path: '/home/me/.claude/skills', exists: true });
    expect(result.scopes[2]).toMatchObject({ path: '/work/app/.claude/skills', exists: false });
  });

  it('fails on an unknown command', async () => {
    const { ctx, err } = makeContext();
    expect(await run(['nope'], ctx)).toBe(2);
    expect(err[0]).toContain('Unknown command');
  });
});
