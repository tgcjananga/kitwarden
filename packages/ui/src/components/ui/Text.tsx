import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { cx } from '../../lib/cx.ts';
import { IconButton } from './Button.tsx';

/** A file path that, when too long, is cut at the start so the useful end stays visible. */
export function PathText({ path, className }: { path: string; className?: string }) {
  return (
    <span
      className={cx('block truncate text-left font-mono [direction:rtl]', className)}
      title={path}
    >
      <bdi dir="ltr">{path}</bdi>
    </span>
  );
}

/** Read-only value with a copy button. */
export function CopyField({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center gap-1 rounded-lg border border-line bg-surface-sunken py-1 pr-1 pl-3">
      <PathText path={value} className="min-w-0 flex-1 text-xs text-fg" />
      <IconButton
        size="sm"
        icon={copied ? Check : Copy}
        label={copied ? 'Copied' : label}
        onClick={() => {
          void navigator.clipboard.writeText(value).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          });
        }}
      />
    </div>
  );
}

/** Number + label pair for summaries. */
export function Stat({
  value,
  label,
  className,
}: {
  value: string | number;
  label: string;
  className?: string;
}) {
  return (
    <div className="flex items-baseline gap-1.5 whitespace-nowrap">
      <span className={cx('font-mono text-sm font-semibold text-fg tabular-nums', className)}>
        {value}
      </span>
      <span className="text-xs text-fg-muted">{label}</span>
    </div>
  );
}

/** The navy | azure | cyan signature stripe. */
export function TriStripe({ className }: { className?: string }) {
  return <div className={cx('tri-stripe', className)} aria-hidden />;
}
