import type { SkillStatus } from '@kitwarden/core';
import { STATUS_META } from '../../lib/meta.ts';
import { Badge } from '../ui/index.ts';

export function StatusBadge({ status }: { status: SkillStatus }) {
  const meta = STATUS_META[status];
  return (
    <Badge tone={meta.tone} dot title={meta.explain}>
      {meta.label}
    </Badge>
  );
}
