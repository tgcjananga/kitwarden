import { fileURLToPath } from 'node:url';
import { MemoryFsAdapter, type Inspection } from '@kitwarden/core';
import { NodeFsAdapter } from '@kitwarden/core-node';
import { describe, expect, it } from 'vitest';
import { run, type RunContext } from './run.ts';

const fixture = (name: string) =>
  fileURLToPath(new URL(`../../../fixtures/${name}/`, import.meta.url)).replace(/\\/g, '/');

const BASIC = fixture('basic');

function makeContext(overrides: Partial<RunContext> = {}) {
  const out: string[] = [];
  const err: string[] = [];
  const ctx: RunContext = {
    fs: new NodeFsAdapter(),
    home: `${BASIC}home`,
    cwd: `${BASIC}project`,
    platform: 'linux',
    out: (l) => out.push(l),
    err: (l) => err.push(l),
    ...overrides,
  };
  return { ctx, out, err, text: () => out.join('\n') };
}

describe('kitwarden CLI', () => {
  it('prints help', async () => {
    const { ctx, text } = makeContext();
    expect(await run(['--help'], ctx)).toBe(0);
    expect(text()).toContain('Usage:');
  });

  it('starts the web UI with no command', async () => {
    let received: Parameters<NonNullable<RunContext['startUi']>>[0] | undefined;
    const { ctx } = makeContext({
      startUi: async (options) => {
        received = options;
        return 0;
      },
    });
    expect(await run(['--port', '5000', '--no-open'], ctx)).toBe(0);
    expect(received).toMatchObject({ port: 5000, open: false });
    expect((await received!.inspect()).skills.length).toBe(12);
    const watched = (await received!.watch()).map((w) => w.path);
    expect(watched).toContain(`${BASIC}home/.claude/skills`);
  });

  it('rejects an invalid port', async () => {
    const { ctx, err } = makeContext({ startUi: async () => 0 });
    expect(await run(['--port', 'abc'], ctx)).toBe(2);
    expect(err[0]).toContain('Invalid --port');
  });

  it('prints the version', async () => {
    const { ctx, out } = makeContext();
    expect(await run(['--version'], ctx)).toBe(0);
    expect(out[0]).toMatch(/^\d+\.\d+\.\d+/);
  });

  it('fails on an unknown command', async () => {
    const { ctx, err } = makeContext();
    expect(await run(['nope'], ctx)).toBe(2);
    expect(err[0]).toContain('Unknown command');
  });
});

describe('kitwarden list (fixture: basic)', () => {
  async function listJson(): Promise<Inspection> {
    const { ctx, text } = makeContext();
    expect(await run(['list', '--json'], ctx)).toBe(0);
    return JSON.parse(text()) as Inspection;
  }

  it('resolves every skill as described in fixtures/basic/README.md', async () => {
    const result = await listJson();
    const summary = result.skills.map((s) => `${s.scope.kind}:${s.invokeAs}:${s.status}`).sort();
    expect(summary).toEqual(
      [
        'personal:broken-yaml:active',
        'personal:crlf-skill:active',
        'personal:deploy:active',
        'personal:legacy-hint:active',
        'personal:pdf-tools:active',
        'personal:typo-field:active',
        'project:Release Notes:active',
        'project:deploy:shadowed',
        'project:manual-only:active',
        'project:old-helper:off',
        'synced:anthropic-skills:deploy:active',
        'synced:anthropic-skills:report-writer:active',
      ].sort(),
    );
  });

  it('applies overrides and builds what Claude sees', async () => {
    const result = await listJson();
    const get = (name: string) => result.skills.find((s) => s.invokeAs === name)!;

    expect(get('pdf-tools')).toMatchObject({
      override: { value: 'name-only' },
      context: { listed: true, text: 'pdf-tools' },
    });
    expect(get('manual-only').context.listed).toBe(false);
    expect(get('crlf-skill').description).toBe(
      'A skill saved with Windows line endings. Use when testing CRLF handling.',
    );
    expect(get('broken-yaml').diagnostics[0]?.code).toBe('yaml-invalid');
    expect(result.notes.map((n) => n.code)).toEqual(['skills-dir-plugin']);
  });

  it('resolves a relative --project and walks up to the git root', async () => {
    const fs = new MemoryFsAdapter({
      '/repo/.git/': '',
      '/repo/sub/': '',
      '/repo/.claude/skills/root-skill/SKILL.md': '---\ndescription: At the repo root\n---\n',
    });
    const { ctx, text } = makeContext({ fs, home: '/home/me', cwd: '/repo' });
    expect(await run(['list', '--project', 'sub', '--json'], ctx)).toBe(0);
    const result = JSON.parse(text()) as Inspection;
    expect(result.project).toBe('/repo/sub');
    expect(result.skills.map((s) => `${s.scope.kind}:${s.name}`)).toEqual(['project:root-skill']);
  });

  it('prints a readable table', async () => {
    const { ctx, text } = makeContext();
    expect(await run(['list'], ctx)).toBe(0);
    expect(text()).toMatch(/shadowed\s+deploy\s+Project\s+hidden by Personal skill/);
    expect(text()).toContain('12 skills · 10 active · 1 shadowed · 1 off · 0 invalid');
  });
});

