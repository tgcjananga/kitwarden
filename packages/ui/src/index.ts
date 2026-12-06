/**
 * React UI shared by every host (web, VS Code webview, desktop).
 * Rule: components talk only to `HostClient` from `@kitwarden/api`.
 * Styles: import `@kitwarden/ui/theme.css` once in the host.
 */
export { App } from './App.tsx';
export { Logo, LogoMark } from './components/brand/Logo.tsx';
export { useTheme, type ThemePreference } from './hooks/useTheme.ts';
export type { HostClient, HostEvent, HostEventListener } from '@kitwarden/api';
