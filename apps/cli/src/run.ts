import { parseArgs } from 'node:util';
import { getAdapter } from '@kitwarden/adapters';
import { resolvePathTemplate, type FsAdapter } from '@kitwarden/core';
import pkg from '../package.json' with { type: 'json' };

export interface RunContext {
  fs: FsAdapter;
  home: string;
  cwd: string;
  out: (line: string) => void;
  err: (line: string) => void;
}

const HELP = `kitwarden ${pkg.version}
See which agent skills load in your project, and add them safely.

Usage:
  kitwarden scopes [--project <dir>] [--json]   Show where skills are loaded from
  kitwarden --version
  kitwarden --help

Coming soon: list, validate, and the web UI.`;

/** Runs the CLI and returns the process exit code. */
export async function run(argv: string[], ctx: RunContext): Promise<number> {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        help: { type: 'boolean', short: 'h' },
        version: { type: 'boolean', short: 'v' },
        json: { type: 'boolean' },
        project: { type: 'string', short: 'p' },
      },
    });
  } catch (error) {
    ctx.err((error as Error).message);
    return 2;
  }

  const { values, positionals } = parsed;
  const command = positionals[0];

  if (values.version) {
    ctx.out(pkg.version);
    return 0;
  }
  if (values.help || command === undefined || command === 'help') {
    ctx.out(HELP);
    return 0;
  }

  if (command === 'scopes') {
    const adapter = getAdapter('claude-code');
    if (!adapter) throw new Error('claude-code adapter missing');

    const project = values.project ?? ctx.cwd;
    const scopes = await Promise.all(
      adapter.scopes.map(async (scope) => {
        const path = resolvePathTemplate(scope.root, { home: ctx.home, project });
        return {
          kind: scope.kind,
          label: scope.label,
          path,
          exists: path !== null && (await ctx.fs.exists(path)),
          writable: scope.writable,
        };
      }),
    );

    if (values.json) {
      ctx.out(JSON.stringify({ agent: adapter.id, project, scopes }, null, 2));
    } else {
      ctx.out(`${adapter.displayName} skill scopes (highest precedence first):`);
      for (const s of scopes) {
        const status = s.exists ? 'found' : 'missing';
        const access = s.writable ? 'writable' : 'read-only';
        ctx.out(
          `  ${s.label.padEnd(22)} ${status.padEnd(8)} ${access.padEnd(10)} ${s.path ?? '-'}`,
        );
      }
    }
    return 0;
  }

  ctx.err(`Unknown command: ${command}\n\n${HELP}`);
  return 2;
}
