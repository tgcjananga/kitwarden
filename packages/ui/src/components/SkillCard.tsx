import { countBySeverity, type SkillRecord } from '@kitwarden/core';
import { CircleX, Hand, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from '../lib/meta.ts';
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

  return (
    <button
      type="button"
      onClick={() => onSelect(skill.id)}
      aria-pressed={selected}
      className={cx(
        'group w-full rounded-lg border bg-white p-3 text-left shadow-xs transition',
        'hover:border-zinc-300 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500',
        'dark:bg-zinc-900 dark:hover:border-zinc-600',
        selected
          ? 'border-indigo-500 ring-1 ring-indigo-500 dark:border-indigo-400 dark:ring-indigo-400'
          : 'border-zinc-200 dark:border-zinc-800',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className={cx(
            'min-w-0 truncate font-mono text-[13px] font-semibold',
            dimmed
              ? 'text-zinc-500 line-through decoration-zinc-400/60'
              : 'text-zinc-900 dark:text-zinc-100',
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
          dimmed ? 'text-zinc-400 dark:text-zinc-500' : 'text-zinc-600 dark:text-zinc-400',
        )}
      >
        {skill.status === 'shadowed' && shadowedByLabel
          ? `Hidden by the ${shadowedByLabel} skill with the same name.`
          : (skill.description ?? 'No description.')}
      </p>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
        {counts.error > 0 && (
          <Chip className="text-rose-700 dark:text-rose-300">
            <CircleX className="size-3" aria-hidden /> {counts.error}
          </Chip>
        )}
        {counts.warning > 0 && (
          <Chip className="text-amber-700 dark:text-amber-300">
            <TriangleAlert className="size-3" aria-hidden /> {counts.warning}
          </Chip>
        )}
        {skill.disableModelInvocation && (
          <Chip>
            <Hand className="size-3" aria-hidden /> manual only
          </Chip>
        )}
        {skill.override && skill.override.value !== 'on' && skill.status !== 'off' && (
          <Chip>{skill.override.value}</Chip>
        )}
        {skill.context.listed && (
          <span className="ml-auto text-zinc-400 tabular-nums dark:text-zinc-500">
            ~{skill.context.estimatedTokens} tok
          </span>
        )}
      </div>
    </button>
  );
}

function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400',
        className,
      )}
    >
      {children}
    </span>
  );
}
