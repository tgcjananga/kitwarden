import { useId } from 'react';
import { cx } from '../../lib/cx.ts';

/**
 * "Skill Stack": three fanned cards in the tri-tone (navy, azure, cyan),
 * one per scope. The gaps between cards are cut with masks, so the mark sits
 * cleanly on any background in light and dark themes.
 */
export function LogoMark({ className }: { className?: string }) {
  const id = useId();
  const behindMid = `${id}-a`;
  const behindFront = `${id}-b`;
  return (
    <svg viewBox="0 0 64 64" className={cx('size-7', className)} aria-hidden>
      <defs>
        <mask id={behindMid}>
          <rect width="64" height="64" fill="white" />
          <rect
            x="17"
            y="14"
            width="30"
            height="36"
            rx="7"
            fill="black"
            stroke="black"
            strokeWidth="6"
          />
        </mask>
        <mask id={behindFront}>
          <rect width="64" height="64" fill="white" />
          <rect
            x="26"
            y="8"
            width="30"
            height="36"
            rx="7"
            fill="black"
            stroke="black"
            strokeWidth="6"
          />
        </mask>
      </defs>
      <rect
        x="8"
        y="20"
        width="30"
        height="36"
        rx="7"
        fill="var(--tri-1)"
        mask={`url(#${behindMid})`}
      />
      <rect
        x="17"
        y="14"
        width="30"
        height="36"
        rx="7"
        fill="var(--tri-2)"
        mask={`url(#${behindFront})`}
      />
      <rect x="26" y="8" width="30" height="36" rx="7" fill="var(--tri-3)" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-2', className)}>
      <LogoMark />
      <span className="text-[17px] font-semibold tracking-tight text-fg">
        kit<span className="text-brand">warden</span>
      </span>
    </span>
  );
}
