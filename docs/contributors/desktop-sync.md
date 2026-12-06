<a name="совместная-разработка-и-выпуск-cli-и-desktop"></a>

# Joint development and release of CLI and Desktop

The agent rules are located in [AGENTS.md](../../AGENTS.md). Desktop is still an experimental concept. ChiselCode changes and releases do not require a Desktop update or release. This procedure only applies if there is a separate explicit assignment to work on Desktop or to release both projects.

<a name="перед-изменением"></a>

## Before change

1. Check `main`, `git status` and the relevance of both checkouts. Save other people's edits and study the instructions from both repositories. For the missing repository, use the adjacent folder rather than development branch/worktree.
2. Read [Common Core Architecture,](../architecture/desktop.md), Desktop `engine.lock.json`, `docs/engine-updates.md`, `docs/protocol.md`, `docs/features.md` and `docs/releases.md`.
3. Compare the current CLI version/source and the assigned Desktop engine. Include untransferred general behavior changes into the current synchronization; do not replace them with the old Desktop check.
4. Determine what changes in runtime, desktop adapter, public SDK, GUI, general configuration and sessions. This is part of the assignment and not a separate agreement with the owner.

<a name="что-переносить"></a>

## What to carry

| Change in ChiselCode | Action for Desktop |
| --- | --- |
| Fix runtime, provider or regular tool when saving a contract | Check the adapter and the real scenario; include the fix in the next pinned engine without copying the implementation |
| New general capability, setting or command | Provide data/control via public API; check generic UI or add the required client script |
| DTO, wire event, enum, error code, approval or lifecycle | Agree on protocol/SDK and client, check old supported scripts; incompatibility version explicitly |
| Profiles, credentials, sessions, migration or blocking | Test both processes on the same ChiselCode Home/project, reading old data and certain writers compatibility |
| Layout, hotkeys or OpenTUI skin only | Check for absence of influence on general semantics; indicate why Desktop does not require changes |
| Documentation, workflow or packaging | Update affected instructions, links, manifests and checks; Don't attribute unreleased behavior to installers |

As part of an explicit Desktop mandate, align the composition of the capabilities being migrated with the task. If the graphical action is already supported by a dynamic catalog or generic tool card, confirm this by checking. Working only on CLI does not require transferring new features to the Desktop concept.

<a name="проверка-до-релиза"></a>

## Check before release

To change the general runtime, use the real source and compiled engine from the current ChiselCode:

```sh
bun run desktop:smoke
bun run desktop:engine
bun tests/fixtures/desktop-server.ts ./dist/chisel-engine
```

Also perform appropriate unit/integration checks and routine quality checks. The UI behavior requires real OpenTUI/Electron frames and error, acknowledgment, failure and abort scripts.

If the Desktop client changes, check it with engine and SDK of the same sources. Before changing the release version, you can build SDK with the `bun scripts/build-desktop-sdk.ts` command and temporarily use the generated engine/SDK/skills in the ignored Desktop `vendor`. Do not change the saved release lock and do not disable production handshake/hash checks for the sake of such a run. In the report, indicate the source commit and local uncommitted edits of the candidate: the same version line does not make the candidate a published engine.

After the local candidate run, disable test/dev selector and make sure that temporary files and lock changes are not committed. `sync:engine` requires a separate set of Desktop assets available; the regular CLI release no longer contains it. If the candidate's version is different from the committed version and the regular handshake rejects it, use a separate, explicitly designated test/dev script; do not pass off the old kernel as a new one. Release GUI acceptance is performed on the final artifacts of a separately prepared Desktop delivery.

Basic desktop commands:

```sh
npm run verify
npm run test:e2e
npm run package
node scripts/verify-installers.mjs
```

On Linux, GUI requires display/Xvfb. Windows/macOS are checked on the corresponding native runners. Checking a file or cross-compiled binary does not replace running the installed application.

<a name="до-просьбы-о-релизе"></a>

## Before asking for release

Bring core/adapter/SDK/client changes and relevant checks to a consistent state, commit task-related changes to both `main`, update documentation and `Unreleased`. Desktop entries must distinguish between the behavior of a pinned engine that is already available and the changes awaiting the next core release; in the absence of influence, justification in the final report is sufficient.

Don't publish the interim CLI release just for the sake of Desktop lock. `engine.lock.json` describes a separate verified set of Desktop assets; The presence of the file does not confirm the availability of these assets. In your response, directly indicate if the source changes are ready, but the delivery of the engine or the new desktop assembly has not yet been prepared.

<a name="совместный-релиз"></a>

## Joint release

This section only applies to direct orders to release both projects. The usual "make a release" request refers to ChiselCode CLI.

Versions CLI, Desktop, protocol, SDK and session schema solve different problems. [CLI Release](../../.github/workflows/release.yml) publishes only four installers and an npm package CLI with SDK extensions. Separate engine binaries, Desktop SDK, skills and manifest are not included in it; the previous `update:engine -- v<версия-CLI>` is not applicable to this release.

When separately commissioned to release Desktop, first define and implement its own engine/SDK/skills delivery from a selected verified core source. Do not automatically return service files to the regular CLI release. Once an available set appears, check its source, protocol, hashes, and client compatibility, then attach a real lock.

Desktop tag is created only after a successful native CI matrix on the exact release source: Windows x64, Linux x64, macOS arm64/x64, real GUI and installed payload. After publication, installers, blockmaps, updater metadata, manifest/checksums and built-in engine/source are checked. Candidate run confirms development, but does not replace release acceptance.

When the owner stops Desktop, save the current changes and report the actual status. The independent release of CLI does not depend on the readiness of the Desktop concept; its tags and installers are not changed for the sake of an unfinished second project.

<a name="отчёт-о-выполнении"></a>

## Execution report

Please indicate changes to CLI and Desktop or a specific reason for the lack of client edits; versions/source commits used in reviews; actual results and remaining limitations. When releasing, add links to both releases, a pair of CLI/Desktop versions, built-in engine, platforms/installers and signature status. The "synchronized" status requires these facts, not identical batch numbers.

These instructions specify how the agent will operate. They are not a GitHub bot and do not trigger a release themselves with every commit or update to the globally installed CLI.
