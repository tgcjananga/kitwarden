import { describe, expect, it } from 'vitest';
import { inspect, summarize } from './inspect.ts';
import { MemoryFsAdapter } from './memory-fs.ts';
import type { AgentAdapter } from './types.ts';

// Mirrors the Claude Code adapter (core cannot depend on @kitwarden/adapters).
const agent: AgentAdapter = {
  id: 'test-agent',
  displayName: 'Test Agent',
  scopes: [
    { kind: 'managed', label: 'Managed', root: { linux: '/etc/agent/skills' }, writable: false },
    {
      kind: 'personal',
      label: 'Personal',
      root: '{home}/.claude/skills',
      writable: true,
      exclude: ['synced'],
    },
    {
      kind: 'project',
      label: 'Project',
      root: '{project}/.claude/skills',
      writable: true,
      walkUpToGitRoot: true,
    },
    {
      kind: 'synced',
      label: 'Synced',
      root: '{home}/.claude/skills/synced',
      writable: false,
      layout: 'bucketed',
    },
  ],
  settingsFiles: [
    '{home}/.claude/settings.json',
    '{project}/.claude/settings.json',
    '{project}/.claude/settings.local.json',
  ],
};

const skill = (name: string, description = `${name} does things. Use when needed.`) =>
  `---\nname: ${name}\ndescription: ${description}\n---\nBody\n`;

const H = '/home/me';
const P = '/work/repo/app';

async function run(files: Record<string, string>, project: string = P) {
  const fs = new MemoryFsAdapter(files);
  const result = await inspect(agent, { fs, home: H, project, platform: 'linux' });
  const byId = (id: string) => result.skills.find((s) => s.id === id)!;
  return { result, byId };
}

