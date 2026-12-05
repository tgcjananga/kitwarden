import type { HostClient } from '@kitwarden/api';
import type { Inspection, SkillRecord } from '@kitwarden/core';
import { Info, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DetailPanel } from './components/DetailPanel.tsx';
import { PathText } from './components/PathText.tsx';
import { ScopeColumn } from './components/ScopeColumn.tsx';
import { SCOPE_META, cx } from './lib/meta.ts';

export function App({ client }: { client: HostClient }) {
  const [data, setData] = useState<Inspection | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState<'connected' | 'reconnecting'>('reconnecting');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      setData(await client.inspect());
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [client]);

  useEffect(() => {
    void load();
    return client.subscribe((event) => {
      if (event.type === 'changed') void load();
      else setLive(event.status);
    });
  }, [client, load]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLInputElement;
      if (e.key === '/' && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === 'Escape') {
        if (typing) (e.target as HTMLInputElement).blur();
        else setSelectedId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const byId = useMemo(() => new Map(data?.skills.map((s) => [s.id, s]) ?? []), [data]);
  const selected = selectedId ? byId.get(selectedId) : undefined;

  const matches = useCallback(
    (s: SkillRecord) => {
      const q = query.trim().toLowerCase();
      return (
        q === '' ||
        s.invokeAs.toLowerCase().includes(q) ||
        (s.description ?? '').toLowerCase().includes(q)
      );
    },
    [query],
  );

  if (error && !data) return <FullMessage title="Cannot reach kitwarden" detail={error} />;
  if (!data) return <FullMessage title="Loading skills…" />;

  const columns = data.scopes
    .filter((s) => s.kind === 'project' || s.kind === 'personal' || s.exists || s.skillCount > 0)
    .sort((a, b) => SCOPE_META[a.kind].order - SCOPE_META[b.kind].order);

  const count = (status: SkillRecord['status']) =>
    data.skills.filter((s) => s.status === status).length;
  const tokens = data.skills.reduce((sum, s) => sum + s.context.estimatedTokens, 0);

  return (
    <div className="flex h-screen flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <header className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-zinc-200 bg-white px-5 py-3 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="size-5 text-indigo-600 dark:text-indigo-400" aria-hidden />
          <span className="font-semibold tracking-tight">kitwarden</span>
          <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
            {data.agent.displayName}
          </span>
        </div>

        <PathText path={data.project ?? ''} className="min-w-0 flex-1 text-xs text-zinc-500" />

        <dl className="flex items-center gap-4 text-xs text-zinc-600 dark:text-zinc-400">
          <Stat label="skills" value={data.skills.length} />
          <Stat label="active" value={count('active')} />
          {count('shadowed') > 0 && (
            <Stat label="shadowed" value={count('shadowed')} accent="text-amber-600" />
          )}
          {count('off') > 0 && <Stat label="off" value={count('off')} />}
          {count('invalid') > 0 && (
            <Stat label="not loaded" value={count('invalid')} accent="text-rose-600" />
          )}
          <span
            className="border-l border-zinc-200 pl-4 dark:border-zinc-800"
            title="Estimated size of the skill listing Claude receives on every turn"
          >
            <span className="font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
              ~{tokens.toLocaleString()}
            </span>{' '}
            tokens / turn
          </span>
        </dl>

        <div className="flex items-center gap-3">
          <label className="relative">
            <span className="sr-only">Search skills</span>
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search  /"
              className="w-52 rounded-md border border-zinc-200 bg-white py-1.5 pr-2 pl-8 text-sm placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900"
            />
          </label>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            title={live === 'connected' ? 'Live: updates when skill files change' : 'Reconnecting…'}
          >
            <span
              className={cx(
                'size-2 rounded-full',
                live === 'connected' ? 'bg-emerald-500' : 'animate-pulse bg-amber-500',
              )}
              aria-hidden
            />
            <RefreshCw className="size-3.5" aria-hidden />
            <span className="sr-only">Refresh</span>
          </button>
        </div>
      </header>

      {(data.notes.length > 0 || error) && (
        <div className="space-y-1 border-b border-zinc-200 bg-sky-50 px-5 py-2 text-xs text-sky-900 dark:border-zinc-800 dark:bg-sky-500/10 dark:text-sky-200">
          {error && <p>Refresh failed: {error}</p>}
          {data.notes.map((n, i) => (
            <p key={i} className="flex items-center gap-1.5">
              <Info className="size-3.5 shrink-0" aria-hidden /> {n.message}
            </p>
          ))}
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        <main className="flex min-h-0 flex-1 gap-4 overflow-x-auto p-4">
          {columns.map((scope) => (
            <ScopeColumn
              key={scope.kind}
              scope={scope}
              skills={data.skills.filter((s) => s.scope.kind === scope.kind && matches(s))}
              filtered={query.trim() !== ''}
              selectedId={selectedId}
              labelFor={(id) => (id ? byId.get(id)?.scope.label : undefined)}
              onSelect={setSelectedId}
            />
          ))}
          <PrecedenceHint />
        </main>

        {selected && (
          <DetailPanel
            skill={selected}
            winner={selected.shadowedBy ? byId.get(selected.shadowedBy) : undefined}
            onSelect={setSelectedId}
            onClose={() => setSelectedId(null)}
          />
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: number; accent?: string }) {
  return (
    <div className="flex items-baseline gap-1">
      <dd className={cx('font-semibold text-zinc-900 tabular-nums dark:text-zinc-100', accent)}>
        {value}
      </dd>
      <dt>{label}</dt>
    </div>
  );
}

function PrecedenceHint() {
  return (
    <aside className="w-56 shrink-0 self-start rounded-xl border border-dashed border-zinc-300 p-4 text-xs leading-relaxed text-zinc-500 dark:border-zinc-700">
      <p className="font-semibold text-zinc-700 dark:text-zinc-300">Which skill wins?</p>
      <p className="mt-1">
        When two skills share a name, Claude Code uses: <br />
        <span className="font-medium text-zinc-700 dark:text-zinc-300">
          Managed › Personal › Project
        </span>
      </p>
      <p className="mt-2">
        Synced claude.ai skills never hide others. They run as <code>anthropic-skills:name</code>.
      </p>
      <p className="mt-2 text-zinc-400">
        Press <kbd className="rounded border border-zinc-300 px-1 dark:border-zinc-700">/</kbd> to
        search, <kbd className="rounded border border-zinc-300 px-1 dark:border-zinc-700">Esc</kbd>{' '}
        to close.
      </p>
    </aside>
  );
}

function FullMessage({ title, detail }: { title: string; detail?: string }) {
  return (
    <div className="flex h-screen items-center justify-center bg-zinc-50 p-8 text-center dark:bg-zinc-950">
      <div>
        <p className="font-semibold text-zinc-900 dark:text-zinc-100">{title}</p>
        {detail && <p className="mt-2 text-sm text-zinc-500">{detail}</p>}
      </div>
    </div>
  );
}
