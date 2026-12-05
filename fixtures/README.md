# Fixtures

Sanitized example directory trees used by tests: what `~/.claude` and project
folders look like in real life, including edge cases.

Planned fixtures (Phase 0):

- personal skills, including a `synced/<bucket>/` folder and `.trash/`
- a project with nested `.claude/skills` (monorepo)
- the same skill name in personal and project scope (precedence)
- a skills-dir plugin (folder with `.claude-plugin/plugin.json`)
- a legacy `.claude/commands/` file
- malformed YAML, CRLF line endings, uppercase names
- a skill with Claude Code–only frontmatter (e.g. `argument-hint`)

Each fixture gets a short README stating the expected resolution.

**Never commit real personal data.** Strip names, paths, tokens and private
skill content before adding anything here.
