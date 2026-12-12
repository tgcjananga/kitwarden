import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Inspection } from '@kitwarden/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { startUiServer } from './serve.ts';
import type { WatchTarget } from './watch.ts';

const inspection = {
  agent: { id: 'claude-code', displayName: 'Claude Code' },
  project: '/p',
  scopes: [],
  skills: [],
  notes: [],
} satisfies Inspection;

let controller: AbortController;
let tempDir: string | undefined;

afterEach(async () => {
  controller.abort();
  if (tempDir) await rm(tempDir, { recursive: true, force: true });
  tempDir = undefined;
});

/** Starts the server and opens the live-update stream, like the web UI does. */
async function start(watch: WatchTarget[] = []) {
  controller = new AbortController();
  const logs: string[] = [];
  const done = startUiServer({
    port: 0,
    open: false,
    platform: 'linux',
    inspect: async () => inspection,
    watch: async () => watch,
    log: (line) => logs.push(line),
    signal: controller.signal,
  });
  const link = await vi.waitFor(() => {
    const match = logs.join('\n').match(/http:\/\/\S+/);
    if (!match) throw new Error('server not listening yet');
    return new URL(match[0]);
  });
  const events = await fetch(`${link.origin}/api/events?${link.searchParams}`);
  const reader = events.body!.getReader();
  await readUntil(reader, 'event: ready');
  return { done, origin: link.origin, reader };
}

/** Reads the stream until `text` arrives; rejects when the stream ends first. */
async function readUntil(reader: ReadableStreamDefaultReader<Uint8Array>, text: string) {
  const decoder = new TextDecoder();
  let received = '';
  while (!received.includes(text)) {
    const { done, value } = await reader.read();
    if (done) throw new Error(`stream ended before "${text}"`);
    received += decoder.decode(value, { stream: true });
  }
}

/** Resolves when the stream is closed by the server (end or reset). */
async function closed(reader: ReadableStreamDefaultReader<Uint8Array>): Promise<true> {
  try {
    while (!(await reader.read()).done);
  } catch {
    // A reset connection also counts as closed.
  }
  return true;
}

const within = <T>(ms: number, promise: Promise<T>) =>
  Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`timed out after ${ms} ms`)), ms),
    ),
  ]);

describe('startUiServer', () => {
  it('closes open live-update streams when stopped', async () => {
    const { done, origin, reader } = await start();

    controller.abort();

    expect(await within(2000, done)).toBe(0);
    expect(await within(2000, closed(reader))).toBe(true);
    await expect(fetch(origin)).rejects.toThrow();
  });

  it('sends a change event when a watched file changes', async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'kitwarden-watch-'));
    const { reader } = await start([{ path: tempDir, recursive: true }]);

    await writeFile(join(tempDir, 'SKILL.md'), '---\ndescription: new\n---\n');

    await within(5000, readUntil(reader, 'event: changed'));
  });
});
