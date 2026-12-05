import type { AgentAdapter } from '@kitwarden/core';
import { claudeCode } from './claude-code.ts';

export { claudeCode };

/** All known agent adapters. Add new agents here. */
export const adapters: readonly AgentAdapter[] = [claudeCode];

export function getAdapter(id: string): AgentAdapter | undefined {
  return adapters.find((a) => a.id === id);
}
