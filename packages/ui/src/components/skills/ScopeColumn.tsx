import type { ScopeReport, SkillRecord } from '@kitwarden/core';
import { Lock, SearchX } from 'lucide-react';
import { cx } from '../../lib/cx.ts';
import { SCOPE_META } from '../../lib/meta.ts';
import { Badge, EmptyState, PathText } from '../ui/index.ts';
import { SkillCard } from './SkillCard.tsx';

interface Props {
  scope: ScopeReport;
  skills: SkillRecord[];
  selectedId: string | null;
  filtered: boolean;
  labelFor: (id: string | null) => string | undefined;
  onSelect: (id: string) => void;
}

export function ScopeColumn({ scope, skills, selectedId, filtered, labelFor, onSelect }: Props) {
  const meta = SCOPE_META[scope.kind];
  const Icon = meta.icon;

  return (
    <section
      aria-label={`${scope.label} skills`}
      className="relative flex min-h-0 w-[316px] shrink-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface-sunken"
    >
      <span className={cx('absolute inset-x-0 top-0 h-[3px]', meta.bg)} aria-hidden />
      <header className="px-4 pt-4 pb-3">
        <div className="flex items-center gap-2">
          <span
            className={cx(
              'grid size-7 place-items-center rounded-lg bg-surface shadow-xs',
              meta.text,
            )}
          >
            <Icon className="size-4" aria-hidden />
          </span>
          <h2 className="text-sm font-semibold text-fg">{scope.label}</h2>
          <span className="rounded-full bg-surface px-2 font-mono text-[11px] font-semibold text-fg-muted tabular-nums shadow-xs">
            {skills.length}
          </span>
          {!scope.writable && (
            <Badge
              icon={Lock}
              className="ml-auto"
              title="kitwarden will not change skills in this scope"
            >
              read-only
            </Badge>
          )}
        </div>
        <div className="mt-2 flex items-center gap-1 text-[11px] text-fg-subtle">
          <PathText path={scope.paths[0] ?? ''} className="min-w-0" />
          {scope.paths.length > 1 && (
            <span className="shrink-0" title={scope.paths.join('\n')}>
              +{scope.paths.length - 1}
            </span>
          )}
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-3 pb-3">
        {skills.map((skill) => (
          <SkillCard
            key={skill.id}
            skill={skill}
            selected={skill.id === selectedId}
            shadowedByLabel={labelFor(skill.shadowedBy)}
            onSelect={onSelect}
          />
        ))}
        {skills.length === 0 &&
          (filtered ? (
            <EmptyState icon={SearchX} title="No matching skills" className="flex-1" />
          ) : (
            <EmptyState
              icon={Icon}
              title={`No ${scope.label.toLowerCase()} skills yet`}
              hint={meta.hint}
              className="flex-1"
            />
          ))}
      </div>
    </section>
  );
}
