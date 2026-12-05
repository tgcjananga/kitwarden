# Contributing

Thanks for your interest! The project is in early development, so expect things to move.

## Workflow

1. Open an issue first for anything bigger than a small fix.
2. Create a branch from `main`: `feat/<short-name>`, `fix/<short-name>`, `docs/<short-name>` or `chore/<short-name>`.
3. Use [Conventional Commits](https://www.conventionalcommits.org/) for messages (`feat:`, `fix:`, `docs:`, `chore:`, `test:`, `refactor:`).
4. Open a pull request into `main`. CI must pass.

## Ground rules

- Never commit real `~/.claude` contents, secrets or `.env` files. Test fixtures must be sanitized.
- `packages/core` must stay free of `node:` imports so it can run in every host.
- The UI talks only to the `HostClient` interface, never to a specific transport.

## License

By contributing, you agree that your contributions are licensed under the [Apache-2.0](LICENSE) license.
