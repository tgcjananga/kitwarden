# Fixture: basic

A personal (`home/.claude`) and project (`project/.claude`) setup for Claude Code.
There is no `.git` folder (git cannot store one), so only `project/` itself is scanned.

Expected resolution:

| Skill | Scope | Expected |
| --- | --- | --- |
| deploy | Personal | active; overrides the project skill |
| deploy | Project | shadowed by Personal |
| deploy | claude.ai sync | active as `anthropic-skills:deploy`; short `/deploy` runs the personal skill |
| report-writer | claude.ai sync | active as `anthropic-skills:report-writer` |
| pdf-tools | Personal | active, `name-only` (from `home/.claude/settings.json`) |
| broken-yaml | Personal | active with error `yaml-invalid`; loads with no fields |
| legacy-hint | Personal | active; note `not-portable-fields` (`argument-hint`) |
| typo-field | Personal | active; warning `field-unknown` suggests `allowed-tools` |
| crlf-skill | Personal | active; CRLF line endings parse cleanly |
| old-skill | Personal `.trash/` | not listed |
| my-plugin | Personal | not a skill (`.claude-plugin/plugin.json`); reported as a note |
| Release Notes | Project | active; notes `name-not-portable`, `name-folder-mismatch` |
| manual-only | Project | active, not in Claude's listing (`disable-model-invocation`) |
| old-helper | Project | off (from `project/.claude/settings.local.json`) |
