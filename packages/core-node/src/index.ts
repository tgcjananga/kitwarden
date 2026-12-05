import { access, readdir, readFile } from 'node:fs/promises';
import type { DirEntry, FsAdapter } from '@kitwarden/core';

/** `FsAdapter` backed by Node's `fs/promises`. */
export class NodeFsAdapter implements FsAdapter {
  async readText(path: string): Promise<string> {
    return readFile(path, 'utf8');
  }

  async readDir(path: string): Promise<DirEntry[]> {
    const entries = await readdir(path, { withFileTypes: true });
    return entries.map((e) => ({
      name: e.name,
      kind: e.isSymbolicLink()
        ? 'symlink'
        : e.isDirectory()
          ? 'directory'
          : e.isFile()
            ? 'file'
            : 'other',
    }));
  }

  async exists(path: string): Promise<boolean> {
    try {
      await access(path);
      return true;
    } catch {
      return false;
    }
  }
}
