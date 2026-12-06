<a name="быстрые-и-полные-проверки"></a>

# Fast and complete checks

[Materials for participants](README.md) · [Development](../development.md)

Changes are made directly in main, preserving extraneous changes, without new branches, development worktrees and PR. Select checks based on changed behavior; The number of launches alone does not determine quality.

<a name="обычные-изменения"></a>

## Normal changes

For documentation, run `bun run docs:check`. A separate [Docs CI](../../.github/workflows/docs.yml) performs verification and its unit tests when changing Markdown, images or the script itself. Installation of npm dependencies, network, servers and native renderer are not needed for this job. Local links, anchors, images and the path to each Markdown page from the root README are checked. The external URL and the actual meaning of the instructions require separate verification.

```bash
bun run test:fast
bun run typecheck
bun run lint
bun run build
```

`bun run test` and `npm test` use the same fast profile. Its explicit list is located in [scripts/test-fast.ts](../../scripts/test-fast.ts): permissions/SSRF, configuration, directory LSP, provider contracts, compaction/tool ​​pairs, extension lifecycle and UI state without renderer. There are no running servers, child applications, real Git or GUI. Short checks with isolated temporary files are acceptable. Do not add network downloads and waiting processes to your profile.

[Quick CI](../../.github/workflows/quick.yml) performs this profile, typecheck, lint, JS/SDK build and CLI run check on Linux when code changes in main/PR. Changes to Markdown and docs/assets alone will not trigger it; check the text, links and examples separately. The new push replaces the legacy run. Even with millisecond tests, preparing the runner, dependencies, lint, and build takes extra time.

Each code push in main additionally automatically runs full Native validation. Quick CI gives early results; Completion of work with the code and approval for release requires a successful full matrix on the same source. PR saves the quick profile, and Markdown/docs assets check Docs CI.

The native Windows scan has a total limit of 20 minutes. Time includes checking for updates and downloading the assembled binaries. Linux and macOS have a 15 minute limit.

If behavior changes, additionally perform a suitable narrow test. For example, `bun test tests/unit/background-process.test.ts` checks the real process ownership, and `bun test tests/integration/subagents-runtime.test.ts` checks the child runtime. Don't replace them with a successful quick profile and don't repeat the entire set after every small edit.

To stop via Ctrl+C use `bun test tests/unit/opentui-spike.test.tsx tests/unit/opentui-tab-approvals.test.tsx tests/unit/opentui-clipboard.test.tsx tests/integration/tui-interrupt.test.ts`. The usual byte Ctrl+C and Kitty-sequence of the Russian layout, confirmation owner, independence of tabs, cancellation of clipboard reading and absence of cancellation when inserting text or Ctrl+Shift+C are checked. Integration-fixture uses real OpenTUI, local HTTP provider with unfinished SSE, runtime and storage: stopping saves the status, clears the queue and allows the next request. `CHISEL_INTERRUPT_CAPTURES=<каталог>` saves text and native spans for `python scripts/render-terminal-captures.py <каталог>`. These files are included in the Linux source set and the Windows/macOS platform subset; They are not included in the quick profile. Headless input does not replace checking a physical terminal or Linux PTY.

To restore processes, use `bun test tests/unit/background-process.test.ts tests/unit/background-owner.test.ts tests/unit/background-recovery.test.ts tests/integration/background-runtime.test.ts`. The full integration file launches a real crash foreground/background, missing and restoring a receipt, saving the output and disabling replay. Unit file checks native cleanup, v1 claims migration, foreign/damaged receipt and conservative download comparison; These tests do not restart the computer. It is included in the Windows/macOS platform subset, but not in the fast profile.

On Linux, the same integration file runs through the usual `run_shell` minimal `npm test` with Node.js. The test waits for the child to exit in a separate session. After code 0 and clear confirmation, the second session runs the next command. The option with a living child after the command exits checks `BACKGROUND_RECOVERY_REQUIRED` for the next `run_shell` and both coordinators, as well as the failure of someone else's session to manage the task. The same file checks for reading after `timeout 3 sleep 0.4; printf done` and stopping the group by the ChiselCode deadline. The nesting of resource `/` is checked against the artificial access plan in `workspace-coordinator.test.ts`.

