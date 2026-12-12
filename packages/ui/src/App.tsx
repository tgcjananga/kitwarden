import type { HostClient } from '@kitwarden/api';
import type { Inspection, SkillRecord } from '@kitwarden/core';
import { CircleX, Info, LoaderCircle } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { LogoMark } from './components/brand/Logo.tsx';
import { AppHeader } from './components/layout/AppHeader.tsx';
import { DetailPanel } from './components/skills/DetailPanel.tsx';
import { PrecedenceGuide } from './components/skills/PrecedenceGuide.tsx';
import { ScopeColumn } from './components/skills/ScopeColumn.tsx';
import { Callout } from './components/ui/index.ts';
import { useTheme } from './hooks/useTheme.ts';
import { SCOPE_META } from './lib/meta.ts';

export function App({ client }: { client: HostClient }) {
  const [data, setData] = useState<Inspection | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState<'connected' | 'reconnecting'>('reconnecting');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [theme, setTheme] = useTheme();
  const searchRef = useRef<HTMLInputElement>(null);
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    // Quick edits start overlapping requests: only the newest may update the page.
    const request = ++latestRequest.current;
    try {
      const result = await client.inspect();
      if (request !== latestRequest.current) return;
      setData(result);
      setError(null);
    } catch (e) {
      if (request !== latestRequest.current) return;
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

  if (error && !data) {
    return (
      <FullScreen>
        <Callout tone="danger" icon={CircleX} className="max-w-md">
          <strong>Cannot reach kitwarden.</strong> {error}
        </Callout>
      </FullScreen>
    );
  }
  if (!data) {
    return (
      <FullScreen>
        <LoaderCircle className="size-5 animate-spin text-brand" aria-hidden />
        <span className="text-sm text-fg-muted">Loading skills…</span>
      </FullScreen>
    );
  }

  const columns = data.scopes
    .filter((s) => s.kind === 'project' || s.kind === 'personal' || s.exists || s.skillCount > 0)
    .sort((a, b) => SCOPE_META[a.kind].order - SCOPE_META[b.kind].order);

  return (
    <div className="flex h-screen flex-col bg-bg text-fg">
      <AppHeader
        data={data}
        query={query}
        onQuery={setQuery}
        searchRef={searchRef}
        theme={theme}
        onTheme={setTheme}
        live={live}
        onRefresh={() => void load()}
      />

      {(data.notes.length > 0 || error) && (
        <div className="space-y-1 border-b border-line bg-brand-soft px-6 py-2 text-xs text-fg">
          {error && <p className="text-danger-fg">Refresh failed: {error}</p>}
          {data.notes.map((n, i) => (
            <p key={i} className="flex items-center gap-1.5">
              <Info className="size-3.5 shrink-0 text-brand" aria-hidden /> {n.message}
            </p>
          ))}
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        <main className="flex min-h-0 flex-1 gap-4 overflow-x-auto p-5">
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
          {!selected && <PrecedenceGuide />}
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

function FullScreen({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-3 bg-bg p-8">
      <LogoMark className="mb-2 size-10" />
      {children}
    </div>
  );
}
