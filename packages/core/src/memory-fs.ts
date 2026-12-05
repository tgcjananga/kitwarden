import type { DirEntry, FsAdapter } from './fs-adapter.ts';
import { normalizeSeparators } from './paths.ts';

/**
 * In-memory `FsAdapter` for tests, demos and the browser.
 * Keys are file paths; directories are implied by the paths of their files.
 * A path ending in `/` creates an empty directory.
 */
export class MemoryFsAdapter implements FsAdapter {
  private readonly files = new Map<string, string>();
  private readonly dirs = new Set<string>();

  constructor(files: Record<string, string> = {}) {
    for (const [path, content] of Object.entries(files)) this.write(path, content);
  }

  write(path: string, content: string): void {
    const p = normalizeSeparators(path);
    if (p.endsWith('/')) {
      this.addDirs(p.replace(/\/+$/, ''));
      return;
    }
    this.files.set(p, content);
    this.addDirs(p.slice(0, p.lastIndexOf('/')));
  }

  async readText(path: string): Promise<string> {
    const content = this.files.get(normalizeSeparators(path));
    if (content === undefined) throw new Error(`ENOENT: ${path}`);
    return content;
  }

  async readDir(path: string): Promise<DirEntry[]> {
    const dir = normalizeSeparators(path).replace(/\/+$/, '');
    if (!this.dirs.has(dir)) throw new Error(`ENOENT: ${path}`);
    const prefix = dir === '' ? '/' : `${dir}/`;
    const entries = new Map<string, DirEntry['kind']>();
    for (const file of this.files.keys()) {
      if (!file.startsWith(prefix)) continue;
      const rest = file.slice(prefix.length);
      const name = rest.split('/')[0]!;
      entries.set(name, rest.includes('/') ? 'directory' : 'file');
    }
    for (const d of this.dirs) {
      if (d.startsWith(prefix) && d !== dir)
        entries.set(d.slice(prefix.length).split('/')[0]!, 'directory');
    }
    return [...entries].map(([name, kind]) => ({ name, kind }));
  }

  async exists(path: string): Promise<boolean> {
    const p = normalizeSeparators(path).replace(/\/+$/, '');
    return this.files.has(p) || this.dirs.has(p);
  }

  private addDirs(dir: string): void {
    let current = dir;
    while (current.length > 0 && !this.dirs.has(current)) {
      this.dirs.add(current);
      const idx = current.lastIndexOf('/');
      if (idx <= 0) break;
      current = current.slice(0, idx);
    }
  }
}
