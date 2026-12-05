/**
 * React UI shared by every host (web, VS Code webview, desktop).
 * Rule: components talk only to `HostClient` from `@kitwarden/api`.
 */
export { App } from './App.tsx';
export type { HostClient, HostEvent, HostEventListener } from '@kitwarden/api';
