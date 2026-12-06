<a name="рабочие-копии-отчёт-о-реализации"></a>

# Working copies: implementation report

[Participant Materials](../README.md) · [User Help](../../worktrees.md) · [Internal API](../../architecture.md#working-copy-service)

Stage P2.1. Implementation - commits `624f5f2` and `20caef2` in main. [CI verified runtime](https://github.com/TheAsrada/ChiselCode/actions/runs/37916097895) completed successfully on Windows/macOS/Linux, including the real LSP, installed package and compiled CLI/TUI. [Release 0.6.20](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.20) published from this commit; [Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/37918000618) successfully built and published four installers. The milestone number does not replace information about the availability of a feature in a release.

Base: main `c5c94ec7b5311b2c75e08925990a4b684e69fe7a`, v0.6.19. Implementation and commits are done directly in main; branches, worktrees for development and PR were not created. Managed detached worktrees in Home and temporary Git repositories are the very function of this stage. Result version - 0.6.20, on ​​separate instructions from the owner.

<a name="изменение-поведения"></a>

## Behavior change

Previously, parallel tabs used regular folders without managed isolation. Now the built-in extension `builtin.worktrees` provides six tools and `/worktree`: create/list/status/diff/open/apply/remove. The command is executed in the main queue; local operations do not require a model query or API key. Open checks the descriptor, holds the access lock and creates a real conversation TUI under the new root. In the usual CLI shows the same proven path for the regular launch of the agent.

WorktreeService uses canonical Git common-dir, separate workspace git-dir/root, Home registry version 1, immutable ownership token, intent records, and inter-process usage signals. Core planner supports mixed read/write resources without recapturing. File operations of different copies are parallel, general Git and shell changes of the same repository are sequential. The registry writer checks the token and revision before changing and atomic replacement: the renewed old writer does not overwrite the new owner. Reading the list does not cancel the pending confirmation; failure marks a failed creation without the folder appearing.

The result includes committed commits, uncommitted commits, and valid new files relative to the immutable base. Apply saves the bytes of the selected UTF-8 result through the existing batch EditingService/commit, valid read observations, normal commits, guards, checkpoints and artifacts. Before writing, the source, target Git identity and policy checks are repeated. A conflict, outdated plan, or unsupported selection blocks the entire set. A common error is using a standard rollback with protection of foreign bytes; crash requires hashes to be reconciled without being re-executed.

Remove has no force/discard, is blocked by users, changed, prepared, new, ignored or conflicting files, locks and unfinished state. The result of a clean copy with a new commit is held in an internal link until deleted and survives the restart/GC. Hold error saves the folder. Closing the tab or prompt does not delete the files; scope/LSP complete before the use lock is released. `.git` as folder and file, local Git shares and canonical root are supported. Session version 3 received optional worktree data for display only; keys and history are not copied to the registry.

<a name="реальные-проверки"></a>

## Real checks

Linux: Bun 1.4.2, Node 24.19.0, Git 2.52.0 and separately compiled official Git 2.39.5. Real TypeScript server: typescript-language-server 6.0.1 / TypeScript 6.0.3 with external Node; TypeScript from the application dependencies is not used instead of the server.

Git integration uses real repositories and files, production host/catalog/executor/policy/store, two detached copies and regular local tools. Checked CRLF, Unicode and line breaks in names, safety of branches/HEAD/index, committed/staged/unstaged/new/delete transfers, lack of recording of the same result, task conflict, source/target changes during confirmation, Plan/deny/Dont Ask, rollback and rollback error when writing someone else's record, hooks/filters, unknown owners, registry substitution and symlink, held links after GC, real shared refs tools and undo. SIGKILL tests check creation/deletion/transfer at checkpoints; The expiration date of an abandoned test lock is advanced only after the child process terminates. Separate interleaving shows that the renewed old writer does not erase the new state reconciliation.

TUI runs a regular application with default composition through real OpenTUI. The user creates two copies with confirmation, opens separate tabs; The agent, through the real driver, performs read, LSP diagnostics, write, manifest and Git. Checked different Session IDs, observations and bytes, original project without changes, transfer from another tab, conflict and failure, closing modified tab, Settings, /btw and termination of child processes. The model and network are isolated by a managed endpoint; Worktree/Git/LSP executor is not replaced.

`command-packaging.ts` saves command scripts, LSP Settings and side issues, adding checking of working copies of the installed package and compiled CLI/TUI. CI runs the full suite on Windows/macOS/Linux. Release workflow checks Windows, macOS arm64/x64 and Linux, publishes four installers. There are no test loaders or hidden flags in the application.

Final local run:

| Team | Result |
| --- | --- |
| `bun run typecheck` | successfully |
| `bun test` | 1069 successes, 1 pass, 0 errors; 9342 checks, 119 files |
| `bun run lint` | 421 files, no errors |
| `bun run eval --category all` | all 14 reproducible scenarios are successful |
| `bun run build` / `bun run compile` | successful, version 0.6.20 |
| `bun tests/fixtures/command-packaging.ts` | all 8 scripts of the installed package and compiled CLI/TUI are successful |
| `bun tests/fixtures/worktree-cli.ts ./dist/chisel` | normal compiled CLI: complete script successful |
| Git 2.39.5: `bun test tests/integration/worktrees-runtime.test.ts` | 12 successes, 0 errors; 114 checks |

The only omission is the existing OS clipboard test in an environment without a graphics session; Worktree/LSP/Settings/`/btw` are not missing. Successful Actions validate platforms separately from the local Linux run.

Additionally, the published `ChiselCode-Setup-0.6.20-linux-amd64.deb` was downloaded: size 36818284 bytes and SHA-256 matched the GitHub metadata:

```text
398d61246f913e8eded37d8ba8a04972bd2309ae233aedf68eddb63b76c6cdf4
```

The extracted `usr/bin/chisel` shows 0.6.20 and passed `worktree-cli.ts`: detached create, independent agent/manifest/Git edits, preview/apply/conflict, secure deletion and saving the result in a commit. This is a check of the published binary, not just the build from the sources.

<a name="реальные-кадры-интерфейса"></a>

## Real interface footage

Frames received captureCharFrame/captureSpans OpenTUI 0.5.12. PNG will rasterize the same terminal cells as RGBA; the original TXT/JSON are nearby. 120x40, 100x30, 80x24, 60x20, 40x12 and 24x8 tested; Obsidian/Paper, ASCII/Unicode. Geometry and native editing confirm window/input availability, save draft on resize, and keyboard confirmation on small screen. The footage was manually reviewed; long captions are limited and scrollable, actions do not overlap the active field.

![Two isolated tasks](../../assets/worktrees/isolated-tasks.png)

![View transfer to source project](../../assets/worktrees/apply-preview.png)

[Light theme](../../assets/worktrees/apply-paper.png) · [Conflict](../../assets/worktrees/conflict.png) · [Failure to delete active copy](../../assets/worktrees/active-refusal.png) · [40×12](../../assets/worktrees/compact-40x12.png) · [Confirmation on 24×8](../../assets/worktrees/approval-24x8.png) · [Input on 24×8](../../assets/worktrees/input-24x8.png).

Existing Palette/Dialog/Scrollbox and terminal helpers were used; confirmation shows the original project and diff down to technical details, on a small screen - `Y Да / N Нет`. Compact composer saves native input/Enter/F4. Sidebar scrolling is limited; Auto hides it on a narrow screen. Hotkeys on the main one are saved, `/help` is not restored. Git semantics checked against [git-worktree](https://git-scm.com/docs/git-worktree), [rev-parse](https://git-scm.com/docs/git-rev-parse), [diff](https://git-scm.com/docs/git-diff); Byte saving and minimal Git are verified by real tests.

<a name="пределы-первого-api"></a>

## Limits of the first API

A regular non-bare repository with a commit, Git >=2.39. Bare/unborn, submodules, sparse checkout, external attributes filters/LFS, carry binary/symlink/executable/mode-only and unsafe or case-conflicting paths are not supported. Transfer: 512000 bytes per file, 8 MiB of total base+result data, 200 selected files; metadata - 20,000 paths, 1000 registry entries. Git output - 8 MiB, subprocess duration - 30 seconds, tool duration - 120 seconds; use signal - every 5 seconds, abandoned lock period - 30 seconds. There are no automatic fetch/install/merge/commit/discard/prune/repair/replay and removal of retained links based on a deadline.

This is file isolation, not a system sandbox. Shared Git data and arbitrary external shell/editors require state re-checking; An unknown living owner is blocking deletion. Checking PID on Windows/macOS is conservative when identity is unknown; Linux additionally checks when the process starts. Copies are retained until explicitly deleted. Subagents, child agent cycle, JobManager and external SDK are not implemented. [Custom script and recovery](../../worktrees.md), [internal API](../../architecture.md#working-copy-service).

<a name="воспроизведение-кадров-и-аварийных-проверок"></a>

## Playback of frames and emergency checks

```sh
CHISEL_CAPTURE_DIR=/absolute/captures bun tests/fixtures/tui-worktrees.ts
CHISEL_CAPTURE_DIR=/absolute/captures CHISEL_TEST_THEME=paper bun tests/fixtures/tui-worktrees.ts
CHISEL_CAPTURE_DIR=/absolute/captures CHISEL_TEST_UNICODE=1 bun tests/fixtures/tui-worktrees.ts
```

The standard application submit/default composition/approvals, captureCharFrame and color captureSpans are used. `tests/fixtures/worktree-crash.ts` contains only a test barrier: after the confirmed completion of the child process, the test advances the timestamp of the abandoned lock. This does not delete production trees, change runtime timeout, or redo changes. The test loader and hidden flags are not included in production CLI.

The first CI revealed differences `/var`/`/private/var`, Windows short/long paths and premature release of Git probe. The `20caef2` commit preserves the canonical root when creating a Session, compares Windows roots in a case-insensitive manner, and waits for all sibling probes before returning an error. Corrected tests use canonical paths. Repeat CI is listed above; previous errors are not declared to have existed before our work.
