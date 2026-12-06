import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { HTTP } from '@kitwarden/api';
import type { Inspection, Platform } from '@kitwarden/core';
import { createApp } from './app.ts';
import { watchPaths, type WatchTarget } from './watch.ts';

export interface ServeOptions {
  port: number;
  open: boolean;
  platform: Platform;
  inspect: () => Promise<Inspection>;
  /** Directories to watch for changes (skill folders, settings folders). */
  watch: () => Promise<WatchTarget[]>;
  log: (line: string) => void;
}

/** Starts the local UI server. Resolves when the server is shut down (Ctrl+C). */
export async function startUiServer(options: ServeOptions): Promise<number> {
  const token = randomBytes(24).toString('base64url');
  let port = options.port;

  const listeners = new Set<() => void>();
  let stopWatching = watchPaths(await options.watch(), notify);
  function notify() {
    for (const l of listeners) l();
    // Re-scan watch roots: a .claude folder may have been created or removed.
    void options.watch().then((paths) => {
      stopWatching();
      stopWatching = watchPaths(paths, notify);
    });
  }

  const app = createApp({
    token,
    port: () => port,
    inspect: options.inspect,
    onChange: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    webDir: findWebDir(),
  });

  const server = await new Promise<ReturnType<typeof serve>>((resolve, reject) => {
    const s = serve({ fetch: app.fetch, hostname: '127.0.0.1', port }, (info: AddressInfo) => {
      port = info.port;
      resolve(s);
    });
    s.on('error', reject);
  });

  const url = `http://127.0.0.1:${port}/?${HTTP.tokenQuery}=${token}`;
  options.log(`kitwarden is running at ${url}`);
  options.log('Only this browser session can use it. Press Ctrl+C to stop.');
  if (options.open) openBrowser(url, options.platform);

  return new Promise((resolve) => {
    const stop = () => {
      stopWatching();
      server.close();
      resolve(0);
    };
    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
  });
}

/** The built web UI sits next to the bundled CLI (`dist/web`). */
function findWebDir(): string | null {
  const candidates = [
    new URL('./web/', import.meta.url), // dist/cli.mjs → dist/web
    new URL('../../dist/web/', import.meta.url), // src/server/serve.ts (dev) → dist/web
  ];
  for (const candidate of candidates) {
    const dir = fileURLToPath(candidate).replace(/[\\/]$/, '');
    if (existsSync(`${dir}/index.html`)) return dir;
  }
  return null;
}

function openBrowser(url: string, platform: Platform): void {
  const [command, args] =
    platform === 'darwin'
      ? ['open', [url]]
      : platform === 'win32'
        ? ['cmd', ['/c', 'start', '""', url.replace(/&/g, '^&')]]
        : ['xdg-open', [url]];
  try {
    const child = spawn(command, args, { stdio: 'ignore', detached: true });
    child.on('error', () => undefined);
    child.unref();
  } catch {
    // No browser available (e.g. SSH session): the URL is printed above.
  }
}
