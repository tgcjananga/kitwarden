# Security Policy

agent-manager reads and writes agent configuration on your machine and installs third-party skills, so security reports are taken seriously.

## Reporting a vulnerability

Please **do not open a public issue**. Report privately through GitHub's
**Security → Report a vulnerability** (private vulnerability reporting) on this repository.

Include:
- what you found and where (file, route, command)
- steps to reproduce
- the impact you expect

We aim to acknowledge reports within 7 days.

## In scope

- The local server (host/origin checks, session token, path handling)
- Install flows (archive extraction, path traversal, symlinks, remote sources)
- Anything that writes to agent config directories

## Supported versions

Until 1.0, only the latest release receives fixes.
