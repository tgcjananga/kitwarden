# kitwarden

> See exactly which agent skills load in your project, and why. Add, move and review skills safely.

**Status:** early development, not usable yet.

## What it will do

- **Show what actually loads** in a project or globally: project, personal, plugin and synced skills, which one wins when names collide, and what each costs in context.
- **Add skills the easy way:** drag and drop a folder or zip, paste a GitHub URL, or create one from a template. Every install goes through one review step.
- **Check skills:** lint `SKILL.md` frontmatter and flag fields that other surfaces (claude.ai, the API, other agents) will reject.
- **Keep it safe:** risk summary before install, installs pinned to a commit, no silent updates, delete to Trash with Undo.

Claude Code comes first. Support for other agents that use the open [Agent Skills](https://agentskills.io) format (Codex, Cursor, Gemini CLI, Copilot, OpenCode) is planned.

## Usage

```sh
npx kitwarden                   # open the web UI for the current project
npx kitwarden list              # skills that load here: active, shadowed, off, invalid
npx kitwarden validate          # check every skill Claude Code would load (exit 1 on errors)
npx kitwarden validate <path>   # check one skill folder, or all skills in a folder (CI-friendly)
npx kitwarden scopes            # where skills are loaded from, in precedence order
```

Options: `--project <dir>` to inspect another project, `--json` for
machine-readable output, `--strict` to make `validate` also fail on warnings,
`--port <n>` and `--no-open` for the web UI.

The web UI runs only on `127.0.0.1`, needs a one-time token from the printed
link, and updates live when skill files change. It is read-only for now.

Not covered yet: plugin skills, bundled skills, nested `.claude/skills` in
subdirectories, `--add-dir` directories and legacy `.claude/commands/`.

## Development

Requires Node.js 22.18+ and pnpm (enable it with `corepack enable pnpm`).

```sh
pnpm install
pnpm check                      # lint, format, typecheck, test, build
pnpm build && node apps/cli/dist/cli.mjs   # build and open the web UI
```

Repository layout:

| Path                 | What it is                                                      |
| -------------------- | --------------------------------------------------------------- |
| `apps/cli`           | The published `kitwarden` package (CLI, later the local server) |
| `packages/core`      | Host-agnostic logic: parsing, resolution, lint rules            |
| `packages/core-node` | Node file system adapter                                        |
| `packages/adapters`  | Per-agent definitions (Claude Code first)                       |
| `packages/api`       | `HostClient` contract shared by every host                      |
| `packages/ui`        | React UI shared by every host                                   |
| `fixtures`           | Sanitized example config trees for tests                        |
| `docs`               | Architecture decision records                                   |

## License

[Apache-2.0](LICENSE)

---

Not affiliated with or endorsed by Anthropic, OpenAI, GitHub, Google or any other agent vendor. Product names are used only to describe compatibility.
