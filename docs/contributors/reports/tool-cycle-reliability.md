<a name="устойчивость-цикла-инструментов"></a>

# Tool cycle stability

[Materials for participants](../README.md) · [Runtime architecture](../../architecture/runtime.md) · [Problem solving](../../troubleshooting.md)

Diagnostics 2026-11-03, initial version `b189290` in main. Changes to menu keybindings and version 0.6.49 saved; the issue within the assignment is not published. The user description indicates repeated failures of GitHub, worktree and shell on different OSes, but does not provide the log, model and first text of the error. The tests below identify specific client defects without declaring them to be the cause of every failure observed.

<a name="подтверждённые-дефекты"></a>

## Confirmed defects

New checks `provider-tool-recovery.test.ts` before fix: 6 pass, 5 fail. The first case passes the normal call `run_shell` through the real OpenAI SDK, the others test the loop `AgentRuntime` with the real ToolExecutor.

| Scenario | Before correction | Current behavior |
| --- | --- | --- |
| Optional fields shell are null, timeout is a string, background is `"false"` | `INVALID_TOOL_INPUT`, the process did not start | The representation is given according to the diagram, the process is performed once; the original call and information about the corrected fields are preserved |
| `run_shell` without command | Invalid arguments bypassed protection in prepare; 100 requests | After three failures - a warning; repeating already blocked calls stops the loop |
| Defunct `search_files` | The handler lookup error bypassed the same protection; 100 requests | Same limit applies, without redirection to another tool |
| Null targetWorktreeId | Zod error repeated up to 100 requests | UUID is still rejected; replay is limited, the current project is not selected silently |
| Comment and write_file, then empty response | The task was incorrectly considered completed according to an old comment | One text summary request; the recording is not repeated |

`shellGuidance` also found missing tool names `search_files/list_directory`; replaced by the actually advertised `grep/glob/list_dir`. Basic instructions now explain how to work locally and the absence of a mandatory GitHub/worktree at the start. These are model instructions, and not a ban on working with remote sources that the user needs.

<a name="решение-в-существующей-архитектуре"></a>

## Solution in existing architecture

Normalization is in the common ToolExecutor, before the previous parser/prepare/permissions; UI and provider drivers do not execute the corrected calls themselves. Only the unambiguous representations of known fields are changed. Correcting UUID/names, substituting required values, rewriting the shell, removing unknown parameters, or executing an incomplete provider stream are not supported. Composite and reference schemas remain with the original validator. Policies Plan, permissions, path and ownership, revisions and cancellation are preserved.

Duplicate checking now works before lookup/parser; `AgentRuntime` leaves the model the opportunity to correct the call after a warning. Two completely blocked batches in a row complete the request after the checkpoint. Another result resets the counter; The absence of a general limit for assistant steps does not mean endless repetition of already blocked calls. The original fingerprint and the call ID cache preserve the prohibition of the repeated effect.

Completion is checked against the current assistant message. Streaming text remains a temporal projection; a successful full response determines the outcome, including with middleware and an adapter without text deltas.

<a name="сравнение-с-opencode"></a>

## Comparison with OpenCode

A separate limit `TOOL_FAILURE_LIMIT` stops eight consecutive batches with only errors. It does not depend on a fingerprint match: changing a non-existent GitHub tool to worktree/shell does not create an infinite loop. Regular and child request checks save the file created before failures; An additional script confirms that the counter is reset after a successful read. A project error remains an error; an action that has already been performed is not repeated.

Snapshot OpenCode `3ba597f7769e19cc3b5f67e3d6667e7b6318f6a3` studied:

