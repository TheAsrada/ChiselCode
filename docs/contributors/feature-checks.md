<a name="проверки-отдельных-возможностей"></a>

# Individual feature checks

[Materials for participants](README.md) · [Development](../development.md) · [Selection of test suite](testing.md)

Select the scenario based on the changed behavior. The commands below complement the quick profile; There is no need to run all fixtures every time you edit. For installed/compiled scenarios, first prepare the appropriate delivery. The results of specific sources are stored in reports.

<a name="внутренние-linked-extensions"></a>

## Internal linked extensions

The contract services/context/guards/tools/commands and a working example are in the [architecture](../architecture.md#extension-boundaries). `ctx.tools.register(defineTool(...))` and `ctx.commands.register({ name, description, usage, parse, execute })` only work during activation. For tools core assigns `ext:<extensionId>:<localName>` and source. Slash head has a separate identity `{ type: "extension", extensionId, name }`, without wire namespace. Built-in/skill/extension name conflicts are explicitly rejected. Contributions are executed by a common executor with Plan/permissions/EditingService/artifacts. Registrations automatically belong to the workspace; There is no need to manually add them to `ctx.add`. `ctx.add` applies to resources/service cleanup. Prompt/command tool binding is temporary, the borrowed workspace is undergoing operations.

Production composition includes `defaultExtensions([], { configPath })` with manifest, LSP, side issues, working copies and helpers; custom linked definitions link explicitly via `defaultExtensions([example])`. For isolated tests, you can use an exact list or an empty `ExtensionHost([])`. Command example in architecture shows registration, parse without shell evaluation and `invocation.tools.execute` with canonical name. This port saves policy/checkpoints, does not require model API key and does not give callback access to Session/catalog/approval resolver/UI. Command output does not become model message; ToolExecutionResult with error/pending/artifact should be returned without losing these fields. For custom JS packages use [, public SDK and loader](../extensions/README.md). Trusted code works with process rights, callbacks are required to respect signal and not perform mutations in prepare. builtin.lsp stores six tools; the menu calls restart via `ui_tool`, without user status/restart commands.

Acceptance tests use real host/catalog/executor/policy/coordinator/storage and deterministic providers. The Packaging harness raises the local test model endpoint, sends the usual Plan prompt and checks the cycle model → manifest → model → checkpoint; production test flags/autoload fixtures missing:

```bash
bun tests/fixtures/manifest-cli.ts bun ./dist/cli.js
bun tests/fixtures/manifest-cli.ts bun ./dist/install-smoke/node_modules/chiselcode/dist/cli.js
bun tests/fixtures/manifest-cli.ts ./dist/chisel
```

The last two commands are run after `npm pack`/installation and `bun run compile`. Windows compiled binary - `dist/chisel.exe`. Native smoke performs manifest smoke for the installed package on Windows/macOS/Linux; compiled CLI goes through separate download/LSP/child/worktree/background smoke; `--version`/`doctor` remain separate startup checks. Harness does not access live LLM and does not change user credentials/config.

Command acceptance fixture explicitly passes the linked extension to the real TUI application, uses the OpenTUI test renderer and real files/executor/store. Welcome/autocomplete, exactly-once dispatch without a model key, approvals/Plan/guards, commands/prompts queue, adjacent tabs, Ctrl+C, artifact and checkpoint are checked. One specially queued ordinary prompt uses a local deterministic model endpoint; commands don't call chat. Fixture runs from source and can be built using the same Bun pipeline:

```bash
bun tests/fixtures/tui-command-contributions.ts
bun build tests/fixtures/tui-command-contributions.ts --outdir ./dist/command-smoke --target bun --external '@opentui/core-*'
bun ./dist/command-smoke/tui-command-contributions.js
bun build tests/fixtures/tui-command-contributions.ts --compile --outfile ./dist/command-smoke/linked-tui
./dist/command-smoke/linked-tui
```

This is a test-only linked build, not a loader installed by CLI. Do not include `dist/command-smoke` in the published package. After `bun run build`, the `bun tests/fixtures/command-packaging.ts` command assembles the fixture into a separate staging package, executes `npm pack`/install and the same TUI script from the installed bundle, then from the compiled binary. Run this extended harness separately when changing TUI bundling or SDK; regular CI and every release do not repeat it. It does not change the production package or lockfile. On Windows compiled fixture has the suffix `.exe`. Command feedback remains UI projection; restart does not re-run the callback.

<a name="проверка-создания-навыков"></a>

## Skill Creation Check

`bun test tests/unit/skills.test.ts tests/unit/tools.test.ts tests/unit/opentui-skills.test.tsx tests/integration/skill-creator-runtime.test.ts` checks directory, independent manual/automatic call settings, secure recording and production OpenTUI. Fixture `tests/fixtures/tui-skill-creator.ts` passes automatic `load_skill`, Russian skill creation, `/skill-creator` with separate arguments and English skill creation with real files and checkpoints. Provider in fixture is scriptable: this is a test of instruction passing and Unicode notation, not an evaluation of the actual model's choice of language. `CHISEL_CAPTURE_DIR` saves real footage.

When checking the npm distribution, make sure that `npm pack` includes `skills/bundled/*/SKILL.md`: JS bundle looks for skills relative to the package, sources - relative to `src/skills`, compiled CLI - next to executable. For the compiled UI-fixture, keep the name `chisel-creator-smoke` (on Windows with `.exe`) and copy `skills/bundled` to `skills/bundled` next to it, as in the installer. Do not add test-only fixture to the production archive.

The historical results of the first run are stored in the [skill creation report](reports/skill-creator.md).

<a name="проверка-сводок-действий"></a>

## Checking activity summaries

Action summaries are checked through `bun test tests/unit/tool-actions.test.ts` and `bun test tests/integration/tool-actions-tui.test.ts`. The first file is included in the quick profile, the second is included in the full source set with a real OpenTUI/executor. For frames, set `CHISEL_CAPTURE_DIR=dist/tool-actions-captures`; [scripts and footage](reports/tool-actions.md). Expensive UI-fixture is not added to the quick profile. The affected unit/UI files are also included in platform Native validation checks on Windows/macOS; Linux executes them in a common source set.

Individual jobs `LSP lifecycle` prepare pinned external dependencies on Windows/macOS, as well as a full source job on Linux. The complete LSP config/service/transport/runtime/UI files are checked there regardless of later installed/compiled smoke.

<a name="проверка-владельца-фоновых-задач"></a>

## Checking the owner of background tasks

```bash
bun test tests/unit/background-owner.test.ts
bun test tests/integration/background-runtime.test.ts
CHISEL_CAPTURE_DIR=dist/background-owner-captures bun tests/fixtures/tui-background-owner.ts
```

A quick test checks canonical root, generation controls, concurrent connection conflict, and cancellation when reading records. The integration file additionally starts the real process, checks for saving its output and resource fence when connecting via a link, then continues the restored OpenTUI session with two requests to the local model endpoint. The history command is executed exactly once. On Windows, fixture uses junction and path in a different case. TXT/JSON the last response frame is stored in `CHISEL_CAPTURE_DIR`.

This unit file is included in the quick profile and platform Native validation checks on Windows/macOS; The integration script is included in the full source set. Checks of installed and compiled CLI with a real shell command are available through `bun tests/fixtures/background-cli.ts bun dist/cli.js` and `bun tests/fixtures/background-cli.ts ./dist/chisel` after the appropriate assembly. The Linux run does not confirm Windows behavior: for it, run the affected test files on Windows in the [order of checks](testing.md#selecting-primary-os-and-coverage-boundary).

Shell diagnostics are checked separately with the `bun test tests/unit/shell-runtime.test.ts` command. The file launches a real fallback executor with a failed check and checks the full traceback and exit code; pure checks CMD reproduce `;`, Unix pipeline and unreadable error text without replacing the shell. Windows-only scripts CMD/Python and UTF-8 are executed only on Windows and are already included in its Native validation.

<a name="проверка-помощников"></a>

## Checking assistants

[Internal helper contract](../architecture/subagents.md) describes owner-bound ports, child runtimes, restrictions, and independent expense entries. This is the internal linked-code API, not the external SDK.

HTTP controlled endpoints use real OpenAI/Anthropic drivers; Git, tools, permissions and repositories remain production. The main request is held back by a barrier while helpers perform reads and changes to independent copies. Native TUI checks addressed permissions, tree, stop and view after opening a saved conversation:

```bash
bun test tests/unit/subagent-budget.test.ts tests/unit/subagent-storage-policy.test.ts
bun test tests/unit/subagent-lifecycle.test.ts tests/unit/opentui-subagents.test.tsx
bun test tests/unit/runtime-v2.test.ts tests/integration/conversation-diagnostics.test.ts
CHISEL_CAPTURE_DIR=/absolute/captures bun tests/fixtures/tui-subagents.ts
bun tests/fixtures/subagents-runtime.ts
bun tests/fixtures/subagents-cli.ts bun dist/cli.js
bun tests/fixtures/subagents-cli.ts ./dist/chisel
bun tests/fixtures/command-packaging.ts
```

The last command includes the installed test bundle and compiled native TUI. The regular npm package and compiled CLI are checked separately through their production entrypoint; test pages and flags are not included in the release. TXT/JSON frames of the real renderer are saved in `CHISEL_CAPTURE_DIR`. Results and images are in [testing materials](reports/subagents.md).

<a name="проверки-lsp-и-settings"></a>

## Checks LSP and Settings

`bun scripts/prepare-lsp-tests.ts` explicitly installs the test-only server 6.0.1/TypeScript 6.0.3 into an external temporary runtime. Node 24.19.0 is used by CI; local Node must match >=22.22.2. If there is no installation, real tests complete with setup error, not skip. `CHISEL_TEST_LSP_ROOT` and `CHISEL_TEST_LSP_NODE` change only the test harness; production does not import these helpers and does not issue fixture trust.

`lsp-runtime.test.ts` checks both bundled Auto without paths/trust/Node setup, and custom backend via ordinary composition/executor/permissions/EditingService/store: TS error → read observation → valid edit → observed update, navigation, shared generation, Plan/deny/restart/revocation. Protocol peer is used separately for byte framing, old/versionless pushes, provisional empty, Full/Incremental, cancellation/EOF/crash/caps/cache and process-tree cleanup. Its metadata fixture and installation are not included in release.

`lsp-tui.test.ts` enters through F9, sidebar and Settings into one menu: lazy Auto, two restarts with approval and checkpoints on the main one, general Off/cleanup, individual override without saving manual draft, native input/resize/search, custom check/save/trust/start, diagnostics/edit/revoke, real server error and revisions conflict. Model chat/key is not needed. Native captures can be obtained by test-only variable, without production autoload/flags:

```bash
CHISEL_TEST_LSP_CAPTURES=/absolute/capture-directory bun tests/fixtures/tui-lsp-settings.ts
bun tests/fixtures/lsp-cli.ts bun ./dist/cli.js
bun tests/fixtures/command-packaging.ts
```

CLI smoke uses local scripted provider endpoint, real Auto LSP schemas/wire history/tool/result/context/checkpoint without LSP section in config. The extended packaging harness checks the linked commands and the general LSP script in the installed staging package and compiled binary; for one path LSP, only `tests/fixtures/tui-lsp-settings.ts` can be assembled. `CHISEL_LSP_MENU_SMOKE=1` performs a short delivery route with bundled TS, without external test dependencies and manual form repetition. Native smoke runs `lsp-cli.ts` for compiled CLI on three OS; installed package is checked by shorter runtime/SDK smoke. `--version`/doctor is not enough to prove contribution.

The standard payload contains official TLS 6.0.1, TS 6.0.3 and their licenses/notices; The reproducible update is described in `src/lsp/backend/README.md`. This is the only bundled backend asset (~3.6 MB gzip). Multilingual preparation uses pinned `fflate`/`tar-stream` for bounded archives; dev TypeScript does not replace runtime backend. Check assets with `npm pack`, work from arbitrary cwd and Bun `BUN_BE_BUN` in compiled executable. Auto does not import test installation.

`lsp-auto-check-changes` in `eval --category all`/`coding` uses a fixed real Auto backend and scripted model: definition → references → symbols → diagnostics → EditingService edit → diagnostics → tests. Model network and LSP setup are not needed. Fixture receives isolated config via the same default extension host/provider binding; providers/context and cleanup remain real.

Settings visual review: real OpenTUI frames at 120×40, 100×30, 80×24, 60×20, 40×12, 24×8; native cursor is saved when resizing a long path. Reference patterns - categories/filter and focus zones from [OpenTUI example browser](https://github.com/anomalyco/opentui/blob/main/packages/examples/src/index.ts), installed-compatible [layout](https://opentui.com/docs/core-concepts/layout/) and [interaction](https://opentui.com/docs/core-concepts/interaction/). Routes/search/drafts do not depend on labels or secret values. OpenCode URLs from the design brief may not be available; their configuration model is not transferred. OpenTUI/React versions are not updated.

`lsp-config.test.ts` checks strict overrides, ceilings, legacy Off/On, narrow patches, trust, competitive stores and save/apply differences. `lsp-service.test.ts` separately shuts down the server during actual unpacking of the built-in TS (preserving shared sibling), initialize and request. Windows uses the directory junction for true canonical alias/outside-root assertions without the file symlink privilege. `lsp-multilingual.test.ts` starts TS/Python/Lua, stops Python only, checks TS navigation, design exception, lazy inclusion and fallback to inheritance. General Plan/deny/Dont Ask, stale owner, queue cancellation and checkpoints remain in runtime/UI tool tests. [Personnel and actual results](reports/lsp-menu.md).

<a name="многоязычный-lsp-каталог"></a>

### Multilingual LSP catalog

`src/lsp/catalog.ts` associates language IDs/extensions/project markers with the reviewed installation recipe. Adding a standard server requires fixed URL/integrity in `release-assets.json` or npm/gem lock, license review and real-server test. Runtime does not request the latest version. The locks update is performed by the maintainer, the application does not perform package discovery/import from the project.

`bun scripts/prepare-lsp-tests.ts` prepares pinned external TS and Auto Pyright/Lua in advance. `bun test tests/integration/lsp-multilingual.test.ts` runs real core executor, saving session/source, real Pyright/Lua, navigation, EditingService and revocation; fake stdio peer checks generic language/trust/cancellation locally. `bun tests/fixtures/multi-lsp-probe.ts python go rust cpp csharp java kotlin php lua dart html css json yaml bash docker ruby` checks real backend; Ruby needs SDK/build prerequisites, Swift is tested on macOS/Xcode. Failure is not hidden skip; unavailable provenance is not replaced by error-free.

`tests/fixtures/lsp-cli.ts` calls ordinary npm/compiled CLI with local deterministic model endpoint and real TS/Pyright via production default composition. Test fixture is not imported by release entry point and does not require production test flags. Packaging/TUI smoke remains `bun tests/fixtures/command-packaging.ts`.

A separate manual workflow `LSP catalog` executes `bun tests/fixtures/multi-lsp-probe.ts python go rust cpp csharp java kotlin php ruby lua dart html css json yaml bash docker` by default on Linux/macOS/Windows; the `sourcekit` option additionally checks for the real SourceKit-LSP from Xcode on macOS. Ruby 3.4.11 SDK is installed only in test setup. Probe requires real initialize and symbols; checks the diagnostics for the given errors and definitions in the backends that support them, then closes the service. Kotlin diagnostics without evidence remain unavailable, and not fictitious success. To test a specific backend locally, pass its fixture name. Standard preparation does not read the latest metadata: all used package bytes are assigned locks/integrity.

During the initial boot crates/VFS rust-analyzer may reject the read request when replacing the snapshot. Native harness allows no more than two repetitions of such reading with a pause of 250 ms. It saves checks of real diagnostics/symbols/definitions; repeated errors result in job failure. Cancellation, unsupported capabilities, malformed reports and other errors do not receive this retry. Runtime tool failure remains a true terminal result; harness does not change production execution, does not restart the server, and does not repeat mutations.

<a name="внутренний-api-запросов-модели"></a>

## Internal API model requests

An example of a software-connected command; registration is only allowed during activation:

```ts
ctx.commands.register({
  name: "explain",
  description: "Отдельный текстовый вопрос",
  usage: "/explain <вопрос>",
  executionPolicy: "side_query",
  parse(args) {
    const question = args.trim();
    if (!question) throw new Error("Нужен вопрос");
    return question;
  },
  execute(invocation, question) {
    return invocation.model.request({
      text: question,
      context: "conversation",
      limits: { outputTokens: 512 },
    });
  },
});
```

Core produces an unchangeable identity/signal and model port without tools, keys, SDK, Session and renderer. The observer receives only cleared typed text, status, and completion events with the owner given by core; Output cannot be redirected. A model request does not grant rights to the tools. A command without `executionPolicy` continues to go through the conversation queue and can use the model lazy port along with tools; local callbacks do not require a model. This is the low level API software definitions. External packages use [, public SDK and bootloader](../extensions/README.md); statuses and panels are described in [UI contributions](../interface-contributions.md) manual.

<a name="воспроизведение-проверок"></a>

### Reproducing checks

```sh
bun test tests/unit/model-requests.test.ts tests/unit/side-query-storage.test.ts
bun test tests/unit/opentui-side-query.test.tsx tests/integration/side-query-tui.test.ts tests/integration/side-query-cli.test.ts
bun tests/fixtures/side-query-cli.ts bun ./dist/cli.js
bun tests/fixtures/command-packaging.ts
```

The standard application, built-in command, HTTP drivers and session storage are used; local endpoints isolate the paid model. The results of the specific release, scripts and commands for getting frames are in [side issue report](reports/model-requests.md). Internal contracts and budgets are described in the [architecture](../architecture.md#model-queries-and-side-questions).

<a name="рабочие-копии-разработка-и-проверки"></a>

## Working copies: development and checks

Work directly in main. Managed detached worktrees - application feature; integration tests create Git repositories only in temporary directories, outside of the ChiselCode checkout.

```sh
bun test tests/integration/worktrees-runtime.test.ts tests/integration/worktrees-tui.test.ts
bun tests/fixtures/worktree-cli.ts bun src/cli.ts
bun tests/fixtures/command-packaging.ts
```

For an installed package or compiled binary, replace executable/prefix in the test run CLI. The Git, files, EditingService and executor in these scenarios are real; the model is isolated by a local endpoint. The results, alarm check barriers, frame acquisition limits and commands are in the [working copy report](reports/worktrees.md).

The internal service token provides a port bound to root; invocation receives identity/signal and narrow ports tools/open. Core defines repository identity, managed path, base, change permission, locks, registry, prepare/execute, rollback, and held references. Details - [service contract](../architecture.md#working-copy-service). Child runtime and delegation are described in [assistants manual](../subagents.md), and external packages are described in [SDK and loader](../extensions/README.md).

<a name="ui-композиция-и-создание-расширений"></a>

## UI composition and creation of extensions

[Public contract](../extensions/ui-composition.md) and [architectural solution](../architecture/ui-contributions.md#composition-and-live-ui) available starting from 0.6.33. Example `examples/extensions/workbench` does not require assembly. `bun tests/fixtures/tui-extension-creator.ts` checks scripted-provider → load_skill/create_extension → managed install → real Settings trust/live enable → UI actions/permissions → settings/disable. This is a check of runtime and delivery, not an assessment of the quality of an arbitrary model. [HR and factual inspections](reports/ui-composition.md).

<a name="единое-графическое-оформление-opentui"></a>

## Unified OpenTUI graphic design

Starting from CLI 0.6.34, the ASCII branches, context switching of the design and the corresponding setting have been removed. `TerminalScrollbox` sets the general defaults of the native slider. `GlobalConfigV2Schema` discards the previous `ui.unicodeDecorations` field, preserving the unknown fields and remaining settings. Alternate-screen and split-footer use the same renderer and this design.

`bun test tests/integration/graphics-runtime.test.ts` starts production `runOpenTuiAgent` with the previous `false`, checks dark/light themes, settings, draft, focus and resize to 24x8. For frames: `CHISEL_GRAPHICS_CAPTURES=docs/assets/opentui-graphics bun tests/fixtures/tui-graphics.ts`; for Paper add `CHISEL_CAPTURE_THEME=paper`. [Decision, personnel and factual checks](reports/opentui-graphics.md).
