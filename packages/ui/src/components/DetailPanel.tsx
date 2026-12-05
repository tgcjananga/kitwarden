import { LIMITS, type Diagnostic, type SkillRecord } from '@kitwarden/core';
import {
  ArrowRight,
  Check,
  CircleCheck,
  CircleX,
  Copy,
  EyeOff,
  Info,
  Lock,
  TriangleAlert,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { STATUS_META, cx, plural } from '../lib/meta.ts';
import { PathText } from './PathText.tsx';
import { StatusBadge } from './StatusBadge.tsx';

interface Props {
  skill: SkillRecord;
  winner: SkillRecord | undefined;
  onSelect: (id: string) => void;
  onClose: () => void;
}

export function DetailPanel({ skill, winner, onSelect, onClose }: Props) {
  const diagnostics = skill.diagnostics.filter((d) => d.code !== 'shadowed');
  const fields = Object.entries(skill.fields);

  return (
    <aside
      aria-label={`Details for ${skill.invokeAs}`}
      className="flex w-[420px] shrink-0 flex-col border-l border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950"
    >
      <header className="flex items-start gap-3 border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="truncate font-mono text-base font-semibold text-zinc-900 dark:text-zinc-100">
              {skill.invokeAs}
            </h2>
            <StatusBadge status={skill.status} />
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-500">
            {skill.scope.label}
            {!skill.scope.writable && (
              <>
                <span aria-hidden>·</span>
                <Lock className="size-3" aria-hidden /> read-only
              </>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          aria-label="Close details (Esc)"
        >
          <X className="size-4" />
        </button>
      </header>

      <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
        <StatusExplanation skill={skill} winner={winner} onSelect={onSelect} />

        <Section title="What Claude sees">
          {skill.context.listed ? (
            <>
              <pre className="rounded-lg bg-zinc-950 p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap text-zinc-100 dark:bg-zinc-900">
                {skill.context.text}
              </pre>
              <p className="mt-2 text-xs text-zinc-500">
                ~{skill.context.estimatedTokens} tokens in the skill listing, on every turn.
                {skill.context.truncated && (
                  <span className="text-amber-700 dark:text-amber-300">
                    {' '}
                    Cut at {LIMITS.listingChars.toLocaleString()} characters.
                  </span>
                )}
              </p>
            </>
          ) : (
            <p className="flex items-start gap-2 rounded-lg bg-zinc-50 p-3 text-sm text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
              <EyeOff className="mt-0.5 size-4 shrink-0" aria-hidden />
              {notListedReason(skill)}
            </p>
          )}
        </Section>

        <Section title={`Checks (${diagnostics.length})`}>
          {diagnostics.length === 0 ? (
            <p className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-300">
              <CircleCheck className="size-4" aria-hidden /> No problems found.
            </p>
          ) : (
            <ul className="space-y-2">
              {diagnostics.map((d, i) => (
                <DiagnosticItem key={`${d.code}-${i}`} diagnostic={d} />
              ))}
            </ul>
          )}
        </Section>

        <Section title="Frontmatter">
          {fields.length === 0 ? (
            <p className="text-sm text-zinc-500">No fields.</p>
          ) : (
            <dl className="divide-y divide-zinc-100 rounded-lg border border-zinc-200 text-xs dark:divide-zinc-800 dark:border-zinc-800">
              {fields.map(([key, value]) => (
                <div key={key} className="grid grid-cols-[120px_1fr] gap-3 px-3 py-2">
                  <dt className="truncate font-mono text-zinc-500" title={key}>
                    {key}
                  </dt>
                  <dd className="font-mono break-words whitespace-pre-wrap text-zinc-800 dark:text-zinc-200">
                    {typeof value === 'string' ? value : JSON.stringify(value, null, 2)}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          <p className="mt-2 text-xs text-zinc-500">
            {plural(skill.bodyLines, 'line')} of instructions (recommended under{' '}
            {LIMITS.recommendedBodyLines}
            ).
          </p>
        </Section>

        <Section title="Location">
          <CopyPath path={skill.file} />
        </Section>
      </div>
    </aside>
  );
}

function StatusExplanation({
  skill,
  winner,
  onSelect,
}: {
  skill: SkillRecord;
  winner: SkillRecord | undefined;
  onSelect: (id: string) => void;
}) {
  if (skill.status === 'shadowed' && winner) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
        <p>
          Hidden. Claude Code runs the <strong>{winner.scope.label}</strong> skill with the same
          name instead.
        </p>
        <button
          type="button"
          onClick={() => onSelect(winner.id)}
          className="mt-2 inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline"
        >
          Show the winning skill <ArrowRight className="size-3.5" aria-hidden />
        </button>
      </div>
    );
  }
  if (skill.status === 'off') {
    return (
      <p className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-sm text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
        Turned off in <code className="font-mono text-xs">{skill.override?.source}</code>.
      </p>
    );
  }
  if (skill.status === 'invalid') {
    return (
      <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
        {skill.diagnostics[0]?.message ?? STATUS_META.invalid.explain}
      </p>
    );
  }
  return null;
}

function notListedReason(skill: SkillRecord): string {
  if (skill.status === 'shadowed') return 'Not shown to Claude: another skill with this name wins.';
  if (skill.status === 'off') return 'Not shown to Claude: turned off in settings.';
  if (skill.status === 'invalid') return 'Not shown to Claude: this skill does not load.';
  if (skill.disableModelInvocation)
    return 'Not shown to Claude (disable-model-invocation). Runs only when you type its name.';
  if (skill.override?.value === 'user-invocable-only')
    return 'Not shown to Claude (user-invocable-only). Runs only when you type its name.';
  return 'Not shown to Claude.';
}

function DiagnosticItem({ diagnostic: d }: { diagnostic: Diagnostic }) {
  const style = {
    error: { icon: CircleX, color: 'text-rose-600 dark:text-rose-400' },
    warning: { icon: TriangleAlert, color: 'text-amber-600 dark:text-amber-400' },
    info: { icon: Info, color: 'text-sky-600 dark:text-sky-400' },
  }[d.severity];
  const Icon = style.icon;
  return (
    <li className="flex gap-2.5 text-sm">
      <Icon className={cx('mt-0.5 size-4 shrink-0', style.color)} aria-label={d.severity} />
      <div className="min-w-0">
        <p className="text-zinc-800 dark:text-zinc-200">{d.message}</p>
        <p className="mt-0.5 font-mono text-[11px] text-zinc-400">{d.code}</p>
      </div>
    </li>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-xs font-semibold tracking-wide text-zinc-500 uppercase">{title}</h3>
      {children}
    </section>
  );
}

function CopyPath({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center gap-2 rounded-lg border border-zinc-200 px-3 py-2 dark:border-zinc-800">
      <PathText path={path} className="min-w-0 flex-1 text-xs text-zinc-700 dark:text-zinc-300" />
      <button
        type="button"
        onClick={() => {
          void navigator.clipboard.writeText(path).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          });
        }}
        className="rounded p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        aria-label="Copy path"
      >
        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      </button>
    </div>
  );
}