describe('kitwarden validate', () => {
  it('fails when a loaded skill has errors', async () => {
    const { ctx, text } = makeContext();
    expect(await run(['validate'], ctx)).toBe(1);
    expect(text()).toContain('yaml-invalid');
    expect(text()).toContain('Did you mean `allowed-tools`?');
  });

  it('passes a clean skill folder', async () => {
    const { ctx, text } = makeContext();
    const path = `${BASIC}home/.claude/skills/pdf-tools`;
    expect(await run(['validate', path], ctx)).toBe(0);
    expect(text()).toContain('1 skills checked · 0 errors');
  });

  it('fails on warnings with --strict', async () => {
    const { ctx } = makeContext();
    const path = `${BASIC}home/.claude/skills/typo-field`;
    expect(await run(['validate', path], ctx)).toBe(0);
    expect(await run(['validate', path, '--strict'], ctx)).toBe(1);
  });

  it('uses the real folder name for `validate .`', async () => {
    const { ctx, text } = makeContext({ cwd: `${BASIC}home/.claude/skills/deploy` });
    await run(['validate', '.', '--strict', '--json'], ctx);
    expect(text()).toContain(`"file": "${BASIC}home/.claude/skills/deploy/SKILL.md"`);
    expect(text()).not.toContain('name-folder-mismatch');
  });

  it('accepts a SKILL.md file path', async () => {
    const { ctx, text } = makeContext();
    const file = `${BASIC}home/.claude/skills/pdf-tools/SKILL.md`;
    expect(await run(['validate', file], ctx)).toBe(0);
    expect(text()).toContain('1 skills checked · 0 errors');
  });

  it('rejects a file that is not SKILL.md', async () => {
    const { ctx, err } = makeContext();
    expect(await run(['validate', `${BASIC}README.md`], ctx)).toBe(2);
    expect(err[0]).toContain('Not a skill folder or SKILL.md file');
  });

  it('reports a missing path', async () => {
    const { ctx, err } = makeContext();
    expect(await run(['validate', '/does/not/exist'], ctx)).toBe(2);
    expect(err[0]).toContain('Not found');
  });
});

describe('kitwarden scopes', () => {
  it('lists scopes in precedence order', async () => {
    const { ctx, text } = makeContext();
    expect(await run(['scopes', '--json'], ctx)).toBe(0);
    const result = JSON.parse(text()) as { scopes: Array<{ kind: string; exists: boolean }> };
    expect(result.scopes.map((s) => [s.kind, s.exists])).toEqual([
      ['managed', false],
      ['personal', true],
      ['project', true],
      ['synced', true],
    ]);
  });
});
