import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from '../../lib/cx.ts';
import { TONE_DOT, TONE_SOFT, type Tone } from './tone.ts';

interface BadgeProps {
  tone?: Tone;
  /** Show a coloured dot before the label. */
  dot?: boolean;
  icon?: LucideIcon;
  title?: string;
  className?: string;
  children: ReactNode;
}

/** Rounded status label. Colour is never the only signal: always pass text. */
export function Badge({
  tone = 'neutral',
  dot,
  icon: Icon,
  title,
  className,
  children,
}: BadgeProps) {
  return (
    <span
      title={title}
      className={cx(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] leading-4 font-medium whitespace-nowrap ring-1 ring-inset',
        TONE_SOFT[tone],
        className,
      )}
    >
      {dot && <span className={cx('size-1.5 rounded-full', TONE_DOT[tone])} aria-hidden />}
      {Icon && <Icon className="size-3" aria-hidden />}
      {children}
    </span>
  );
}

/** Small square tag for metadata (counts, flags). */
export function Chip({
  tone = 'neutral',
  icon: Icon,
  title,
  className,
  children,
}: Omit<BadgeProps, 'dot'>) {
  return (
    <span
      title={title}
      className={cx(
        'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] leading-4 font-medium whitespace-nowrap',
        TONE_SOFT[tone],
        className,
      )}
    >
      {Icon && <Icon className="size-3" aria-hidden />}
      {children}
    </span>
  );
}
