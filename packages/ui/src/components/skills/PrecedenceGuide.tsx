import { cx } from '../../lib/cx.ts';
import { Kbd, TriStripe } from '../ui/index.ts';

const ORDER = [
  { label: 'Managed', dot: 'bg-scope-other' },
  { label: 'Personal', dot: 'bg-scope-personal' },
  { label: 'Project', dot: 'bg-scope-project' },
];

/** Explains Claude Code's precedence rules next to the board. */
export function PrecedenceGuide() {
  return (
    <aside className="w-60 shrink-0 self-start overflow-hidden rounded-2xl border border-line bg-surface shadow-xs">
      <TriStripe className="h-1" />
      <div className="space-y-3 p-4 text-xs leading-relaxed text-fg-muted">
        <p className="text-sm font-semibold text-fg">Which skill wins?</p>
        <p>When two skills share a name, Claude Code uses the highest:</p>
        <ol className="space-y-1.5" aria-label="Precedence order, highest first">
          {ORDER.map((item, i) => (
            <li
              key={item.label}
              className="flex items-center gap-2 rounded-lg bg-surface-sunken px-2.5 py-1.5 font-medium text-fg"
            >
              <span className="font-mono text-[11px] text-fg-subtle">{i + 1}</span>
              <span className={cx('size-2 rounded-full', item.dot)} aria-hidden />
              {item.label}
              {i === 0 && (
                <span className="ml-auto text-[10px] font-normal text-fg-subtle">wins</span>
              )}
            </li>
          ))}
        </ol>
        <p>
          Synced claude.ai skills never hide others. They run as{' '}
          <code className="font-mono text-[11px] text-accent">anthropic-skills:name</code>.
        </p>
        <p className="flex flex-wrap items-center gap-1 border-t border-line pt-3 text-fg-subtle">
          <Kbd>/</Kbd> search <span aria-hidden>·</span> <Kbd>Esc</Kbd> close
        </p>
      </div>
    </aside>
  );
}
