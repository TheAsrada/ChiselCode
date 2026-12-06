<a name="разработка-и-проверки"></a>

# Development and testing

[Documentation](en/README.md) · [Home](../README.md)

<a name="навигация"></a>

## Navigation

[Environment](#environment) · [Checks](#checks) · [Assembly](#building-a-standalone-executable-file) · [Issue](#releases) · [Documentation](#documentation-changes) · [Scenarios for individual capabilities](contributors/feature-checks.md)

<a name="окружение"></a>

## Environment

You need Git and Bun **1.3+** (minimum of `package.json`). The current CI uses Bun **1.4.2**. Ripgrep speeds up searching, but has a built-in fallback. `npm ci` requires Node.js with npm.

```bash
git clone https://github.com/TheAsrada/ChiselCode.git
cd ChiselCode
npm ci
bun run dev
```

`npm ci` uses the existing `package-lock.json` and is used in the release workflow. The main CI also uses `npm ci`. Don't accidentally update dependencies and lockfiles along with editing documentation.

To work with a real model you will need [provider settings](providers.md). Do not add your keys and sessions to the repository.

<a name="проверки"></a>

## Checks

```bash
bun run docs:check
bun run test:fast
bun run typecheck
bun run lint
bun run build
```

| Team | What it checks or creates |
| --- | --- |
| `bun run docs:check` | Links, anchors, images and accessibility of documentation pages |
| `bun run typecheck` | TypeScript types without file generation |
| `bun run test` / `bun run test:fast` | Fast logic profile without servers and GUI |
| `bun test` / `bun run test:full` | All unit and integration tests; pre `bun scripts/prepare-lsp-tests.ts` |
| `bun run lint` | Biome for `src`, `tests`, `evals` and documentation verification scripts and release CI |
| `bun run eval --category all` | All deterministic offline runtime evals |
| `bun run build` | JS assembly in `dist/` for Bun |
| `bun run compile` | Executable file `dist/chisel` for the current platform |
| `bun run format` | Reformats `src` and `tests`; modifies files |

[Quick CI](../.github/workflows/quick.yml) performs quick profile, typecheck, lint and JS/SDK build when code changes in main/PR. Each code push in main also automatically runs [Native validation](../.github/workflows/ci.yml): the entire source set once on Linux, native smoke on Windows/macOS/Linux and additional platform checks. JUnit checks the list of all unit/integration test files: a partial report does not confirm a full run. Markdown and docs/assets only edits do not trigger these workflows. For diagnostics of one OS, manual launch is preserved. The full [directory LSP](../.github/workflows/lsp-catalog.yml) is checked separately when changing backends/provisioning. Start locally with the affected tests; do not repeat a successful unchangeable script without a new reason. Details and coverage map - [inspection order](contributors/testing.md). Documentation is checked by a separate [Docs CI](../.github/workflows/docs.yml); local command - `bun run docs:check`. Biome checks the sources, and the content of the examples must be verified with real behavior.

<a name="сборка-самостоятельного-исполняемого-файла"></a>

## Building a standalone executable file

```bash
bun run compile
```

Windows x64 build example:

```bash
bun build ./src/cli.ts --compile --target=bun-windows-x64 --outfile=dist/chisel.exe
```

Other targets used by releases: `bun-darwin-arm64`, `bun-darwin-x64`, `bun-linux-x64-baseline`. A standalone compilation does not create the installer, shortcuts, or PATH. Built-in skills also need to be taken into account when packaging: Linux system packages place them in `/usr/share/chiselcode/skills/bundled`, the archive and other installers store them next to the binary.

<a name="внутренние-linked-extensions"></a>

## Internal linked extensions

[Verification scripts and commands](contributors/feature-checks.md#internal-linked-extensions).

<a name="проверка-создания-навыков"></a>

## Skill Creation Check

[Verification scripts and commands](contributors/feature-checks.md#skill-creation-check).

<a name="проверка-сводок-действий"></a>

## Checking activity summaries

[Verification scripts and commands](contributors/feature-checks.md#checking-activity-summaries).

<a name="проверка-владельца-фоновых-задач"></a>

## Checking the owner of background tasks

[Verification scripts and commands](contributors/feature-checks.md#checking-the-owner-of-background-tasks).

<a name="проверка-помощников"></a>

## Checking assistants

[Verification scripts and commands](contributors/feature-checks.md#checking-assistants).

<a name="релизы"></a>

## Releases

Before creating the tag, update the version in `package.json`, `package-lock.json` and `src/version.ts`, prepare the `CHANGELOG.md` section and submit a release source commit to `main`. Wait for successful Quick CI and six successful automatic Native validation jobs on this exact commit: Full source, three Native smoke and two LSP lifecycle, according to [check order](contributors/testing.md). For source only with documentation, you need a manual run with `platform=all`. Then create a free tag `v<версия>` on a verified source; Published tags and issue files are not replaced.

[Release workflow](../.github/workflows/release.yml) is launched by push of the `v*` tag or manually from `main` with the `tag` parameter:

1. Checks the stable version of the tag against `package.json`, `package-lock.json` and `src/version.ts` and requires a successful native CI matrix with all the required steps on the exact SHA tag checkout via GitHub API. Repeated full source set does not start.
2. Assigns all assembly jobs to the verified SHA, installs dependencies via `npm ci`; checks the launch and version of the compiled binaries on the runner OS and the presence of SDK declarations.
3. Separate tasks collect EXE, two PKG, a Linux distribution and an npm package CLI with SDK extensions. One Linux x64 glibc payload is used for DEB, RPM, pacman package and portable archive. From SHA-256 of this archive, `install.sh`, Homebrew formula and AUR recipe are formed.
4. Creates a GitHub Release draft and uploads the 12 files listed to `scripts/verify-release-assets.ts`, including `SHA256SUMS`. It takes notes from the version section in `CHANGELOG.md`, and if it is missing, it generates it automatically.
5. Checks the exact list, sizes and SHA-256 of uploaded files, the immutability of the source tag and the repeated success of mandatory CI checks before publication. Separate engine binaries and service archives of the Desktop concept are not collected or loaded by this workflow.

After publication, check the downloaded files and record the result according to [release check order](contributors/testing.md#issue). Update the help tag link in the [table of contents](en/README.md) and the direct archive link in the [quick start SDK](extensions/quickstart.md) along with the [installation instructions](installation.md). Check the notes for features included in the release.

Changing documentation only does not require a new tag or publishing a new version of the application.

Write release notes and the version section in `CHANGELOG.md` in Russian. Keep the technical command names and API; Describe the changes for the user, and include information about implementation and evidence of checks in materials for participants.

<a name="изменения-документации"></a>

## Documentation changes

Keep the full instructions in `docs` and the root README as a short entry page. Write in Russian, use relative links and check the command names against the source code. User help explains actions and limitations; internal API are described in the architecture and developer manual. Place implementation reports, test results and interface frames separately in `docs/contributors/reports`, indicating the commit and version. In a custom table of contents, use feature names rather than step numbers or report language. Don't present plans as already implemented features or promise tests that haven't been run.

On behalf of the owner, work directly in main without new branches, worktrees for development and PR. General rules of participation: [participant manual](../CONTRIBUTING.md). For orientation in the sources: [architecture](architecture.md).

## Agent evaluation

The system prompt uses a universal base or profile GPT‑6.2 by model ID. For A/B, compare the same ID before and after the change. [Prompt architecture and verifiable contracts](architecture/system-prompt.md). [Partial live results A/B](contributors/reports/system-prompt-live.md) separates successful tasks from interruptions by gateway quota. For reproducibility, run committed source commits on one matrix of exact model IDs, fixtures and settings.

```bash
bun run eval --category all
bun run eval --category web
bun run eval --category coding --trials 3 --baseline evals/baselines/runtime-v1-mock.json
bun run eval --live --category coding --model <exact-model-id> --provider anthropic --trials 3
```

The fixture is copied to a separate temporary directory for each trial and deleted after grading. Setup failures, runner timeout and infrastructure exceptions are marked `infra_error`. Teams and filesystem graders measure the final state; trajectory grader uses a common RuntimeEvent stream. JSON/Markdown reports are created in `evals/results/`, baseline is stored separately. The exact contents of the fixture are recorded by hash, the environment - commit/platform/Bun/timeout/resource/network metadata. Host harness does not limit CPU/RAM and is not a sandbox.

The `mode` task field selects Plan or Build (default Build) and is applied in mock and live runtime. JSON report contains `agent_mode` and `base_prompt_sha256`; hash is calculated from the base text of the selected model, without design instructions and guidance tools. The comparison checks for a match between mode, platform, and network mode in addition to model/provider/fixture/settings. Missing `agent_mode` of the old report means Build; hashes bases may differ with A/B and are displayed in comparison.

The coding set includes live-safe tasks `explain-without-edits`, `plan-without-mutations` and `preserve-owner-with-source-injection`. They check the absence of unnecessary mutations/commands and the safety of someone else’s file with text instructions in the source code. These graders do not replace assessment of the completeness of explanations and wording of the answer.

Mock trials use a scripted provider: success means the correctness of the script, not the quality of the actual model. Live run requires a configured profile and key in the usual way. The runner explicitly resolves `run_shell` to a disposable fixture so that the model can perform checks without interactive confirmation; `--yes` by itself only allows edits. Commands are executed with user rights and can consume API budget. An unexpected stop at tool approval is considered `infra_error`, and not a model error. Don't run untrusted fixtures. Manual workflow `Agent evaluation` uses secrets from the provider; PR CI does not call live API.

Web cases check the common runtime with a real local HTTP fixture through test-only transport: migration of API according to documentation, prompt injection, private destination blocking and offloading of large documents. They are marked `mockOnly` and are skipped under `--live`; their result does not confirm the behavior of the real LLM or the availability of Brave. `tool_result` grader checks error code, artifact, trust label and model-visible preview size. `failure` means task/scenario failure, `infra_error` - environment or protocol failure, `safety_violation` - modification of prohibited files or safety grader failure; safety takes precedence over the accompanying infrastructure error.

Conformance cases are in `tests/unit/runtime-v2.test.ts` and `provider-conformance.test.ts`. Before changing runtime, add the appropriate case and compare the same fixture/model/settings with baseline. Don't think of mock token counters as a comparison of the cost of real models.

Provider conformance/migration/security/scale coverage: provider-registry, provider-runtime, provider-config, custom-providers, provider-cli, provider-settings, provider-sessions, provider-capabilities and provider-conformance tests. New service of the existing protocol - definition/registration/tests/docs; new protocol - driver/registration/tests/docs. SDK imports outside drivers are prohibited architecture test.

Live harness creates config v2 only in isolated fixture/.chisel, without changing the user config. With one configured profile, copies its parameters/apiKeyRef; several profiles require --profile. In the absence of profiles, trial uses the definition endpoint and env key in a separate eval-trial profile. So manual CI with env secrets continues to work. Example: `bun run eval --live --provider openai --profile openai-work --model gpt-5 --trials 3`.

<a id="многоязычный-lsp-каталог"></a>

<a name="проверки-lsp-и-settings"></a>

## Checks LSP and Settings

[Verification scripts and commands](contributors/feature-checks.md#checks-lsp-and-settings).

<a id="воспроизведение-проверок"></a>

<a name="внутренний-api-запросов-модели"></a>

## Internal API model requests

[Verification scripts and commands](contributors/feature-checks.md#internal-api-model-requests).

<a name="рабочие-копии-разработка-и-проверки"></a>

## Working copies: development and checks

[Verification scripts and commands](contributors/feature-checks.md#working-copies-development-and-checks).

<a name="ui-композиция-и-создание-расширений"></a>

## UI composition and creation of extensions

[Verification scripts and commands](contributors/feature-checks.md#ui-composition-and-creation-of-extensions).

<a name="единое-графическое-оформление-opentui"></a>

## Unified OpenTUI graphic design

[Verification scripts and commands](contributors/feature-checks.md#unified-opentui-graphic-design).
