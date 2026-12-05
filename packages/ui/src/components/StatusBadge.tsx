import type { SkillStatus } from '@kitwarden/core';
import { STATUS_META, cx } from '../lib/meta.ts';

export function StatusBadge({ status }: { status: SkillStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cx(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset',
        meta.badge,
      )}
    >
      <span className={cx('size-1.5 rounded-full', meta.dot)} aria-hidden />
      {meta.label}
    </span>
  );
}
