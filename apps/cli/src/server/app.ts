import { timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { HTTP } from '@kitwarden/api';
import type { Inspection } from '@kitwarden/core';
import { Hono, type MiddlewareHandler } from 'hono';
import { streamSSE } from 'hono/streaming';

export interface AppOptions {
  /** Secret that every API request must carry. */
  token: string;
  /** Returns the port once the server is listening (used for Host/Origin checks). */
  port: () => number;
  inspect: () => Promise<Inspection>;
  /** Registers a listener for file changes; returns an unsubscribe function. */
  onChange: (listener: () => void) => () => void;
  /** Directory with the built web UI, or `null` when it is missing. */
  webDir: string | null;
}

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
};

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "connect-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join('; ');

export function createApp(options: AppOptions): Hono {
  const app = new Hono();

  app.use('*', guardHostAndOrigin(options.port));
  app.use('*', async (c, next) => {
    await next();
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('Referrer-Policy', 'no-referrer');
  });
  app.use('/api/*', requireToken(options.token));
  app.use('/api/*', async (c, next) => {
    await next();
    c.header('Cache-Control', 'no-store');
  });

  app.get(HTTP.inspectPath, async (c) => c.json(await options.inspect()));

  app.get(HTTP.eventsPath, (c) =>
    streamSSE(c, async (stream) => {
      let changed = false;
      const unsubscribe = options.onChange(() => {
        changed = true;
      });
      stream.onAbort(unsubscribe);
      await stream.writeSSE({ event: 'ready', data: '' });
      // Poll the flag so writes happen inside this stream's async context.
      while (!stream.aborted) {
        for (let i = 0; i < 50 && !stream.aborted; i++) {
          await stream.sleep(200);
          if (changed) {
            changed = false;
            await stream.writeSSE({ event: 'changed', data: '' });
          }
        }
        if (!stream.aborted) await stream.writeSSE({ event: 'ping', data: '' });
      }
      unsubscribe();
    }),
  );

  app.all('/api/*', (c) => c.json({ error: 'Not found' }, 404));

  app.get('*', async (c) => {
    if (options.webDir === null) {
      return c.text('The kitwarden web UI is not built. Run `pnpm build` first.', 500);
    }
    // Page routes fall back to the app; a missing file (has an extension) is a 404.
    const file =
      (await readStatic(options.webDir, c.req.path)) ??
      (extname(c.req.path) === '' ? await readStatic(options.webDir, '/index.html') : null);
    if (!file) return c.text('Not found', 404);

    c.header('Content-Type', file.type);
    if (file.type.startsWith('text/html')) {
      c.header('Content-Security-Policy', CSP);
      c.header('Cache-Control', 'no-store');
    }
    return c.body(new Uint8Array(file.body));
  });

  return app;
}

/**
 * Blocks DNS-rebinding and cross-site requests: the Host header must be this
 * server on a loopback name, and any Origin header must match it.
 */
export function guardHostAndOrigin(port: () => number): MiddlewareHandler {
  return async (c, next) => {
    const p = port();
    const hosts = new Set([`127.0.0.1:${p}`, `localhost:${p}`, `[::1]:${p}`]);
    const host = c.req.header('host') ?? '';
    if (!hosts.has(host.toLowerCase())) {
      return c.text('Forbidden host', 403);
    }
    const origin = c.req.header('origin');
    if (origin !== undefined && !hosts.has(origin.toLowerCase().replace(/^http:\/\//, ''))) {
      return c.text('Forbidden origin', 403);
    }
    await next();
  };
}

/** Requires the session token in a header, or as a query parameter (EventSource). */
export function requireToken(token: string): MiddlewareHandler {
  const expected = Buffer.from(token);
  return async (c, next) => {
    const given = c.req.header(HTTP.tokenHeader) ?? c.req.query(HTTP.tokenQuery) ?? '';
    const actual = Buffer.from(given);
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
      return c.json({ error: 'Missing or invalid session token' }, 401);
    }
    await next();
  };
}

async function readStatic(
  root: string,
  urlPath: string,
): Promise<{ body: Buffer; type: string } | null> {
  let decoded: string;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  const relative = normalize(decoded).replace(/^([/\\])+/, '');
  const full = join(root, relative === '' ? 'index.html' : relative);
  // Never serve anything outside the web directory.
  if (full !== root && !full.startsWith(root.endsWith(sep) ? root : root + sep)) return null;

  const type = CONTENT_TYPES[extname(full).toLowerCase()];
  if (type === undefined) return null;
  try {
    return { body: await readFile(full), type };
  } catch {
    return null;
  }
}
