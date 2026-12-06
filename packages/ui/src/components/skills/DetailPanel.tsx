import { LIMITS, type Diagnostic, type SkillRecord } from '@kitwarden/core';
import {
  ArrowRight,
  CircleCheck,
  CircleX,
  EyeOff,
  Info,
  Lock,
  TriangleAlert,
  X,
} from 'lucide-react';
import { cx, plural } from '../../lib/cx.ts';
import { SCOPE_META, STATUS_META } from '../../lib/meta.ts';
import {
  Badge,
  Button,
  Callout,
  CopyField,
  IconButton,
  Section,
  TONE_TEXT,
  type Tone,
} from '../ui/index.ts';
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
  const scope = SCOPE_META[skill.scope.kind];
  const ScopeIcon = scope.icon;

  return (
    <aside
      aria-label={`Details for ${skill.invokeAs}`}
      className={cx(
        'flex w-[440px] shrink-0 flex-col border-l border-line bg-surface',
        'max-lg:fixed max-lg:inset-y-0 max-lg:right-0 max-lg:z-20 max-lg:w-full max-lg:max-w-md max-lg:shadow-2xl',
      )}
    >
      <header className="flex items-start gap-3 border-b border-line px-6 py-5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="truncate font-mono text-base font-semibold text-fg">{skill.invokeAs}</h2>
            <StatusBadge status={skill.status} />
          </div>
          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-fg-muted">
            <ScopeIcon className={cx('size-3.5', scope.text)} aria-hidden />
            {skill.scope.label}
            {!skill.scope.writable && (
              <Badge icon={Lock} className="ml-1">
                read-only
              </Badge>
            )}
          </p>
        </div>
        <IconButton icon={X} label="Close details (Esc)" onClick={onClose} />
      </header>

      <div className="flex-1 space-y-7 overflow-y-auto px-6 py-6">
        <StatusExplanation skill={skill} winner={winner} onSelect={onSelect} />

        <Section title="What Claude sees">
          {skill.context.listed ? (
            <>
              <div className="overflow-hidden rounded-xl bg-code-bg shadow-inner">
                <div className="tri-stripe h-[3px]" aria-hidden />
                <pre className="p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-code-fg">
                  {skill.context.text}
                </pre>
              </div>
              <p className="mt-2 text-xs text-fg-muted">
                <span className="font-mono font-semibold text-fg">
                  ~{skill.context.estimatedTokens}
                </span>{' '}
                tokens in the skill listing, on every turn.
                {skill.context.truncated && (
                  <span className="text-warning-fg">
                    {' '}
                    Cut at {LIMITS.listingChars.toLocaleString()} characters.
                  </span>
                )}
              </p>
            </>
          ) : (
            <Callout icon={EyeOff}>{notListedReason(skill)}</Callout>
          )}
        </Section>

        <Section title={`Checks · ${diagnostics.length}`}>
          {diagnostics.length === 0 ? (
            <Callout tone="success" icon={CircleCheck}>
              No problems found.
            </Callout>
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
              {diagnostics.map((d, i) => (
                <DiagnosticRow key={`${d.code}-${i}`} diagnostic={d} />
              ))}
            </ul>
          )}
        </Section>

        <Section title="Frontmatter">
          {fields.length === 0 ? (
            <p className="text-sm text-fg-muted">No fields.</p>
          ) : (
            <dl className="divide-y divide-line overflow-hidden rounded-xl border border-line text-xs">
              {fields.map(([key, value]) => (
                <div key={key} className="grid grid-cols-[120px_1fr] gap-3 px-3.5 py-2.5">
                  <dt className="truncate font-mono text-fg-subtle" title={key}>
                    {key}
                  </dt>
                  <dd className="font-mono break-words whitespace-pre-wrap text-fg">
                    {typeof value === 'string' ? value : JSON.stringify(value, null, 2)}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          <p className="mt-2 text-xs text-fg-muted">
            {plural(skill.bodyLines, 'line')} of instructions (recommended under{' '}
            {LIMITS.recommendedBodyLines}).
          </p>
        </Section>

        <Section title="Location">
          <CopyField value={skill.file} label="Copy path" />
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
      <Callout
        tone="warning"
        action={
          <Button
            variant="link"
            size="sm"
            iconRight={ArrowRight}
            onClick={() => onSelect(winner.id)}
          >
            Show the winning skill
          </Button>
        }
      >
        Hidden. Claude Code runs the <strong>{winner.scope.label}</strong> skill with the same name
        instead.
      </Callout>
    );
  }
  if (skill.status === 'off') {
    return (
      <Callout>
        Turned off in <code className="font-mono text-xs">{skill.override?.source}</code>.
      </Callout>
    );
  }
  if (skill.status === 'invalid') {
    return (
      <Callout tone="danger">
        {skill.diagnostics[0]?.message ?? STATUS_META.invalid.explain}
      </Callout>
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

const SEVERITY: Record<Diagnostic['severity'], { icon: typeof Info; tone: Tone }> = {
  error: { icon: CircleX, tone: 'danger' },
  warning: { icon: TriangleAlert, tone: 'warning' },
  info: { icon: Info, tone: 'brand' },
};

function DiagnosticRow({ diagnostic: d }: { diagnostic: Diagnostic }) {
  const { icon: Icon, tone } = SEVERITY[d.severity];
  return (
    <li className="flex gap-3 bg-surface px-3.5 py-3 text-sm">
      <Icon className={cx('mt-0.5 size-4 shrink-0', TONE_TEXT[tone])} aria-label={d.severity} />
      <div className="min-w-0">
        <p className="leading-relaxed text-fg">{d.message}</p>
        <p className="mt-1 font-mono text-[11px] text-fg-subtle">{d.code}</p>
      </div>
    </li>
  );
}
