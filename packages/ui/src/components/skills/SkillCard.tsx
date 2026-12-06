import { countBySeverity, type SkillRecord } from '@kitwarden/core';
import { CircleX, Hand, TriangleAlert } from 'lucide-react';
import { cx } from '../../lib/cx.ts';
import { SCOPE_META } from '../../lib/meta.ts';
import { CardButton, Chip } from '../ui/index.ts';
import { StatusBadge } from './StatusBadge.tsx';

interface Props {
  skill: SkillRecord;
  selected: boolean;
  shadowedByLabel?: string | undefined;
  onSelect: (id: string) => void;
}

export function SkillCard({ skill, selected, shadowedByLabel, onSelect }: Props) {
  const counts = countBySeverity(skill.diagnostics.filter((d) => d.code !== 'shadowed'));
  const dimmed = skill.status === 'shadowed' || skill.status === 'off';
  const scope = SCOPE_META[skill.scope.kind];

  return (
    <CardButton selected={selected} dimmed={dimmed} onClick={() => onSelect(skill.id)}>
      {/* Scope colour edge: the tri-tone colour of the scope this skill lives in. */}
      <span
        className={cx(
          'absolute inset-y-3 left-0 w-[3px] rounded-r-full',
          scope.bg,
          dimmed && 'opacity-40',
        )}
        aria-hidden
      />
      <div className="flex items-start justify-between gap-2">
        <span
          className={cx(
            'min-w-0 truncate font-mono text-[13px] font-semibold',
            dimmed ? 'text-fg-subtle line-through decoration-fg-subtle/50' : 'text-fg',
          )}
          title={skill.invokeAs}
        >
          {skill.invokeAs}
        </span>
        <StatusBadge status={skill.status} />
      </div>

      <p
        className={cx(
          'mt-1.5 line-clamp-2 text-[13px] leading-snug',
          dimmed ? 'text-fg-subtle' : 'text-fg-muted',
        )}
      >
        {skill.status === 'shadowed' && shadowedByLabel
          ? `Hidden by the ${shadowedByLabel} skill with the same name.`
          : (skill.description ?? 'No description.')}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {counts.error > 0 && (
          <Chip tone="danger" icon={CircleX} title={`${counts.error} error(s)`}>
            {counts.error}
          </Chip>
        )}
        {counts.warning > 0 && (
          <Chip tone="warning" icon={TriangleAlert} title={`${counts.warning} warning(s)`}>
            {counts.warning}
          </Chip>
        )}
        {skill.disableModelInvocation && (
          <Chip icon={Hand} title="Claude never picks this skill by itself">
            manual only
          </Chip>
        )}
        {skill.override && skill.override.value !== 'on' && skill.status !== 'off' && (
          <Chip tone="accent">{skill.override.value}</Chip>
        )}
        {skill.context.listed && (
          <span
            className="ml-auto font-mono text-[11px] text-fg-subtle tabular-nums"
            title="Estimated tokens this skill adds to every turn"
          >
            ~{skill.context.estimatedTokens} tok
          </span>
        )}
      </div>
    </CardButton>
  );
}
