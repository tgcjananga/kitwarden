#!/usr/bin/env node
import { homedir } from 'node:os';
import type { Platform } from '@kitwarden/core';
import { NodeFsAdapter } from '@kitwarden/core-node';
import { run } from './run.ts';

const platform: Platform =
  process.platform === 'darwin' || process.platform === 'win32' ? process.platform : 'linux';

const code = await run(process.argv.slice(2), {
  fs: new NodeFsAdapter(),
  home: homedir(),
  cwd: process.cwd(),
  platform,
  out: (line) => console.log(line),
  err: (line) => console.error(line),
});

process.exitCode = code;
