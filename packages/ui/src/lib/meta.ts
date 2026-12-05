import type { ScopeKind, SkillStatus } from '@kitwarden/core';
import {
  Building2,
  Cloud,
  FolderGit2,
  FolderTree,
  Package,
  User,
  type LucideIcon,
} from 'lucide-react';

export const STATUS_META: Record<
  SkillStatus,
  { label: string; badge: string; dot: string; explain: string }
> = {
  active: {
    label: 'Active',
    badge:
      'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/30',
    dot: 'bg-emerald-500',
    explain: 'Loads in Claude Code.',
  },
  shadowed: {
    label: 'Shadowed',
    badge:
      'bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-400/30',
    dot: 'bg-amber-500',
    explain: 'Hidden: a skill with the same name in a higher-precedence scope wins.',
  },
  off: {
    label: 'Off',
    badge:
      'bg-zinc-100 text-zinc-600 ring-zinc-500/20 dark:bg-zinc-500/10 dark:text-zinc-400 dark:ring-zinc-400/30',
    dot: 'bg-zinc-400',
    explain: 'Turned off in settings (skillOverrides).',
  },
  invalid: {
    label: 'Not loaded',
    badge:
      'bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-400/30',
    dot: 'bg-rose-500',
    explain: 'Claude Code refuses to load this skill.',
  },
};

export const SCOPE_META: Record<ScopeKind, { icon: LucideIcon; hint: string; order: number }> = {
  project: {
    icon: FolderGit2,
    hint: 'Shared with everyone who clones this repository.',
    order: 0,
  },
  personal: { icon: User, hint: 'Available in every project on this machine.', order: 1 },
  nested: { icon: FolderTree, hint: 'Loaded when Claude works in a sub-folder.', order: 2 },
  'add-dir': { icon: FolderTree, hint: 'From an extra directory passed to Claude.', order: 3 },
  synced: { icon: Cloud, hint: 'Synced from your claude.ai account. Read-only.', order: 4 },
  plugin: { icon: Package, hint: 'Provided by an installed plugin. Read-only.', order: 5 },
  managed: { icon: Building2, hint: 'Set by your organization. Read-only.', order: 6 },
};

export function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}
