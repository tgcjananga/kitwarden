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
import type { Tone } from '../components/ui/tone.ts';

export const STATUS_META: Record<SkillStatus, { label: string; tone: Tone; explain: string }> = {
  active: { label: 'Active', tone: 'success', explain: 'Loads in Claude Code.' },
  shadowed: {
    label: 'Shadowed',
    tone: 'warning',
    explain: 'Hidden: a skill with the same name in a higher-precedence scope wins.',
  },
  off: { label: 'Off', tone: 'neutral', explain: 'Turned off in settings (skillOverrides).' },
  invalid: {
    label: 'Not loaded',
    tone: 'danger',
    explain: 'Claude Code refuses to load this skill.',
  },
};

interface ScopeMeta {
  icon: LucideIcon;
  hint: string;
  order: number;
  /** Text colour class for the scope's tri-tone colour. */
  text: string;
  /** Background colour class for the scope's tri-tone colour. */
  bg: string;
}

export const SCOPE_META: Record<ScopeKind, ScopeMeta> = {
  project: {
    icon: FolderGit2,
    hint: 'Skills here are shared with everyone who clones this repository.',
    order: 0,
    text: 'text-scope-project',
    bg: 'bg-scope-project',
  },
  personal: {
    icon: User,
    hint: 'Skills here work in every project on this machine.',
    order: 1,
    text: 'text-scope-personal',
    bg: 'bg-scope-personal',
  },
  synced: {
    icon: Cloud,
    hint: 'Synced from your claude.ai account. Read-only.',
    order: 2,
    text: 'text-scope-synced',
    bg: 'bg-scope-synced',
  },
  nested: {
    icon: FolderTree,
    hint: 'Loaded when Claude works in a sub-folder.',
    order: 3,
    text: 'text-scope-other',
    bg: 'bg-scope-other',
  },
  'add-dir': {
    icon: FolderTree,
    hint: 'From an extra directory passed to Claude.',
    order: 4,
    text: 'text-scope-other',
    bg: 'bg-scope-other',
  },
  plugin: {
    icon: Package,
    hint: 'Provided by an installed plugin. Read-only.',
    order: 5,
    text: 'text-scope-other',
    bg: 'bg-scope-other',
  },
  managed: {
    icon: Building2,
    hint: 'Set by your organization. Read-only.',
    order: 6,
    text: 'text-scope-other',
    bg: 'bg-scope-other',
  },
};
