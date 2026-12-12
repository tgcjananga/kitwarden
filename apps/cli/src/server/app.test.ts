import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Inspection } from '@kitwarden/core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from './app.ts';

const PORT = 4321;
const TOKEN = 'secret-token-123';
const HOST = { host: `127.0.0.1:${PORT}` };
const AUTH = { ...HOST, 'x-kitwarden-token': TOKEN };

const inspection = {
  agent: { id: 'claude-code', displayName: 'Claude Code' },
  project: '/p',
  scopes: [],
  skills: [],
  notes: [],
} satisfies Inspection;

let webDir: string;
let app: ReturnType<typeof createApp>;

beforeAll(async () => {
  webDir = await mkdtemp(join(tmpdir(), 'kitwarden-web-'));
  await writeFile(join(webDir, 'index.html'), '<!doctype html><title>kitwarden</title>');
  await writeFile(join(webDir, 'app.js'), 'console.log(1)');
  app = createApp({
    token: TOKEN,
    port: () => PORT,
    inspect: async () => inspection,
    onChange: () => () => undefined,
    webDir,
  });
});

afterAll(async () => {
  await rm(webDir, { recursive: true, force: true });
});

const get = (path: string, headers: Record<string, string>) => app.request(path, { headers });

describe('local server security', () => {
  it('serves the API with a valid token', async () => {
    const res = await get('/api/inspect', AUTH);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(inspection);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('accepts the token as a query parameter', async () => {
    expect((await get(`/api/inspect?token=${TOKEN}`, HOST)).status).toBe(200);
  });

  it('rejects API calls without the right token', async () => {
    expect((await get('/api/inspect', HOST)).status).toBe(401);
    expect((await get('/api/inspect', { ...HOST, 'x-kitwarden-token': 'wrong' })).status).toBe(401);
  });

  it('rejects other Host headers (DNS rebinding)', async () => {
    const res = await get('/api/inspect', { ...AUTH, host: `evil.example:${PORT}` });
    expect(res.status).toBe(403);
    expect((await get('/', { host: `127.0.0.1:9999` })).status).toBe(403);
  });

  it('accepts localhost and ::1 hosts', async () => {
    expect((await get('/api/inspect', { ...AUTH, host: `localhost:${PORT}` })).status).toBe(200);
    expect((await get('/api/inspect', { ...AUTH, host: `[::1]:${PORT}` })).status).toBe(200);
  });

  it('rejects cross-site origins', async () => {
    const res = await get('/api/inspect', { ...AUTH, origin: 'https://evil.example' });
    expect(res.status).toBe(403);
    const ok = await get('/api/inspect', { ...AUTH, origin: `http://localhost:${PORT}` });
    expect(ok.status).toBe(200);
  });
});

describe('static files', () => {
  it('serves index.html with a strict CSP and no token', async () => {
    const res = await get('/', HOST);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-security-policy')).toContain("script-src 'self'");
    expect(await res.text()).toContain('kitwarden');
  });

  it('serves assets with the right content type', async () => {
    const res = await get('/app.js', HOST);
    expect(res.headers.get('content-type')).toContain('text/javascript');
  });

  it('falls back to index.html for page routes, but not for missing files', async () => {
    expect(await (await get('/some/page', HOST)).text()).toContain('kitwarden');
    expect((await get('/assets/missing.js', HOST)).status).toBe(404);
  });

  it('never serves files outside the web directory', async () => {
    const res = await get('/..%2f..%2fetc%2fpasswd', HOST);
    expect(await res.text()).not.toContain('root:');
  });

  it('returns 404 for unknown API routes', async () => {
    expect((await get('/api/nope', AUTH)).status).toBe(404);
  });
});
