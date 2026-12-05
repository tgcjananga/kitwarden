# ADR 0001: Ship first as an `npx` local web app on a shared TypeScript core

- Status: accepted
- Date: 2026-12-05

## Context

kitwarden needs to read and write agent config on the user's machine
(`~/.claude/skills`, `<project>/.claude/skills`, later other agents) and show it
in a visual UI. Options considered: VS Code extension, Tauri desktop app,
Electron desktop app, a local web app launched from a CLI, and a TUI.

## Decision

- Write all logic in a **host-agnostic TypeScript core** (`packages/core`) that
  touches the file system only through an injected `FsAdapter`.
- The **first host is a CLI** (`npx kitwarden`), which will serve a React UI
  from a localhost server.
- The **VS Code / Open VSX extension** is the second host (v1).
- A **desktop app** comes later, only if users ask for one. Electron reuses the
  Node code unchanged; Tauri needs a Node sidecar or a Tauri `FsAdapter`.

## Consequences

- One language end to end; the same core and UI ship in every host.
- No code signing or auto-updater for the MVP: `npx kitwarden@latest` is the update path.
- Browser drag-and-drop gives file contents, not absolute paths. That is enough
  to copy-install a skill, but opening a project folder by dropping it needs the
  launch directory, a path field, or a desktop host.
- The localhost server is an attack surface: bind to 127.0.0.1, allowlist Host
  headers, check Origin, require a per-session token, and allowlist write paths.

## Revisit when

- Users repeatedly ask for a dock/tray app or drag-to-open folders, or
- the localhost security model proves too costly to maintain.
