import type { AgentAdapter } from '@kitwarden/core';

/**
 * Claude Code skill scopes, in precedence order (first wins on a name clash):
 * managed > personal > project.
 *
 * TODO(core): verify managed paths for macOS and Windows; add nested,
 * add-dir and plugin scopes once the resolver supports discovery for them.
 */
export const claudeCode: AgentAdapter = {
  id: 'claude-code',
  displayName: 'Claude Code',
  scopes: [
    {
      kind: 'managed',
      label: 'Managed (enterprise)',
      root: '/etc/claude-code/.claude/skills',
      writable: false,
    },
    {
      kind: 'personal',
      label: 'Personal',
      root: '{home}/.claude/skills',
      writable: true,
    },
    {
      kind: 'project',
      label: 'Project',
      root: '{project}/.claude/skills',
      writable: true,
    },
  ],
};
