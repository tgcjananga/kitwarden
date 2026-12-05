import type { ScopeReport, SkillRecord } from '@kitwarden/core';
import { Lock } from 'lucide-react';
import { SCOPE_META, cx } from '../lib/meta.ts';
import { PathText } from './PathText.tsx';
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
  const path = scope.paths[0] ?? '';

  return (
    <section
      aria-label={`${scope.label} skills`}
      className="flex min-h-0 w-[300px] shrink-0 flex-col rounded-xl bg-zinc-100/70 dark:bg-zinc-900/50"
    >
      <header className="px-3 pt-3 pb-2">
        <div className="flex items-center gap-2">
          <Icon className="size-4 text-zinc-500" aria-hidden />
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{scope.label}</h2>
          <span className="rounded-full bg-zinc-200 px-1.5 text-[11px] font-medium text-zinc-600 tabular-nums dark:bg-zinc-800 dark:text-zinc-400">
            {skills.length}
          </span>
          {!scope.writable && (
            <span
              className="ml-auto inline-flex items-center gap-1 text-[11px] text-zinc-500"
              title="kitwarden will not change skills in this scope"
            >
              <Lock className="size-3" aria-hidden /> read-only
            </span>
          )}
        </div>
        <div className="mt-1 flex items-center gap-1 text-[11px] text-zinc-500">
          <PathText path={path} className="min-w-0" />
          {scope.paths.length > 1 && (
            <span className="shrink-0" title={scope.paths.join('\n')}>
              +{scope.paths.length - 1}
            </span>
          )}
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2">
        {skills.map((skill) => (
          <SkillCard
            key={skill.id}
            skill={skill}
            selected={skill.id === selectedId}
            shadowedByLabel={labelFor(skill.shadowedBy)}
            onSelect={onSelect}
          />
        ))}
        {skills.length === 0 && (
          <div
            className={cx(
              'flex flex-1 flex-col items-center justify-center rounded-lg border-2 border-dashed border-zinc-300 p-6 text-center dark:border-zinc-700',
            )}
          >
            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              {filtered ? 'No matching skills' : `No ${scope.label.toLowerCase()} skills yet`}
            </p>
            {!filtered && <p className="mt-1 text-xs text-zinc-500">{meta.hint}</p>}
          </div>
        )}
      </div>
    </section>
  );
}
