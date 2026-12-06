/** Shared colour tones. Every toned component maps a tone to these token classes. */
export type Tone = 'brand' | 'accent' | 'success' | 'warning' | 'danger' | 'neutral';

export const TONE_SOFT: Record<Tone, string> = {
  brand: 'bg-brand-soft text-brand ring-brand/25',
  accent: 'bg-accent-soft text-accent ring-accent/25',
  success: 'bg-success-bg text-success-fg ring-success-line',
  warning: 'bg-warning-bg text-warning-fg ring-warning-line',
  danger: 'bg-danger-bg text-danger-fg ring-danger-line',
  neutral: 'bg-neutral-bg text-neutral-fg ring-neutral-line',
};

export const TONE_DOT: Record<Tone, string> = {
  brand: 'bg-brand',
  accent: 'bg-accent',
  success: 'bg-success-fg',
  warning: 'bg-warning-fg',
  danger: 'bg-danger-fg',
  neutral: 'bg-neutral-fg',
};

export const TONE_TEXT: Record<Tone, string> = {
  brand: 'text-brand',
  accent: 'text-accent',
  success: 'text-success-fg',
  warning: 'text-warning-fg',
  danger: 'text-danger-fg',
  neutral: 'text-neutral-fg',
};

/** Focus ring used by every interactive element. */
export const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
