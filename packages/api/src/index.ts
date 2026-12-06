import type { Inspection } from '@kitwarden/core';

/**
 * The contract between the UI and whatever host runs it (local server,
 * VS Code extension host, desktop main process). The UI only ever talks to a
 * `HostClient`; each host provides a transport (HTTP + SSE, postMessage, IPC)
 * that implements it.
 */
export interface HostClient {
  /** Everything the agent would load for the current project. */
  inspect(): Promise<Inspection>;
  /**
   * Called whenever skills or settings change on disk.
   * Returns an unsubscribe function.
   */
  subscribe(listener: HostEventListener): () => void;
}

export type HostEvent =
  { type: 'changed' } | { type: 'connection'; status: 'connected' | 'reconnecting' };

export type HostEventListener = (event: HostEvent) => void;

/** HTTP transport details shared by the local server and the web client. */
export const HTTP = {
  tokenHeader: 'x-kitwarden-token',
  tokenQuery: 'token',
  inspectPath: '/api/inspect',
  eventsPath: '/api/events',
} as const;
