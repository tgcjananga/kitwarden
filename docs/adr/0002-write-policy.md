# ADR 0002: What kitwarden is allowed to write

- Status: accepted
- Date: 2026-12-05

## Context

kitwarden edits configuration that coding agents load on every run. A wrong
write can break an agent, hide skills, or install untrusted code. Several other
tools (CC Switch, Skillshare, `npx skills`) may write to the same folders.

## Decision

1. kitwarden writes **only** to:
   - skill folders inside scopes an adapter marks `writable`, and
   - documented settings keys (e.g. Claude Code `skillOverrides`) for enable/disable.
2. kitwarden **never** writes Claude Code's internal JSON (plugin caches,
   installed-plugin records) or its own metadata files into agent skill folders.
3. Plugin, cloud-synced and managed (enterprise) skills are **read-only**.
4. **Nothing remote is installed or updated without the Review & Install step.**
   No silent updates.
5. Deletes go to the OS Trash and can be undone.
6. kitwarden records its own installs (source, commit, time) in its own state
   directory, outside agent folders.

## Consequences

- Enabling/disabling a skill never moves or renames folders.
- Features that would need undocumented writes wait for a documented API or CLI
  (e.g. `claude plugin ...`).
