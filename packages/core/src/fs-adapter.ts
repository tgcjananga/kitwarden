/**
 * The only way `core` touches a file system. Each host (Node CLI, VS Code
 * extension, desktop app, tests) provides its own implementation, which keeps
 * `core` free of `node:` imports.
 */
export interface FsAdapter {
  readText(path: string): Promise<string>;
  readDir(path: string): Promise<DirEntry[]>;
  exists(path: string): Promise<boolean>;
}

export interface DirEntry {
  name: string;
  kind: 'file' | 'directory' | 'symlink' | 'other';
}
