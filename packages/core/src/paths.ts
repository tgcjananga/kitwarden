import type { PathTemplate, Platform, PlatformPaths } from './types.ts';

export interface PathContext {
  home: string;
  /** Project root; templates using `{project}` resolve to `null` without it. */
  project?: string;
  /** Needed to resolve per-platform templates. Defaults to `linux`. */
  platform?: Platform;
}

/** Use `/` separators everywhere inside core; hosts convert at the edge if needed. */
export function normalizeSeparators(path: string): string {
  return path.replace(/\\/g, '/');
}

function trimTrailingSlash(path: string): string {
  const p = normalizeSeparators(path);
  // Keep roots like `/` and `C:/` intact.
  if (p === '/' || /^[A-Za-z]:\/$/.test(p)) return p;
  return p.replace(/\/+$/, '');
}

/**
 * Expand `{home}` and `{project}` in a path template. Returns `null` when the
 * template needs a project but none was given, or has no path for the platform.
 */
export function resolvePathTemplate(
  template: PathTemplate | PlatformPaths,
  ctx: PathContext,
): string | null {
  const raw = typeof template === 'string' ? template : template[ctx.platform ?? 'linux'];
  if (raw === undefined) return null;
  if (raw.includes('{project}') && ctx.project === undefined) return null;

  return normalizeSeparators(
    raw
      .replaceAll('{home}', trimTrailingSlash(ctx.home))
      .replaceAll('{project}', trimTrailingSlash(ctx.project ?? '')),
  );
}

/** Join path segments with `/`. */
export function joinPath(...parts: string[]): string {
  return parts
    .map((p, i) =>
      i === 0 ? trimTrailingSlash(p) : normalizeSeparators(p).replace(/^\/+|\/+$/g, ''),
    )
    .filter((p, i) => i === 0 || p.length > 0)
    .join('/')
    .replace(/^\/\//, '/');
}

/**
 * Make `path` absolute against `base` (itself absolute) and remove `.` and
 * `..` segments. Pure string work, so it behaves the same on every host.
 */
export function resolvePath(base: string, path: string): string {
  const p = normalizeSeparators(path);
  const absolute = p.startsWith('/') || /^[A-Za-z]:\//.test(p);
  const full = absolute ? p : `${trimTrailingSlash(base)}/${p}`;
  const drive = /^[A-Za-z]:/.exec(full)?.[0] ?? '';
  const parts: string[] = [];
  for (const segment of full.slice(drive.length).split('/')) {
    if (segment === '' || segment === '.') continue;
    if (segment === '..') parts.pop();
    else parts.push(segment);
  }
  return `${drive}/${parts.join('/')}`;
}

/** Parent directory, or `null` at a filesystem root. */
export function parentDir(path: string): string | null {
  const p = trimTrailingSlash(path);
  if (p === '/' || /^[A-Za-z]:\/?$/.test(p)) return null;
  const idx = p.lastIndexOf('/');
  if (idx === -1) return null;
  if (idx === 0) return '/';
  const parent = p.slice(0, idx);
  return /^[A-Za-z]:$/.test(parent) ? `${parent}/` : parent;
}

export function baseName(path: string): string {
  const p = trimTrailingSlash(path);
  return p.slice(p.lastIndexOf('/') + 1);
}
