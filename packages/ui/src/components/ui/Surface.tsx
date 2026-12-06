import { CircleAlert, CircleX, Info, TriangleAlert, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from '../../lib/cx.ts';
import { FOCUS_RING, TONE_SOFT, type Tone } from './tone.ts';

/** Selectable card. Renders a button so it is keyboard- and screen-reader-friendly. */
export function CardButton({
  selected,
  dimmed,
  onClick,
  className,
  children,
}: {
  selected?: boolean;
  dimmed?: boolean;
  onClick: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cx(
        'group relative w-full cursor-pointer rounded-xl border bg-surface p-3.5 text-left transition duration-150',
        'hover:-translate-y-px hover:border-line-strong hover:shadow-md hover:shadow-tri-1/5 motion-reduce:hover:translate-y-0',
        FOCUS_RING,
        selected
          ? 'border-brand shadow-md ring-1 shadow-brand/10 ring-brand'
          : 'border-line shadow-xs',
        dimmed && 'bg-surface/70',
        className,
      )}
    >
      {children}
    </button>
  );
}

/** Titled block inside a panel. */
export function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section>
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h3 className="text-[11px] font-semibold tracking-[0.08em] text-fg-subtle uppercase">
          {title}
        </h3>
        {action}
      </div>
      {children}
    </section>
  );
}

const CALLOUT_ICON: Record<Tone, LucideIcon> = {
  brand: Info,
  accent: Info,
  success: Info,
  neutral: Info,
  warning: TriangleAlert,
  danger: CircleX,
};

/** Highlighted message box. */
export function Callout({
  tone = 'neutral',
  icon,
  children,
  action,
  className,
}: {
  tone?: Tone;
  icon?: LucideIcon;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const Icon = icon ?? CALLOUT_ICON[tone] ?? CircleAlert;
  return (
    <div
      className={cx(
        'flex gap-2.5 rounded-xl p-3.5 text-sm ring-1 ring-inset',
        TONE_SOFT[tone],
        className,
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">
        <div className="leading-relaxed">{children}</div>
        {action && <div className="mt-2">{action}</div>}
      </div>
    </div>
  );
}

/** Placeholder shown when a list is empty. */
export function EmptyState({
  icon: Icon,
  title,
  hint,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  hint?: string;
  className?: string;
}) {
  return (
    <div
      className={cx(
        'flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-line-strong/70 px-5 py-8 text-center',
        className,
      )}
    >
      {Icon && (
        <span className="mb-3 grid size-10 place-items-center rounded-full bg-brand-soft text-brand">
          <Icon className="size-5" aria-hidden />
        </span>
      )}
      <p className="text-sm font-medium text-fg">{title}</p>
      {hint && <p className="mt-1 max-w-[30ch] text-xs leading-relaxed text-fg-muted">{hint}</p>}
    </div>
  );
}

/** Keyboard key. */
export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-grid min-w-5 place-items-center rounded-md border border-line-strong bg-surface px-1 font-mono text-[10px] leading-4 text-fg-muted shadow-[0_1px_0_var(--line-strong)]">
      {children}
    </kbd>
  );
}
