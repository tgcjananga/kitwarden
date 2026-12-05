import type { ScopeKind } from '@kitwarden/core';

/**
 * The contract between the UI and whatever host runs it (local server,
 * VS Code extension host, desktop main process). The UI only ever talks to a
 * `HostClient`; each host provides a transport (HTTP/WebSocket, postMessage,
 * IPC) that implements it.
 */
export interface HostClient {
  getScopes(request: { agentId: string; projectDir?: string }): Promise<ScopeInfo[]>;
}

export interface ScopeInfo {
  kind: ScopeKind;
  label: string;
  /** Resolved absolute path, or `null` if it needs a project that was not given. */
  path: string | null;
  exists: boolean;
  writable: boolean;
}
