import type { PathTemplate } from './types.ts';

export interface PathContext {
  home: string;
  /** Project root; templates using `{project}` resolve to `null` without it. */
  project?: string;
}

/**
 * Expand `{home}` and `{project}` in a path template. Returns `null` when the
 * template needs a project but none was given. Always uses `/` separators;
 * hosts convert to native paths at the edge.
 */
export function resolvePathTemplate(template: PathTemplate, ctx: PathContext): string | null {
  if (template.includes('{project}') && ctx.project === undefined) return null;

  const trim = (p: string) => p.replace(/\\/g, '/').replace(/\/+$/, '');
  return template
    .replaceAll('{home}', trim(ctx.home))
    .replaceAll('{project}', trim(ctx.project ?? ''));
}
