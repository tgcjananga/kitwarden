import { cx } from '../lib/meta.ts';

/** A file path that, when too long, is cut at the start so the useful end stays visible. */
export function PathText({ path, className }: { path: string; className?: string }) {
  return (
    <span
      className={cx('block truncate text-left font-mono [direction:rtl]', className)}
      title={path}
    >
      <bdi dir="ltr">{path}</bdi>
    </span>
  );
}