- [ToolInputRepairPlugin](https://github.com/anomalyco/opencode/blob/3ba597f7769e19cc3b5f67e3d6667e7b6318f6a3/packages/core/src/plugin/tool-input-repair.ts) brings the representation according to the schema before validation. In ChiselCode, a narrower set is chosen without name aliases, removal of unknown fields, unpacking of string objects and scalar → array.
- [ToolRuntime](https://github.com/anomalyco/opencode/blob/3ba597f7769e19cc3b5f67e3d6667e7b6318f6a3/packages/ai/src/tool-runtime.ts) returns an unsuccessful model call as tool result. ChiselCode retains its durable invocation, scheduler and resolutions.
- [SessionRunnerLLM](https://github.com/anomalyco/opencode/blob/3ba597f7769e19cc3b5f67e3d6667e7b6318f6a3/packages/core/src/session/runner/llm.ts) separates step and retries, limits recovery, and handles incomplete calls separately. Its Effect/DB/threading execution does not carry over to ChiselCode; The full terminal response is checked before the tools are executed.

<a name="проверки-и-ограничения"></a>

## Checks and restrictions

Checks are performed on Linux x64, Bun 1.4.2, Node.js 24.19.0. A spot set of real shell/worktree/runtime passed: 72 pass, 2 Windows-only skip, 0 fail in eight files. Middleware and background runtime were tested separately: 30 pass, 0 fail in four files. The sets intersect and do not add up.

After padding the limit of various errors executed:

| Check | Result |
| --- | --- |
| `bun test tests/unit/provider-tool-recovery.test.ts` | 15 pass, 0 fail; SDK/shell, one execution, fix after warning, different foreground/child failures and reset after success |
| `bun tests/fixtures/background-runtime.ts` | Successful; the first real background call uses a string boolean and optional nulls; real exit 7, resource fence, dedup, descendants and promotion are preserved |
| `bun run test:fast` | 495 pass, 0 fail, 51 files |
| `bun run typecheck` | Successfully |
| `bun run lint` | Exit 0; 418 warnings and 58 infos, checks were not disabled |
| `bun run build`, `bun run compile` | Successful; CLI/SDK and Linux executable |
| `manifest-cli` with JS CLI and local npm tarball installed | Both are successful: real local HTTP provider → tool → model → persisted checkpoint |
| `manifest-cli --malformed-stream` with compiled CLI | Typed failure, no instrument execution/repetition; reason saved |
| JS version CLI and compiled CLI | 0.6.49; no new publication |
| `bun run docs:check` | 137 pages, 1544 local links, 0 errors |

In `worktrees-runtime`, a check for creating a real copy with an optional null ref has been added; mandatory null ID and fictitious ID do not give the right to delete a copy. The original bytes of the files are checked. The initial set saves ownership, dirty/ignored, stale fingerprints, approval, cancellation and crash recovery. `provider-tool-recovery` additionally checks for call correction after a warning and a single shell launch when the same ID is repeated.

Windows/macOS and live API custom provider did not start locally. The Platform subset is supplemented with the affected tests, but the presence of a test in the workflow does not in itself confirm its successful execution. The fix does not fix actual project command errors, faulty API, or unavailable external service; they must be distinguished from corrected orchestration errors.

<a name="native-validation-и-сохранение-menu-keybindings"></a>

## Native validation and saving menu keybindings

Source `24fd853` hosted [Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/41618903858), Docs, Linux native smoke and LSP lifecycle on Windows/macOS. [First full Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/41618903809) not green: Linux - 1503 pass, 3 skip, 3 fail; macOS - 462 pass, 3 skip, 1 fail; Windows - 462 pass, 1 skip, 3 fail. New checks for arguments, error limits, recovery, and real worktree were carried out on all three OSes.

Three UI checks reproduced the old expectations from the already unsuccessful [ original main `b189290`](https://github.com/TheAsrada/ChiselCode/actions/runs/41595216148): a tab marker was expected before moving to the Tab bar, a menu search was expected without re-entering after Esc in the chat, both topic buttons were expected at the same time in a compact action bar. Only tests/fixtures have been fixed: standard focus transitions and named action selection have been added. Production UI and menu keybindings did not change; all previous checks for selecting/saving/deselecting theme, size, draft and lack of inference are retained. Full three affected files locally: 19 pass, 0 fail; typecheck is successful.

In the first Windows run, two helper scripts also did not complete within the prescribed deadline: the large context remained running after 40 s, the parent fixture remained running after 28.5 s. Errors are not hidden by increasing timeouts or skip; the next test should confirm whether the failure was temporary. The result is not declared successful until the actual run.

<a name="реальный-onekey-api"></a>

## Real OneKey API

On a separate request from the owner, `https://api.onekey-ai.lol/v1`, model `deepseek-flash`, was tested. `/models` returned 9 models without prices. Flash selected; the cost is not calculated based on the model name. Harness restrictions: no more than 8 HTTP attempts, 400000 bytes of total request bodies and 1536 output tokens per request in each process launch. Actually, 19 generation requests were executed in three bounded processes; the key was used only in memory, not passed to the model, shell commands, sources or report.

The real OpenAI SDK → enterprise transport → AgentRuntime → regular app ToolExecutor and default extensions was checked: the source directory is 44 tools, after non-Git filtering - 34. Files, Git and processes are real, in isolated temporary projects. Only editing the test `sum.cjs`, creating a test copy and previously known commands are allowed; The harness rejects unnecessary shell commands. This is the real API and core, but not a test of an arbitrary user project or all service models.

| Launch | Result |
| --- | --- |
| Local edit, retries=0 to observe the first answer | 2 HTTP 200: reading and editing successfully. The next request is HTTP 503 `DeepseekException: Service is too busy`; the tools have already completed, the file has been saved, the independent test has passed |
| Worktree, retries=0 | This copy has been created; shell with its ID and cwd of the original project is rejected along path boundaries. The model removed cwd, the command ended with code 0 and `WORKTREE_CHECK_OK`; origin and dirty menu file are preserved. The extra test command is rejected by the narrow resolver harness. Before the final response, the total limit of 8 HTTP process attempts was triggered - this is a test limitation, and not a proven network gateway error |
| Repeat a local task with standard ones SDK retries=2 | 6 HTTP 200; read → edit → `run_shell bun check.cjs`, exit 0, `SUM_CHECK_OK` → total `completed`. The control files have not changed; success re-confirmed by separate process |
| Local task after hiding unavailable Git features | 5 HTTP 200; the model received 34 tools instead of the previous 44. Successful read/list → edit → shell → `completed`, no Git/worktree calls, no tool errors; control files were saved and a separate check gave exit 0 |

In the last run, the model additionally requested `git_diff(scope=all)` in the non-Git folder and received `WORKTREE_GIT_ERROR`. This confirmed another client diagnostic defect. Now the usual lack of repository is a separate result of reading from `details.git.available=false`; a real commit without a repository remains an error. The real Git test separately checks the damaged `.git`: its failure is not hidden and is not declared as the absence of a repository. `cwd` in JSON Schema shell now explains the path base for targetWorktreeId; an erroneous absolute origin path is not silently replaced.

A successful retry does not undo a committed HTTP 503. Observation does not prove service health over time and does not confirm zero cost of requests. Live usage of successful responses: a total of 195185 input and 2209 output tokens, including overlapping cached input; The failed request data might not contain usage. These values ​​are not used as an invoice.

After fixing the Git state, the full `tools`, `agent-mode`, `worktrees-runtime` passed locally: 40 pass, 0 fail. The quick profile is repeated with a new change: 495 pass, 0 fail. Typecheck, lint (418 warnings / 58 infos, exit 0), CLI/SDK build, compile and the real compiled model → tool → model smoke are successful. Checking corrupted `.git` and commit failure remains a separate assertion, and not just checking the message text.

After a separate clarification from the owner, filtering of Git capabilities was added, and not just call diagnostics. Unit checks cover non-Git/parent marker/worktree file and dynamic init/remove without disabling the external GitHub extension. The real `background-runtime` confirms blocking the hidden call, saving the shell and returning Git after `git init` in the same runtime. Point capability/recovery/extensions/CLI: 42 pass, 0 fail; fast profile - 497 pass, 0 fail in 52 files. Source, installed npm and compiled `manifest-cli` confirmed the absence of Git schemas in the non-Git request and the complete model → tool → model cycle.

An additional local run of app/LSP/subagents initially gave 14 pass / 5 fail due to unprepared external LSP dependencies. After `bun scripts/prepare-lsp-tests.ts`, all affected `lsp-runtime.test.ts` passed: 13 pass, 0 fail; checks were not missed. On source `2bbfa62` [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/41621398986) completed with successful full source and native smoke of all three OSes, but one Windows LSP status-fixture expired by its default deadline of 5 s. This run is not declared completely green; production deadlines and assertions have not changed.

<a name="итоговая-проверка"></a>

## Final check

Verified code source - `8e460a4dcc921f4f135230aaf5861222a72639d0`. [Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/41623834408), [Docs](https://github.com/TheAsrada/ChiselCode/actions/runs/41623834338) and all six jobs [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/41623834711) completed successfully. The subsequent modification of this report contains only the actual results, without changing the code.

| Checking the final source | Result |
| --- | --- |
| Quick profile | 497 pass, 0 fail, 52 files |
| Full Linux source | 1509 pass, 3 platform skips, 0 fail; 191 files, 331.74 s |
| Windows platform subset | 468 pass, 1 platform skip, 0 fail; 58 files, 335.88 s |
| macOS platform subset | 466 pass, 3 platform skip, 0 fail; 58 files, 172.06 s |
| Installed/compiled native smoke | Linux, Windows and macOS - successful, including actual execution of tools, packages and UI |
| LSP lifecycle and installed/compiled menu | Windows and macOS are successful |
| Typecheck, CLI/SDK build, lint | Successful; lint - 416 warnings / 58 infos, checks were not disabled |
| Offline runtime eval and additional source UI-fixtures | Successful in full source job |

The numbers of intersecting sets are not summed. The duration of the source/platform subset is the time of tests from the logs, and not the general wait for workflow and not runner minutes. The previous failures above are retained; timeouts and assertions did not change for the sake of the final result. The checks reflect CI runners, not all possible user OSes and configurations. The release and new version were not published as part of the assignment.
