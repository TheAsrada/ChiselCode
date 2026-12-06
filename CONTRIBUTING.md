<a name="участие-в-chiselcode"></a>

# Contributing to ChiselCode

You can help the project by fixing a bug, improving the interface, tests or documentation. A complete environment and build guide can be found in [docs/development.md](docs/development.md).

<a name="первый-pull-request"></a>

## First pull request

1. Create a fork and a branch from `main`.
2. Set up the [development environment](docs/development.md).
3. Make a complete change with a clear purpose. To change the behavior, add a suitable check.
4. Refresh the corresponding page in `docs`; if necessary - README and CHANGELOG.
5. Select checks for [changed behavior and risk](docs/contributors/testing.md) and describe the actual result in the PR. Quick CI checks the quick profile in PR and main. Each code push in main additionally runs the entire source set on Linux and native checks of the three operating systems; Before release, all six jobs on its exact commit are required. For a regular local check:

```bash
bun run typecheck
bun run test:fast
bun run lint
bun run build
```

Full set: `bun scripts/prepare-lsp-tests.ts`, then `bun run test:full`. For text-only edits, check Markdown links, commands, and display. Indicate what checks were actually performed and what restrictions remained.

<a name="что-важно-при-ревью"></a>

## What is important when reviewing

- Explain the problem, the change made, and the result for the user.
- Keep the default confirmation model and project path checks.
- Do not add API keys, `.env`, sessions, `node_modules` and generated binaries.
- Use the exact command names and identifiers from the implementation.
- Don't mix dependency updates with unrelated fixes.

<a name="ошибки-и-предложения"></a>

## Documentation languages

Write the canonical guides in English. The [English index](docs/en/README.md) links to the established guide paths under `docs/`. The [Russian index](docs/ru/README.md) links to translated guides that mirror those paths under `docs/ru/`. Update the corresponding translation when you change a guide. Add new guides to both indexes and reference the shared images in `docs/assets/`. Update both language sections in `README.md` when you change the repository homepage.

## Bugs and suggestions

Use the [GitHub Issues](https://github.com/TheAsrada/ChiselCode/issues/new/choose) form. For a reproducible bug, please attach the version, OS, steps and expected result. Remove secrets and private data before publishing.

Report suspected vulnerabilities according to [SECURITY.md](SECURITY.md), and not in a public issue.