For menu LSP, first execute `bun scripts/prepare-lsp-tests.ts`, then `bun test tests/unit/lsp-config.test.ts tests/unit/lsp-service.test.ts tests/unit/lsp-transport.test.ts tests/integration/lsp-runtime.test.ts tests/integration/lsp-multilingual.test.ts tests/integration/lsp-tui.test.ts tests/integration/ui-tools-runtime.test.ts`. These are real servers and renderer, so files are not added to fast. `CHISEL_TEST_LSP_CAPTURES=<каталог>` saves text and native spans for `python scripts/render-terminal-captures.py <каталог>`. Detailed assertions and boundaries are in [capability checks](feature-checks.md#checks-lsp-and-settings). Menu-only changes do not require the full external directory; backend preparation changes are checked separately via `LSP catalog`.

For `/compact` use `bun test tests/integration/manual-compact.test.ts`: real OpenTUI and local HTTP provider check checkpoint recovery, normal message before compression, recommand and continuation. API returns DeepSeek V4.1 Flash/1017 without limits; fixture checks the fallback directory in runtime and panel. `CHISEL_COMPACT_CAPTURES=<каталог>` saves the text and `captureSpans` JSON successfully compresses for `scripts/render-terminal-captures.py`. Unit checks `context-limits.test.ts`, `context-sidebar.test.tsx` and `auto-compaction.test.ts` cover limits, unknown window, cancellation, protocol units and full history immutability.

To install skills, use `bun test tests/unit/skill-source.test.ts tests/integration/skill-install-runtime.test.ts`. The second file is picked up by the local server and is therefore not included in fast; it is also added to the platform subset. `bun tests/fixtures/skill-install-cli.ts bun dist/cli.js` and the version with compiled binary check delivery through the usual HTTPS and a configured proxy, without changing the production transport and user library. In CI, these smokes are included in the existing installed/compiled steps. The same fixture reproduces the null `revision` from the model call, checks the failure before the network and corrects the arguments through SDK; after that it installs standard packaging if a plugin copy is available. Individual source cases retain checks for HTTP 422, `Retry-After`, limited read JSON errors, conflicts and cancellations.

For Windows updater, manual workflow `Windows update regression` is available: full `self-update`, `update-controller`, `opentui-update` and `bun tests/fixtures/windows-update.ts` with real NSIS. The script tests the replacement of EXE after the release of OpenTUI, a separate console, file locking and recovery of the cause of the error. `bun tests/fixtures/windows-launcher.ts` creates real `.lnk` in an isolated folder, checks TargetPath/Arguments/WorkingDirectory and executes them, as well as a common finish-page handler. Both fixtures are included in Windows job Native validation; Linux/macOS does not run these Windows scripts.

Native validation, Windows update regression and Release use the same `scripts/prepare-nsis.ps1`. If the compiler is missing, the script downloads the NSIS package of the pinned version and checks the SHA-256 installer before running.

The project approval is checked by `project-admission.test.ts` and `runtime-environment.test.ts` in fast; protected drafts - `terminal-drafts.test.ts` outside fast. `bun test tests/integration/project-startup.test.ts` runs a real OpenTUI application with a local HTTP provider: main without scope, `/cwd` button on the bottom line, deselect with save draft, readonly archive, service root failure, select folder without Git and send saved text separately. These files are also included in the Windows/macOS platform subset. Installed manifest smoke checks structured failure `--launcher --json` to inference. Compiled `project-startup.ts` with `CHISEL_STARTUP_PACKAGED=1` checks UI loading and path from project selection to request; archive and private refusals are not re-executed. For frames, specify `CHISEL_STARTUP_CAPTURES`, `CHISEL_STARTUP_WIDTH` and `CHISEL_STARTUP_HEIGHT`; `CHISEL_STARTUP_RECENT=1` adds an entry to the registry; the selection window remains without recent projects. The source script also checks for saving the model before the first conversation, restarting, the priority of `--model` and the absence of completed `/cwd` in the draft. Then launch `python scripts/render-terminal-captures.py <каталог>` with Pillow installed.

Folders check `bun test tests/unit/project-navigation.test.ts tests/unit/opentui-projects.test.tsx`: real directories, partial paths, read and cleanup chunks, native sizes 120x40–32x10, input, focus and legacy responses. These two files and `model-preference.test.ts` are included in the existing Windows/macOS platform subset. Saving the selection with an atomic config patch is included in fast; renderer and filesystem navigation remain outside it. [Stills and playback](../assets/folder-picker/README.md).

For general `/resume`, use `bun test tests/unit/session-history.test.ts tests/unit/opentui-sessions.test.tsx tests/integration/session-resume.test.ts`. Production fixture goes from main without root to real request in source project, transition between projects, renaming/deleting and readonly fallback of inaccessible folder. `CHISEL_RESUME_CAPTURES=<каталог>` saves native frames 120x40, 80x24, 60x15 and 32x10 for the same exporter PNG. The source script is included in Linux full run and the Windows/macOS platform subset; installed/compiled loading UI remains in existing smoke.

`subagents-context.ts` expects a large scenario up to 40 s within the general test deadline of 45 s. One call to production `control.wait` is limited to 30 s and can return a still working assistant: fixture continues polling until the terminal state or the rest of its own deadline. This is not canceling the assistant or limiting the time it can work. The script saves 104 real reads, 27 generations, model compaction and full artifact checks. `subagents-runtime.ts` records terminal state, exit code, cleanup and tail of background command output for Windows diagnostics.

`bun test tests/integration/chatgpt-runtime.test.ts` checks the child runtime of the subscription, the result and consumption in the storage, the absence of entry, the cancellation when closing the owner and the choice of model in real OpenTUI. HTTPS and SSE serve a local fixture with a test profile. `bun tests/fixtures/chatgpt-subagent-cli.ts <бинарник>` runs a short compiled smoke that checks the subscription driver, `--model`, and the saved result `read_file`. To check the installed npm package, pass `bun <путь-к-установленному-dist/cli.js>` instead of the binary.

<a name="полный-прогон"></a>

## Full run

```bash
bun scripts/prepare-lsp-tests.ts
bun run test:full
```

`bun test` without filters also runs the entire set. [Native validation](../../.github/workflows/ci.yml) runs automatically after each push code in main; Manual start is also available. Six jobs are required:

| Job | Coverage |
| --- | --- |
| `Full source (ubuntu-latest)` | All unit/integration tests once, JUnit completeness check, documentation, typecheck/lint, deterministic evals, separate source UI-fixtures of extension settings and external SDK; real OpenTUI captures and JUnit in artifacts. |
| `Native smoke (<os>)` on Linux/macOS/Windows | Installed CLI: launch, manifest tool, download and external SDK. Compiled CLI: download, TS/Python LSP, subagents, worktree, background tasks, external loader and package management. Native OpenTUI loading and rendering. Linux additionally checks packages and `install.sh`. |
| `LSP lifecycle (<os>)` on macOS/Windows | Full affected LSP files: config, service, transport, runtime, TS/Python/Lua, production menu and UI tool permissions. These tests are already included in Linux full run. Short installed/compiled smoke menus check packaging separately from the full script. |
| Additional inside macOS/Windows smoke | Real paths, atomic storage, locks, shell, background ownership, child storage/policy and native clipboard; these source tests are already included in Linux full run. |

Source job calls `bun test` directly, without changing the quick profile alias. [Checking a report](../../scripts/verify-full-tests.ts) checks JUnit against the current test/spec files in `tests/unit` and `tests/integration`: missing file, errors, empty/truncated report or completely skipped file blocks the job. The only exception to missing a file entirely is native clipboard on headless Linux; The real `host-clipboard.test.tsx` runs on Windows/macOS. Conditional cases inside other files retain their platform skips. This control confirms the composition of the run, and the quality of the assertions requires a review of the tests themselves.

All jobs are independent. LSP config/transport moved from the platform subset to separate `LSP lifecycle`: their assertions are saved in the same files and supplemented with unprovisioning, initialize/request, inheritance and a common menu. Installed/compiled LSP smoke passes only three inputs, `ui_tool`/approval/checkpoints and lazy switching off/on; manual forms and the entire source script are not repeated in deliveries. The full source set is no longer repeated on each OS. Complex business cases and OpenTUI viewing assistants/worktrees remain in the full source set; deliveries test launch and integration without copying the entire script for each format.

To diagnose one OS, `gh workflow run ci.yml --ref main -f platform=windows-latest` performs its full native job without repeating the Linux source and other OS. `ubuntu-latest` and `macos-latest` are also available. If a manual full run is required, use the default `all`: a dotted run with a missing source does not satisfy the required jobs check.

<a name="выбор-основной-ос-и-границы-покрытия"></a>

### Selecting Primary OS and Coverage Boundary

Linux was chosen as the base environment for speed and CI resource consumption. The general set is executed once, and the delivery checks and selected platform scenarios are distributed across the three operating systems. This is an organizational choice; measure the actual duration of each run separately, taking into account the runner, cache and queue.

The full Linux result refers to Linux. Smoke on Windows/macOS checks for the above scenarios and may miss errors outside of them. Therefore, this scheme provides a narrower platform coverage than the full set on three operating systems.

When changing paths, shell, processes/cleanup, file locks, native TUI, or launch LSP, execute the affected test files in their entirety on the appropriate OS. When fixing the reproduced Windows error, the check should pass on Windows; For macOS the same procedure applies. For example, changing the stopping of Windows processes is checked on Windows using the `bun test tests/unit/background-process.test.ts tests/unit/shell-runtime.test.ts` commands. For a narrow fix, the corresponding files are sufficient: the entire set does not need to be repeated on other OSes. In the report, separately indicate the result of Linux, native smoke performed and additional checks of a specific OS. If the desired OS is not available, explicitly mark the script as untested.

Only npm download cache by OS and lockfile are cached. User data, credentials, sessions and node_modules are not cached. Production deadlines and protective leases are not reduced for the sake of testing.

For built-in sections MCP/skills, the source script `settings-tools-runtime.test.ts` is included in the full Linux set and in the affected Windows/macOS UI files. Compiled smoke separately checks native UI loading, built-in and server skills in the shared library, real MCP handshake and draft return; the complete script of shapes, focus, errors and sizes is not duplicated in compiled.

`skills.test.ts` covers YAML flags, large library traversal and prompt byte budget. `skill-catalog-runtime.test.ts` in full Linux source run selects a manual skill from the OpenTUI library, reads its file through the stock executor and checks for failures for someone else's skill, directory escape and the next request. The script also finds and loads skills outside of the initial list.

`mcp-transports.test.ts` checks skill catalog with pagination, lazy resource reading, manifest reconciliation, and connection loss. `mcp-cli.test.ts` sends command to `/github:review` via CLI and receives help file via standard `load_skill`. The Settings script additionally checks that the command is viewed and sent from the real OpenTUI.


Interactive extensions are checked by `extension-widgets-runtime.test.ts` in the full source set: external reviewed package, fields/selection, Markdown/code/image/canvas, normal confirmation before recording, panel transfer and callback error. Compiled smoke with `CHISEL_WIDGET_SMOKE=1` checks the loading of new components and media in the delivery; recording, errors and resize are not repeated in it. On Windows/macOS, the complete `opentui-extension-interaction.test.tsx` file with focus and conversation switching is executed separately. Installed/compiled external SDK smoke checks new declarations and model/tool ​​hooks, including the coding helper.

For pinpoint diagnostics of shortcuts, `gh workflow run windows-update.yml --ref main -f scenario=launcher` launches the same `windows-launcher.ts` without repeating the updater. By default, `scenario=all` retains both checks; the mandatory Native validation also does both. Harness first checks for the existence of the real `.lnk`, passes the Unicode path to the child PowerShell as UTF-8/base64 and checks the reconstructed path, then reads the COM fields via the Unicode `IPersistFile`/`IShellLinkW` and executes the shortcut via ShellExecute. `SLGP_RAWPATH` receives the saved target without automatically rebinding it to the checking user’s profile; the contract is described in [Microsoft documentation](https://learn.microsoft.com/en-us/windows/win32/api/shobjidl_core/nf-shobjidl_core-ishelllinkw-getpath). Path restrictions and assertions are not bypassed.

For photos in chat, do `bun test tests/integration/tui-photos.test.ts`. The script starts OpenTUI and the local compatible API, checks the attachment bytes in the request, restarts the application and checks for text model failure. Stills are released from the same scenario with `CHISEL_PHOTO_CAPTURES=<каталог> bun tests/fixtures/tui-photos.ts`. For a light theme, add `CHISEL_PHOTO_THEME=paper`. The pixel output and system buffer are checked against the [terminal matrix](../opentui-terminal-matrix.md#photos-in-chat).

<a name="цикл-инструментов"></a>

## Tool cycle

`bun test tests/integration/web-runtime.test.ts tests/integration/subagents-runtime.test.ts` checks the Web and saves the results in the full Linux source profile. Local HTTP fixture checks for Unicode and Punycode in filters, erroneous artifact URI, limit PDF and receiving JSON after timeout. The Readonly helper stores artifact read failures and subsequent successful calls. The parent collects the total via `result`, and the re-upload verifies the connection with the original order and revision.

Regression A/B/C in `tests/unit/runtime-v2.test.ts` uses a real scheduler and executor: C is completed before the pause on B, A/C gets to the checkpoint by the original ID, a repeated pause does not add results, resume executes only B and sends it to the A/B/C provider. `bun test tests/unit/runtime-v2.test.ts tests/unit/shell-runtime.test.ts tests/unit/workspace-coordinator.test.ts` also checks for cancellations, approvals and general Git locks. In the shell test, two independent projects launch real `run_shell` with a mutual start barrier, their own Unicode cwd, stdout/stderr and exit codes 7/3; the following shell calls to each package check the sequence. These processes remain outside fast; The shell file is included in the existing native subset Windows/macOS and the full Linux source set.

`bun test tests/unit/git-capability.test.ts tests/integration/extension-tools-cli.test.ts` checks for Git/worktree schemas to be hidden in real non-Git CLI and accessible with a marker in the parent folder. The unit file is included in fast without running Git. `tests/fixtures/background-runtime.ts` additionally checks the failure of the direct hidden call and the update of the same directory after the present `git init`; `manifest-cli` saves checking non-Git schemas in source/installed/compiled smoke.

`bun test tests/unit/tool-input.test.ts tests/unit/provider-tool-recovery.test.ts tests/unit/runtime-v2.test.ts tests/unit/agent-mode.test.ts tests/unit/shell-runtime.test.ts tests/integration/worktrees-runtime.test.ts tests/integration/background-runtime.test.ts` checks for argument casting, limiting re-failures, continuation after corrected call, empty summary after tool, real shell/Git, approvals and cleanup. `tool-input` comes in fast without processes; the remaining files save the actual scenarios separately. `provider-tool-recovery` and `tool-input` added to platform subset Windows/macOS; the full Linux source set already includes them. [Reproduction and results](reports/tool-cycle-reliability.md).

`bun test tests/unit/shell-runtime.test.ts tests/unit/background-process.test.ts` tests the diagnostic accuracy of `run_shell`. The general harness launches real processes through fallback and regular foreground: exit 0/7, POSIX SIGTERM with `exitCode=null`, timeout with partial output, cancellation, close capture failure at exit 0, output limit and long UTF-8 log. The shell-runtime file is entirely included in the existing Windows/macOS subset: Windows checks the standard CMD, `&` chains, Unicode and both paths. Additionally, the text of the model message after offload, compatibility of the saved session and hooks are checked. These processes remain outside of fast.

Both paths `run_shell` check for missing `cwd`, file instead of directory, deleting directory on confirmation and failure of real spawn after last check. The tests compare the cause of the error, the lack of startup, and the success of the next call in the same session. The script in `background-runtime.test.ts` also checks for the directory deletion of a command in the queue and the status of `start_failed` after it exits the queue.

`bun test tests/integration/scratch-workspace.test.ts` executes real Python and JavaScript from Scratch Workspace through the stock ToolExecutor. From the ChiselCode Home parent folder, it checks for permission denials, creation and running of `hello.py`, output of `hello world`, and read denial of this file through `read_file`. In a single project, the script checks for missing project files, reuse, references and paths, cancellation, timeout, lock retention when moving to background, concurrent session, owner abort, and time-based cleanup. The file is included in the full Linux source set and in the existing Windows/macOS platform subset.

<a name="lsp-и-расширенные-проверки-поставки"></a>

## LSP and extended delivery checks

To diagnose Windows processes, use `gh workflow run windows-update.yml --ref main -f scenario=processes`: the complete files `background-process.test.ts` and `subagents-runtime.test.ts` are executed, without repeating NSIS. In checking inherited output, the command limit remains 10 s, cleanup - up to 10 s; the outer limit of the test is 25 s, allowing you to wait for the real outcome and teardown. Test additionally rejects `outcome.reason`, so `timed_out` does not turn into success; When delayed, the actual cleanup phase, details and output are saved. The previous 15 seconds could have interrupted the check itself before the completion of the required cleanup.

Full [LSP catalog](../../.github/workflows/lsp-catalog.yml) is launched manually when backends, catalog or provisioning are changed. In input `languages` you can only specify affected fixture names, for example `python lua`. By default, all listed backends are checked on three operating systems; option `sourcekit` additionally checks SourceKit on macOS. Ruby SDK is installed only when `ruby` is selected. Regular edits and each unrelated release do not require downloading and running the entire catalog. Native smoke preserves real TS/Python diagnostics, tool execution and persistence.

When changing OpenTUI bundling/SDK, run `bun tests/fixtures/command-packaging.ts` separately on affected OSes. It stores installed/compiled UI assertions for commands, LSP, side queries, worktrees, subagents, background tasks, UI contributions and themes. When changing the public engine protocol, use `bun tests/fixtures/desktop-server.ts` with the compiled engine. These extended harnesses are not included in every regular CI or unrelated release. These are public kernel boundary checks, without working on the Desktop application.

`bun test tests/integration/extension-creator-runtime.test.ts` checks the creation of UI packages through the real `create_extension`, launching only after trust in Settings and disabling in the same OpenTUI. Script `composer` additionally checks for rounded frame and tooltip, narrow terminal, Unicode editing at cursor, sending text, and saving draft after disconnection. For frames, specify `CHISEL_CAPTURE_DIR` when starting `bun tests/fixtures/tui-extension-creator.ts composer`. Native validation runs the same script in a compiled harness on three OSes.

The `diagnostics` script loads the shipped `extension-creator` example via `load_skill`. It checks invalid registration, a rejected `select` settings field, same-ID review with exact trust, a live `enum` change, automatic rollback, and native input. It also installs a standard package without `kind`, enables it, cancels and applies a reviewed update, checks rollback and cleanup, then selects its shared palette and invokes its command in the same conversation. Capture real frames with `CHISEL_CAPTURE_DIR=/tmp/chisel-activation bun tests/fixtures/tui-extension-creator.ts diagnostics`, then run `python scripts/render-terminal-captures.py /tmp/chisel-activation`. Native validation runs this scenario from source on Linux and as a compiled OpenTUI harness on Windows.

<a name="что-убрано-и-что-сохранено"></a>

## What's removed and what's kept

- There are no repeated Windows runtime-fixtures before the same source tests and there is no complete source set in Release.
- Installed/compiled smoke no longer repeats all nine CLI-fixtures and all UI scripts in both formats. For each format, launch and real runtime integration remain; the overall runtime is fully checked in source.
- Package crash tests actually terminate a separate process. After its release, the age of only its isolated lock is set via `utimes`: two atomic commit boundary checks no longer wait 30 seconds. Stale recovery itself cannot be replaced; production lock does not change.
- Checks Plan/readonly, SSRF/redirects, 429/deadline, cancellation/cleanup, atomic writes/conflicts, CAS/trust, migrations, compaction and history remain in the original test files. Full files and extended fixtures are available separately; the quick profile is not advertised as full coverage.

The `extension-commands-tui.test.ts` script checks for a separate result window, the absence of a manual command card in the chat and its result in `chatPresentations`, permissions and the opening of the Browser during another command. It also checks for cancellation of a real picker on delayed activation, release of scope, cancellation of a queue, and late callback of its tab. Jointly waiting for activation and saving someone else's request when canceling covers `extensions-lifecycle.test.ts`. The A → B race and deadline with cleanup are covered by `project-admission.test.ts`.

The `lsp-tui.test.ts` script checks the TypeScript diagnostic code and server status in the result window, then edits and confirms. The background task recovery script from `background-runtime.test.ts` opens it in the task list, checks for a blank feed, and continues the conversation through the path alias.

`tui-external-extensions.ts` waits for the result of an already confirmed action when disabling an external package. It checks the output in the extension details or in the result window after closing the details, then returns to the saved draft.

<a name="навигация-меню"></a>

## Menu navigation

`bun test tests/unit/menu-keybindings.test.tsx` checks the real renderer at 120x40, 80x24, 60x15 and 32x10: model/skill/history actions, removed combinations, native input, scrolling, delete confirmation and key repeat. The file is not included in the quick profile. The existing `opentui-models`, `opentui-skills`, `opentui-sessions`, `opentui-settings`, `opentui-mcp`, `opentui-sidebar`, `opentui-subagents`, `opentui-background` and `opentui-worktrees` retain focus, mouse, resize and undo scripts. Production fixtures of history, Settings, helpers, background and working copies use normal navigation and the same runtime assertions. [Personnel and results](reports/menu-keybindings.md).

<a name="выпуск"></a>

## Issue

Before creating a tag, wait for six successful jobs of automatic Native validation on the exact release source. If a documentation-only commit is selected or a full diagnostic is required again, run `gh workflow run ci.yml --ref main` from `platform=all`. Green Quick CI of another or the same source does not replace Native validation.

In [Release workflow](../../.github/workflows/release.yml) `scripts/verify-release-ci.ts` gets SHA checkout tag and checks GitHub Actions API with permission `actions: read`. The last automatic `push` or manual run `ci.yml` from main on this SHA is accepted. All six jobs and the required steps within them are checked, including confirmation of the full JUnit and `Linux packages and curl installation lifecycle`. Linux checks operations on Arch, Fedora and Ubuntu containers, including migrating from published DEB, running from PATH, skills, deleting and saving data. The Ubuntu container uses the runner network to fetch dependencies APT. An index update error ends the check. For `install.sh`, updating and saving the previous binary after a corrupted download are checked. Missing run/steps, different source/branch/workflow, pending/failure/skipped, ambiguous jobs/steps or error API blocks the release. The new pending/failed run does not allow the old green one to be used. Partial rerun allows saved successful jobs of the same source via `filter=latest`.

Release fixes the checkout of all builds and publications on the verified SHA, collects six installers, a portable Linux x64 glibc archive, `install.sh`, Homebrew/AUR recipes and the former CLI/SDK archive. The stable version of the tag must match package, lockfile and `src/version.ts`. Before publishing the draft, the exact 12 names, sizes and SHA-256 are checked via GitHub API, including the `SHA256SUMS` file. Immediately before publishing, it again checks the tag source and CI: a new unsuccessful run or tag change leaves the release unpublished. The full source set is not re-executed. macOS x64 on arm64 runner is tested by the build; launch on Intel is not confirmed. After publication, download the files, execute `sha256sum -c SHA256SUMS` and check the size and digest from API for all assets, including `SHA256SUMS` itself. Check the launch of the downloaded payload and write down the links, SHA and verification boundaries in the report. Publishing npm registry, Homebrew tap and AUR requires separate channel setup. [Analysis of CI completeness and tolerance check](reports/release-ci-completeness.md).

<a name="ошибки-и-измерение"></a>

## Errors and measurement

Save logs and determine the cause of the failure. One repetition of an unsuccessful job in case of temporary failure is allowed with an honest record of the attempt and the original reason; repeated failure requires correction. Don't hide assertions via skip/retry and don't increase timeouts for the sake of green status. The UI must wait until the input is actually ready with a final deadline and focus restored.

Native LSP catalog probe repeats only initial preparation with retryable HTTP 502/503/504: cleanup, one second, one new attempt. Assertions, activation, protocol, unsafe targets, cancellation and 429 do not receive this retry. Constant refusal remains a mistake. The usual core policy/integrity and Retry-After are not possible.

Measure tests, setup, jobs, queue and total runner minutes separately. Record the result of a specific source and unverified platforms in [reports](README.md), without promising milliseconds for the real GUI/server.

<a name="первый-интерактивный-запуск"></a>

## First interactive launch

`bun test tests/integration/first-run.test.ts` runs real OpenTUI and local API. The check includes resize, splash screen, reduced motion, return to service selection, resume connection, show and hide key with keyboard and mouse, quick enter with Enter, manual model ID and submit the first task after activation. The script for selecting a folder from a shortcut and returning a draft checks `project-startup.test.ts`.

For frames, do `CHISEL_FIRST_RUN_CAPTURES=/tmp/chisel-first-run bun tests/fixtures/tui-first-run.ts`, then `python scripts/render-terminal-captures.py /tmp/chisel-first-run`. The frames use a test key.

<a name="автосохранение-settings"></a>

## Autosave Settings

`bun test tests/unit/settings-autosave.test.ts tests/unit/provider-settings.test.ts tests/unit/settings-autosave-runtime.test.tsx` checks queue, errors/retry, protected keys, empty installation and real OpenTUI with file storage. The native scenario includes keyboard, mouse, resize, fast input while recording, closing and reopening. These files are included in Linux full source; Windows/macOS executes them in the existing platform subset without repeating them in installed/compiled smoke. The fast profile includes only the queue and profile service. [Stills and playback](../assets/settings-autosave/README.md).

<a name="браузер-для-frontend-qa"></a>

## Browser for frontend QA

Run `bun test tests/unit/browser-contract.test.ts`. Live scripts require Linux x64 with sandbox, Playwright/Chromium cache and the usual OpenTUI dependencies. Prepare separate `XDG_DATA_HOME` and `XDG_CONFIG_HOME`, create a temporary project and execute `chisel --cwd <проект> --mode build --allow ext:builtin.browser:install '/browser install'`.

```bash
bun tests/fixtures/browser-runtime.ts
CHISEL_BROWSER_CAPTURES=/tmp/chisel-browser-frames bun tests/fixtures/browser-opentui.ts
python scripts/render-terminal-captures.py /tmp/chisel-browser-frames
```

The first fixture tests the ToolExecutor against real Chromium and local servers. The second one uses a real OpenTUI renderer with keyboard, mouse and resize. It checks for access denial inside the panel, confirmations for the allowed page, snapshot and clear chat feed. In installed and compiled smoke, it is enough to check the launch of `/browser open <разрешённый URL>` with the same cache and the termination of browser processes. Downloading and Chromium fixtures have been removed from fast.
