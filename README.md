# kitwarden

> See exactly which agent skills load in your project, and why. Add, move and review skills safely.

**Status:** early development, not usable yet.

## What it will do

- **Show what actually loads** in a project or globally: project, personal, plugin and synced skills, which one wins when names collide, and what each costs in context.
- **Add skills the easy way:** drag and drop a folder or zip, paste a GitHub URL, or create one from a template. Every install goes through one review step.
- **Check skills:** lint `SKILL.md` frontmatter and flag fields that other surfaces (claude.ai, the API, other agents) will reject.
- **Keep it safe:** risk summary before install, installs pinned to a commit, no silent updates, delete to Trash with Undo.

Claude Code comes first. Support for other agents that use the open [Agent Skills](https://agentskills.io) format (Codex, Cursor, Gemini CLI, Copilot, OpenCode) is planned.

## Planned usage

```sh
npx kitwarden            # open the UI for the current project
npx kitwarden list       # print skills that load here
npx kitwarden validate   # check SKILL.md files (CI-friendly)
```

## License

[Apache-2.0](LICENSE)

---

Not affiliated with or endorsed by Anthropic, OpenAI, GitHub, Google or any other agent vendor. Product names are used only to describe compatibility.
