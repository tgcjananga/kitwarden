import type { Inspection } from '@kitwarden/core';
import { FolderGit2, Monitor, Moon, RefreshCw, Sun } from 'lucide-react';
import type { Ref } from 'react';
import type { ThemePreference } from '../../hooks/useTheme.ts';
import { cx } from '../../lib/cx.ts';
import { Logo } from '../brand/Logo.tsx';
import {
  IconButton,
  PathText,
  SearchInput,
  SegmentedControl,
  Stat,
  TriStripe,
} from '../ui/index.ts';

const THEME_OPTIONS = [
  { value: 'light', label: 'Light theme', icon: Sun },
  { value: 'dark', label: 'Dark theme', icon: Moon },
  { value: 'system', label: 'Match system', icon: Monitor },
] as const;

interface Props {
  data: Inspection;
  query: string;
  onQuery: (q: string) => void;
  searchRef: Ref<HTMLInputElement>;
  theme: ThemePreference;
  onTheme: (t: ThemePreference) => void;
  live: 'connected' | 'reconnecting';
  onRefresh: () => void;
}

export function AppHeader({
  data,
  query,
  onQuery,
  searchRef,
  theme,
  onTheme,
  live,
  onRefresh,
}: Props) {
  const count = (status: string) => data.skills.filter((s) => s.status === status).length;
  const tokens = data.skills.reduce((sum, s) => sum + s.context.estimatedTokens, 0);

  return (
    <header className="bg-surface">
      <TriStripe className="h-1" />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line px-6 py-3">
        <div className="flex items-center gap-3">
          <Logo />
          <span className="rounded-md border border-line bg-surface-sunken px-2 py-0.5 text-xs font-medium text-fg-muted">
            {data.agent.displayName}
          </span>
        </div>

        <div className="flex min-w-0 flex-1 items-center gap-1.5 text-xs text-fg-muted">
          <FolderGit2 className="size-3.5 shrink-0 text-scope-project" aria-hidden />
          <PathText path={data.project ?? ''} className="min-w-0" />
        </div>

        <div className="flex items-center gap-4" aria-label="Summary">
          <Stat value={data.skills.length} label="skills" />
          <Stat value={count('active')} label="active" className="text-success-fg" />
          {count('shadowed') > 0 && (
            <Stat value={count('shadowed')} label="shadowed" className="text-warning-fg" />
          )}
          {count('off') > 0 && <Stat value={count('off')} label="off" />}
          {count('invalid') > 0 && (
            <Stat value={count('invalid')} label="not loaded" className="text-danger-fg" />
          )}
          <div
            className="rounded-lg bg-brand-soft px-2.5 py-1"
            title="Estimated size of the skill listing Claude receives on every turn"
          >
            <Stat
              value={`~${tokens.toLocaleString()}`}
              label="tokens / turn"
              className="text-brand"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <SearchInput
            ref={searchRef}
            label="Search skills"
            placeholder="Search skills"
            shortcut="/"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            className="w-56"
          />
          <SegmentedControl
            label="Theme"
            options={THEME_OPTIONS}
            value={theme}
            onChange={onTheme}
            iconOnly
          />
          <LiveIndicator status={live} />
          <IconButton icon={RefreshCw} label="Refresh" onClick={onRefresh} />
        </div>
      </div>
    </header>
  );
}

function LiveIndicator({ status }: { status: 'connected' | 'reconnecting' }) {
  const connected = status === 'connected';
  return (
    <span
      className="inline-flex items-center gap-1.5 px-1 text-xs text-fg-muted"
      title={connected ? 'Live: updates when skill files change' : 'Reconnecting…'}
    >
      <span className="relative flex size-2">
        {connected && (
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-success-fg opacity-40 motion-reduce:hidden" />
        )}
        <span
          className={cx(
            'relative inline-flex size-2 rounded-full',
            connected ? 'bg-success-fg' : 'bg-warning-fg',
          )}
        />
      </span>
      <span className="max-xl:sr-only">{connected ? 'Live' : 'Reconnecting'}</span>
    </span>
  );
}
