import { HTTP, type HostClient, type HostEventListener } from '@kitwarden/api';
import type { Inspection } from '@kitwarden/core';

const STORAGE_KEY = 'kitwarden.token';

/**
 * Reads the session token from the URL once, keeps it for reloads in this tab,
 * and removes it from the address bar so it does not end up in history.
 */
export function takeToken(): string {
  const url = new URL(window.location.href);
  const fromUrl = url.searchParams.get(HTTP.tokenQuery);
  if (fromUrl) {
    sessionStorage.setItem(STORAGE_KEY, fromUrl);
    url.searchParams.delete(HTTP.tokenQuery);
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    return fromUrl;
  }
  return sessionStorage.getItem(STORAGE_KEY) ?? '';
}

/** `HostClient` for the local web server: JSON over HTTP, changes over SSE. */
export function createHttpClient(token: string): HostClient {
  return {
    async inspect(): Promise<Inspection> {
      const res = await fetch(HTTP.inspectPath, { headers: { [HTTP.tokenHeader]: token } });
      if (res.status === 401) {
        throw new Error('This page is not authorized. Open the link printed by `kitwarden` again.');
      }
      if (!res.ok) throw new Error(`Server error ${res.status}`);
      return (await res.json()) as Inspection;
    },

    subscribe(listener: HostEventListener): () => void {
      const source = new EventSource(
        `${HTTP.eventsPath}?${HTTP.tokenQuery}=${encodeURIComponent(token)}`,
      );
      source.addEventListener('ready', () => listener({ type: 'connection', status: 'connected' }));
      source.addEventListener('changed', () => listener({ type: 'changed' }));
      source.addEventListener('error', () =>
        listener({ type: 'connection', status: 'reconnecting' }),
      );
      return () => source.close();
    },
  };
}
