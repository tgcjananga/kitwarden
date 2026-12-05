#!/usr/bin/env node
import { homedir } from 'node:os';
import { NodeFsAdapter } from '@kitwarden/core-node';
import { run } from './run.ts';

const code = await run(process.argv.slice(2), {
  fs: new NodeFsAdapter(),
  home: homedir(),
  cwd: process.cwd(),
  out: (line) => console.log(line),
  err: (line) => console.error(line),
});

process.exitCode = code;
