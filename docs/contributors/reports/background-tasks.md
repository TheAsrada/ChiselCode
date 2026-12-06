<a name="проверка-background-tasks"></a>

# Checking Background Tasks

[Participant Materials](../README.md) · [User Help](../../background-tasks.md) · [Internal Contract](../../architecture/background-tasks.md)

<a name="статус"></a>

## Status

Changes made directly to `main`, without a new branch, development worktree or PR. Source base: `926d67e`, package 0.6.22, OpenTUI 0.5.12. [Version 0.6.23 published](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.23) 12.10.2026, 13:30:36 UTC; The function is not included in v0.6.22. Changing the UI on behalf of the owner: a button in the “Menu” opens a separate native window; The original three sidebar tabs are retained.

Original commit of implementation and frames: `bee0c8e2b4f1513ce5379050caa6ff3094aaadde` - “feat: add background commands and native task window.” Final source commit and tag `v0.6.23`: `3aeecd4ad24466c7b54a0763ee73464dd9425c77`. The fixes were added by the following commits directly to main, without rewriting history.

This report separates local results from cross-platform acceptance. [Final CI of release sources](https://github.com/TheAsrada/ChiselCode/actions/runs/38252417038) completed successfully: all six Quality / Real Auto LSP jobs on Windows, macOS and Linux. Real processes, descendants, paths/junctions, cleanup, full test/lint/eval/build and installed/compiled CLI/TUI were checked. [Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/38255473690) also completed successfully on the same source commit: verify, three installer jobs and publish. Public release, `draft=false`, `prerelease=false`; loaded Windows `.exe`, macOS arm64/x64 `.pkg` and Linux amd64 `.deb`. The roadmap file was not modified separately in this work. A subsequent update to the documentation in main describes these facts; the given checks refer to the sources of the v0.6.23 tag.

<a name="shell-и-ввод-в-0623"></a>

## Shell and input to 0.6.23

In the Windows snapshots, CMD executed lines designed for a different shell: the missing `tail` terminated the pipeline with an error, and `; echo ...; git status` became arguments to `findstr`. The model previously only received `win32`, without the actual dialect. The main and child prompts and the description of `run_shell` now report CMD/`/bin/sh`, quote/delimiter rules, and available file tools. The command is not automatically translated into another language and is not retried after an error. The non-zero codes of the real tests, `AssertionError` and `ModuleNotFoundError`, remain design errors and not successful shell executions.

General `ManagedProcess` fixes shell profile to spawn; Windows CMD starts with AutoRun disabled after setting UTF-8 in a fixed byte transport, Python gets UTF-8 defaults. Tested on Windows runner native CMD/Python Unicode, stderr, exit codes, arguments with Cyrillic/quotes and literal backslash, EOF stdin, promotion of one instance, saving the output of a real Python child after abrupt parent exit and tree stop. On Linux/macOS orphan fixture uses Node. Ordinary installed/compiled checks are included in CI. Programs that explicitly select a different encoding are not automatically declared recoded.

Remote checks identified and corrected the accounting of the system's own console host as a writer, the encoding of built-in CMD commands and the non-canonical `/var` in macOS fixture. The Windows helper chain receives command/cwd as data, holds the transport to EOF/cleanup acknowledgement and does not pass PowerShell progress to the user log. Fixture builders use real shell quoting, not `JSON.stringify`: on CMD backslashes have different rules than in POSIX sh. Unsuccessful early CI runs are not issued as successful checks of the final HEAD.

Windows crash fixture detected supervisor/helper destroyed before stopping CMD descendants. A separate process group and a live native handle of the owner allow you to perform a bounded cleanup after a hard termination of the application; fixture checks for directory release, saved output, no replay, and remaining recovery fence. Promotion now confirms the saved snapshot revision and process token, waiting for the last foreground record. Changing the live revision while reading store does not invalidate the committed transfer; a newer unsaved revision and someone else's token do not remove the marker. Short legacy extension fixtures received sufficient bounded shell timeout; product deadlines are preserved.

Enter in the focused “Menu” is absorbed without opening the item and sending a draft; mouse and previous commands/shortcuts remain. After Esc Enter sends a message. The UI uses one common `keypress` renderer subscription; the order of callbacks, captured owner and `stopPropagation` is preserved, the new surface does not receive the event that opened it. Reopening checks the number of keyboard/resize listeners, production TUI and installed/compiled script checks the real native editor.

[Obsidian Menu Frame](../../assets/sidebar/obsidian-menu.png) · [Graphite](../../assets/sidebar/graphite-menu.png) · [Ember](../../assets/sidebar/ember-menu.png) · [Paper](../../assets/sidebar/paper-menu.png). Next to each PNG the actual renderer TXT/JSON is saved.

<a name="реальные-сценарии"></a>

## Real Scenarios

- `background-process.test.ts`: stdin EOF and exit 7, output pipes after leader exit, one process instance with detach, split secrets/OSC/UTF-8, atomic transfer of local/durable resources, real symlink/junction, TERM-ignoring child and Linux detached orphan with honest unknown.
- `background-runtime.ts`: default contributions and executor start batch, service with normal child and stream output, deduplicate commit, save exit/output; queue 8 and overflow; foreground promotion with spawn count 1, old deadline and safe old abort. Owned P2.1 copy starts from committed base; origin file tools continue, common Git/shell and apply/remove get busy; subsequent apply saves HEAD/index/unrelated dirty bytes. Two independent projects work in parallel; closing one real tab stops its process and saves the server of the other. Fault adapter breaks the running entry after a real spawn: the process stops, the result shows failed, resources are released after cleanup. A separate terminal checkpoint failure of a real terminated process maintains a fence to explicit recovery by private cleanup proof; two recovery calls receive one revision.
- `subagents-runtime.ts`: real parent → two coding child model/tool loops via controlled HTTP adapter, real Git/files/stores; each child runs a bounded batch in its own copy. Root saves child attribution, real outcomes and accounting; child terminal waits for cleanup, copy apply after it goes through the usual conflicts.
- `tui-background.ts`: ordinary `runOpenTuiAgent`, real service command and native renderer. Busy main continues model request; `/tasks`, window/logs/local search/resize/selected stop does not create model requests. Ctrl+C when reading does not cancel main, closing viewer does not stop. The follow pause leaves the old lines in place and shows the new ones; a real mouse action “To background” saves the card and one launch. HTTP adapters are controlled, process and UI are real.
- `background-crash.ts`: the actual individual application process is terminated by SIGKILL; ordinary CLI reads Session and saved output. The command is not repeated; the original PID does not connect and is not killed, durable resources remain busy, recovery without private proof is rejected.
- `background-cli.ts`: ordinary package and compiled CLI run the real exit 7 command in the path with Cyrillic and double spaces, read retained output/status after resume without replay/model; Plan rejects start. `command-packaging.ts` checks the installed bundle and compiled native TUI through the same backend.

<a name="проверки-и-пределы-доказательства"></a>

## Tests and limits of evidence

Local platform - Linux x64, Bun 1.4.2, OpenTUI 0.5.12; checks completed 12.10.2026.

| Check | Actual result |
| --- | --- |
| `bun run typecheck` | Successfully |
| `bun test` in final CI | Linux: 1137 passed / 3 skipped / 0 failed, 10344 assertions; macOS: 1137 / 3 / 0, 10351; Windows: 1139 / 1 / 0, 10362. 1140 tests, 131 files |
| Latest process/runtime/extension regressions locally | 37 passed, 214 assertions; real processes, stores, promotion snapshot barrier, stale approval and recovery |
| Native states/list/listeners | 8 passed, 233 assertions; maximum 64 mounted task rows, resize listeners do not grow after 12 reopenings |
| Production TUI captures | 8 successful runs: four themes × Unicode/ASCII; separate real mouse promotion |
| `bun run lint` | No errors; 171 warnings, 15 infos |
| `bun run eval --category all` | 14 out of 14 scenarios successful |
| `bun run build`, `bun run compile` | Successfully |
| `command-packaging.ts` | Successful: installed npm, compiled native TUI, previous LSP/worktrees/subagents/`/btw` |
| Bundle and compiled `background-cli.ts` | Success: exit 7, retained output/resume, no replay/model, Plan refusal, retaining command spaces |

Local Linux skips the existing Unicode exchange test through the system clipboard and two real CMD/Python tests designed for the Windows runner. The full set includes stopping on save error immediately after spawn, saving spaces in `/tasks start`, dialect hints, lack of Enter activation in the menu and a general keyboard dispatcher. The subsequent ordinary production TUI and installed/compiled run passed; after merging keyboard subscriptions `MaxListenersExceededWarning` in the final ordinary TUI was not found. React warnings `act` apply to test streaming frames. Lint retains `noNonNullAssertion` warnings and existing diagnostic notes; This is not a check with zero warnings.

Intentional daemon escape and OS restrictions are not declared universally cleared; unknown saves recovery block. Linux uses process group and subreaper; ordinary descendants and fast exit leader are tested by real processes in the macOS/Windows matrix. CPU/RAM quotas, PTY/stdin, daemon/reconnect, auto restart and HTTP readiness probe are not implemented. Windows/macOS confirmed by remote CI; the local platform remains Linux. Recovery metadata is not proof of the absence of descendants and does not allow killing the recovered PID. After a crash or unknown escape without confirmation from the original backend, there is no automatic removal of fencing and no universal release button.

<a name="кадры-интерфейса"></a>

## Interface Frames

Frames received by production `runOpenTuiAgent` via `captureCharFrame` and `captureSpans`; PNG exported from actual spans by script `scripts/render-terminal-captures.py`. Browser/imagegen mockups are not used. Matrix: 160×50, 120×40, 80×24, 40×12, 24×8; themes Obsidian/Graphite/Ember/Paper, Unicode and ASCII, long Russian title with wide characters.

[The full matrix TXT / JSON / PNG](../../assets/background-tasks/README.md) contains 114 frames, three files per frame. `ordinary-tui` shows the real production process flow; `state-projection` separately checks the running/queued/approval/failed/cleanup_unknown mapping and the mounted rows limit on the controlled DTO. It doesn't prove running 256 processes.

Manually scanned the PNG Obsidian list, Graphite logs with a follow pause, the cleanup_unknown state in Ember and the small Paper 24×8: text and actions are available, the footer does not overlap the body. Additional tests check open/stop/back on each size.

![Background tasks window](../../assets/background-tasks/obsidian-unicode-ordinary-tui-120x40-background-popup.png)

![The old pin remains in place](../../assets/background-tasks/graphite-unicode-ordinary-tui-120x40-background-follow-paused.png)

<a name="воспроизведение"></a>

## Playback

```bash
bun run typecheck
bun test
bun run lint
bun run eval --category all
bun run build
bun run compile
bun tests/fixtures/command-packaging.ts
bun tests/fixtures/background-cli.ts ./dist/chisel
CHISEL_CAPTURE_DIR=/absolute/captures CHISEL_CAPTURE_UNICODE=1 bun tests/fixtures/tui-background.ts
CHISEL_CAPTURE_DIR=/absolute/captures CHISEL_CAPTURE_PROMOTION=1 bun tests/fixtures/tui-background.ts
CHISEL_BACKGROUND_STATE_CAPTURES=/absolute/captures bun test tests/unit/opentui-background.test.tsx
python3 scripts/render-terminal-captures.py /absolute/captures
```

Topical reference and architecture return to table of contents; interactive/configuration/permissions/sessions/worktrees/subagents/CLI contain short links to workflow and restrictions. The user help indicates the available version of 0.6.23 and the published edition; actual CI and Release results are given in the report status.
