import type { AgentAdapter } from '@kitwarden/core';

/**
 * Claude Code skill scopes, in precedence order (first wins on a name clash):
 * managed > personal > project. Synced claude.ai skills never win a clash;
 * they are renamed to `anthropic-skills:<name>` instead.
 *
 * Source: code.claude.com/docs/en/skills and /managed-settings (Dec 2026).
 *
 * Not covered yet: nested `.claude/skills` in subdirectories (loaded lazily),
 * `--add-dir` directories, plugin skills, legacy `.claude/commands/`.
 */
export const claudeCode: AgentAdapter = {
  id: 'claude-code',
  displayName: 'Claude Code',
  scopes: [
    {
      kind: 'managed',
      label: 'Managed (enterprise)',
      root: {
        linux: '/etc/claude-code/.claude/skills',
        darwin: '/Library/Application Support/ClaudeCode/.claude/skills',
        win32: 'C:/Program Files/ClaudeCode/.claude/skills',
      },
      writable: false,
    },
    {
      kind: 'personal',
      label: 'Personal',
      root: '{home}/.claude/skills',
      writable: true,
      // `synced/` holds claude.ai skills (separate scope); `.trash/` is skipped as a dot-folder.
      exclude: ['synced'],
    },
    {
      kind: 'project',
      label: 'Project',
      root: '{project}/.claude/skills',
      writable: true,
      walkUpToGitRoot: true,
    },
    {
      kind: 'synced',
      label: 'claude.ai sync',
      root: '{home}/.claude/skills/synced',
      writable: false,
      layout: 'bucketed',
    },
  ],
  // Lowest precedence first: user < project (shared) < project local.
  settingsFiles: [
    '{home}/.claude/settings.json',
    '{project}/.claude/settings.json',
    '{project}/.claude/settings.local.json',
  ],
};