describe('inspect', () => {
  it('finds skills in each scope', async () => {
    const { result } = await run({
      [`${H}/.claude/skills/alpha/SKILL.md`]: skill('alpha'),
      [`${P}/.claude/skills/beta/SKILL.md`]: skill('beta'),
    });
    expect(result.skills.map((s) => [s.name, s.scope.kind, s.status])).toEqual([
      ['alpha', 'personal', 'active'],
      ['beta', 'project', 'active'],
    ]);
    expect(result.scopes.find((s) => s.kind === 'managed')?.exists).toBe(false);
  });

  it('lets personal win over project on a name clash', async () => {
    const { byId } = await run({
      [`${H}/.claude/skills/deploy/SKILL.md`]: skill('deploy'),
      [`${P}/.claude/skills/deploy/SKILL.md`]: skill('deploy'),
    });
    expect(byId(`${H}/.claude/skills/deploy`).status).toBe('active');
    expect(byId(`${P}/.claude/skills/deploy`)).toMatchObject({
      status: 'shadowed',
      shadowedBy: `${H}/.claude/skills/deploy`,
    });
  });

  it('compares names ignoring case and dash variants', async () => {
    const { byId } = await run({
      [`${H}/.claude/skills/a/SKILL.md`]: skill('Deploy'),
      [`${P}/.claude/skills/b/SKILL.md`]: skill('deploy'),
    });
    expect(byId(`${P}/.claude/skills/b`).status).toBe('shadowed');
  });

  it('lets managed win over everything', async () => {
    const { byId } = await run({
      '/etc/agent/skills/deploy/SKILL.md': skill('deploy'),
      [`${H}/.claude/skills/deploy/SKILL.md`]: skill('deploy'),
    });
    expect(byId(`${H}/.claude/skills/deploy`).status).toBe('shadowed');
  });

  it('walks up from the project to the git root, closest first', async () => {
    const { result, byId } = await run({
      '/work/repo/.git/HEAD': 'ref: refs/heads/main',
      [`${P}/.claude/skills/deploy/SKILL.md`]: skill('deploy'),
      '/work/repo/.claude/skills/deploy/SKILL.md': skill('deploy'),
      '/work/repo/.claude/skills/lint/SKILL.md': skill('lint'),
      '/work/.claude/skills/outside/SKILL.md': skill('outside'),
    });
    expect(result.scopes.find((s) => s.kind === 'project')?.paths).toEqual([
      `${P}/.claude/skills`,
      '/work/repo/.claude/skills',
    ]);
    expect(byId(`${P}/.claude/skills/deploy`).status).toBe('active');
    expect(byId('/work/repo/.claude/skills/deploy').status).toBe('shadowed');
    expect(byId('/work/repo/.claude/skills/lint').status).toBe('active');
    expect(result.skills.some((s) => s.name === 'outside')).toBe(false);
  });

  it('reads a folder once when the project is the home folder', async () => {
    const { result } = await run(
      {
        [`${H}/.claude/skills/deploy/SKILL.md`]: skill('deploy'),
        [`${H}/.claude/skills/synced/bucket-0000/notes/SKILL.md`]: skill('notes'),
      },
      H,
    );
    expect(result.skills.map((s) => [s.scope.kind, s.name, s.status])).toEqual([
      ['personal', 'deploy', 'active'],
      ['synced', 'notes', 'active'],
    ]);
    expect(result.scopes.find((s) => s.kind === 'project')).toMatchObject({
      exists: true,
      skillCount: 0,
    });
  });

  it('summarizes skills per status and the listing tokens', async () => {
    const { result } = await run({
      [`${H}/.claude/skills/deploy/SKILL.md`]: skill('deploy'),
      [`${P}/.claude/skills/deploy/SKILL.md`]: skill('deploy'),
      [`${P}/.claude/skills/notes/SKILL.md`]: skill('notes'),
    });
    const listed = result.skills.reduce((sum, s) => sum + s.context.estimatedTokens, 0);
    expect(summarize(result)).toEqual({
      byStatus: { active: 2, shadowed: 1, off: 0, invalid: 0 },
      tokens: listed,
    });
    expect(listed).toBeGreaterThan(0);
  });

  it('only scans the project dir when there is no git root', async () => {
    const { result } = await run({
      '/work/repo/.claude/skills/parent/SKILL.md': skill('parent'),
    });
    expect(result.skills).toEqual([]);
  });

  it('applies skillOverrides with later settings files winning', async () => {
    const { byId } = await run({
      [`${H}/.claude/skills/alpha/SKILL.md`]: skill('alpha'),
      [`${H}/.claude/skills/beta/SKILL.md`]: skill('beta'),
      [`${H}/.claude/settings.json`]: JSON.stringify({
        skillOverrides: { alpha: 'off', beta: 'off' },
      }),
      [`${P}/.claude/settings.local.json`]: JSON.stringify({
        skillOverrides: { beta: 'name-only' },
      }),
    });
    expect(byId(`${H}/.claude/skills/alpha`)).toMatchObject({
      status: 'off',
      context: { listed: false },
    });
    expect(byId(`${H}/.claude/skills/beta`)).toMatchObject({
      status: 'active',
      override: { value: 'name-only' },
      context: { listed: true, text: 'beta' },
    });
  });

  it('builds the listing text Claude sees', async () => {
    const { byId } = await run({
      [`${H}/.claude/skills/alpha/SKILL.md`]:
        '---\nname: alpha\ndescription: Does X.\nwhen_to_use: When Y.\n---\n',
      [`${H}/.claude/skills/hidden/SKILL.md`]:
        '---\nname: hidden\ndescription: d\ndisable-model-invocation: true\n---\n',
    });
    expect(byId(`${H}/.claude/skills/alpha`).context).toMatchObject({
      listed: true,
      text: 'alpha: Does X. When Y.',
      truncated: false,
    });
    expect(byId(`${H}/.claude/skills/hidden`).context.listed).toBe(false);
  });

  it('reads synced skills from buckets and lists them with the anthropic-skills prefix', async () => {
    const { byId } = await run({
      [`${H}/.claude/skills/synced/bucket-1/pdf/SKILL.md`]: skill('pdf'),
      [`${H}/.claude/skills/synced/bucket-1/report/SKILL.md`]: skill('report'),
      [`${H}/.claude/skills/pdf/SKILL.md`]: skill('pdf'),
    });
    expect(byId(`${H}/.claude/skills/synced/bucket-1/pdf`)).toMatchObject({
      status: 'active',
      invokeAs: 'anthropic-skills:pdf',
    });
    expect(byId(`${H}/.claude/skills/synced/bucket-1/report`).invokeAs).toBe(
      'anthropic-skills:report',
    );
    expect(byId(`${H}/.claude/skills/pdf`).status).toBe('active');
  });

  it('skips dot-folders, folders without SKILL.md, and skills-dir plugins', async () => {
    const { result } = await run({
      [`${H}/.claude/skills/.trash/old/SKILL.md`]: skill('old'),
      [`${H}/.claude/skills/notes/README.md`]: 'not a skill',
      [`${H}/.claude/skills/my-plugin/.claude-plugin/plugin.json`]: '{"name":"my-plugin"}',
      [`${H}/.claude/skills/my-plugin/SKILL.md`]: skill('my-plugin'),
    });
    expect(result.skills).toEqual([]);
    expect(result.notes.map((n) => n.code)).toEqual(['skills-dir-plugin']);
  });

  it('marks folders Claude Code refuses to load as invalid', async () => {
    const { result } = await run({
      [`${H}/.claude/skills/bad<name>/SKILL.md`]: skill('bad'),
      [`${H}/.claude/skills/anthropic-skills/SKILL.md`]: skill('anthropic-skills'),
    });
    expect(result.skills.map((s) => s.status)).toEqual(['invalid', 'invalid']);
  });

  it('reports unparseable settings without failing', async () => {
    const { result } = await run({ [`${H}/.claude/settings.json`]: '{ nope' });
    expect(result.notes[0]?.code).toBe('settings-invalid');
  });
});
