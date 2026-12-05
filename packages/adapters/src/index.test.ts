import { describe, expect, it } from 'vitest';
import { adapters, getAdapter } from './index.ts';

describe('adapters', () => {
  it('have unique ids', () => {
    const ids = adapters.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('each declare at least one writable scope', () => {
    for (const adapter of adapters) {
      expect(adapter.scopes.some((s) => s.writable)).toBe(true);
    }
  });

  it('rank managed > personal > project for Claude Code', () => {
    const kinds = getAdapter('claude-code')?.scopes.map((s) => s.kind) ?? [];
    expect(kinds.indexOf('managed')).toBeLessThan(kinds.indexOf('personal'));
    expect(kinds.indexOf('personal')).toBeLessThan(kinds.indexOf('project'));
  });
});
