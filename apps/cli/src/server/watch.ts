import { existsSync, watch, type FSWatcher } from 'node:fs';

export interface WatchTarget {
  path: string;
  recursive: boolean;
}

/**
 * Watch directories and call `onChange` (debounced) when anything
 * inside them changes. Directories that do not exist are skipped.
 * Uses Node's built-in recursive `fs.watch` (macOS, Windows, Linux).
 */
export function watchPaths(
  targets: readonly WatchTarget[],
  onChange: () => void,
  debounceMs = 150,
): () => void {
  let timer: NodeJS.Timeout | undefined;
  const trigger = () => {
    clearTimeout(timer);
    timer = setTimeout(onChange, debounceMs);
  };

  const watchers: FSWatcher[] = [];
  const seen = new Set<string>();
  for (const { path, recursive } of targets) {
    const key = `${path}|${recursive}`;
    if (seen.has(key) || !existsSync(path)) continue;
    seen.add(key);
    try {
      const watcher = watch(path, { recursive }, trigger);
      watcher.on('error', () => watcher.close());
      watchers.push(watcher);
    } catch {
      // Unwatchable (permissions, too many watchers): skip; manual refresh still works.
    }
  }

  return () => {
    clearTimeout(timer);
    for (const w of watchers) w.close();
  };
}
