import { Search, type LucideIcon } from 'lucide-react';
import type { InputHTMLAttributes, Ref } from 'react';
import { cx } from '../../lib/cx.ts';
import { FOCUS_RING } from './tone.ts';
import { Kbd } from './Surface.tsx';

interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  shortcut?: string;
  ref?: Ref<HTMLInputElement>;
}

/** Search field with a visible-to-screen-readers label and an optional shortcut hint. */
export function SearchInput({ label, shortcut, className, ref, ...props }: SearchInputProps) {
  return (
    <label className={cx('relative block', className)}>
      <span className="sr-only">{label}</span>
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-subtle"
        aria-hidden
      />
      <input
        ref={ref}
        type="search"
        className="h-9 w-full rounded-lg border border-line bg-surface pr-9 pl-9 text-sm text-fg shadow-xs transition-colors placeholder:text-fg-subtle hover:border-line-strong focus:border-brand focus:ring-2 focus:ring-brand/20 focus:outline-none"
        {...props}
      />
      {shortcut && (
        <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2">
          <Kbd>{shortcut}</Kbd>
        </span>
      )}
    </label>
  );
}

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
}

/** Single-choice group of buttons (radio semantics). Icon-only when `iconOnly` is set. */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  iconOnly,
}: {
  label: string;
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  iconOnly?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex h-9 items-center gap-0.5 rounded-lg border border-line bg-surface-sunken p-0.5"
    >
      {options.map(({ value: v, label: l, icon: Icon }) => {
        const active = v === value;
        return (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={iconOnly ? l : undefined}
            title={l}
            onClick={() => onChange(v)}
            className={cx(
              'inline-flex h-full cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs font-medium transition-colors duration-150',
              FOCUS_RING,
              active ? 'bg-surface text-brand shadow-sm' : 'text-fg-muted hover:text-fg',
            )}
          >
            {Icon && <Icon className="size-4" aria-hidden />}
            {!iconOnly && l}
          </button>
        );
      })}
    </div>
  );
}
