import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { NodeFsAdapter } from './index.ts';

describe('NodeFsAdapter', () => {
  let dir: string;
  const fs = new NodeFsAdapter();

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'kitwarden-'));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it('reads text and lists directory entries', async () => {
    await mkdir(join(dir, 'my-skill'));
    await writeFile(join(dir, 'my-skill', 'SKILL.md'), '---\nname: my-skill\n---\n');

    expect(await fs.readDir(dir)).toEqual([{ name: 'my-skill', kind: 'directory' }]);
    expect(await fs.readText(join(dir, 'my-skill', 'SKILL.md'))).toContain('name: my-skill');
  });

  it('reports whether a path exists', async () => {
    expect(await fs.exists(dir)).toBe(true);
    expect(await fs.exists(join(dir, 'missing'))).toBe(false);
  });
});
