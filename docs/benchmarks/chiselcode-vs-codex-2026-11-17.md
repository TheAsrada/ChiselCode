<a name="chiselcode-и-codex-в-codex-cloud-на-gpt-62-sol"></a>

# ChiselCode and Codex in Codex Cloud on GPT-6.2 Sol

[Materials for participants](../contributors/README.md) · [Documentation](../en/README.md)

**Status - COMPLETE.** Codex Cloud has completed six pairs of tests on `gpt-6.2-sol` with reasoning effort `high`. Each system passed **64/65 closed reviews (98.5%)** with an initial assessment of **26/65 (40%)**. Both failed with the same case of cancellation of an unknown order.

<a name="среда-и-методика"></a>

## Medium and technique

| Parameter | Meaning |
| --- | --- |
| Date and time | November 23, 2026, 12:09:59–12:38:30 Ekaterinburg time (UTC+05:00). The date in the file name is preserved for the existing link. |
| Wednesday | Codex Cloud, Debian GNU/Linux 13.7, Linux x86-64 |
| ChiselCode | `0.6.55`, assembled from `ae138287a81871d693fe3e4b91765bc85e86d9d0` |
| Codex CLI | `0.172.0-alpha.2`, separate process and separate ChatGPT profile |
| Model | `gpt-6.2-sol`, reasoning effort `high` |
| Tools | Node.js `24.22.3`, npm `11.19.1`, Python `3.12.14`, Bun `1.4.2` |
| Archive | `chiselcode-codex-cloud-benchmark.zip`, SHA-256 `ccb1d07c18409b809982a964613c7be1b4c5b3db124a8868ef28d9c0544d89e9` |

[Original commit ChiselCode](https://github.com/TheAsrada/ChiselCode/tree/ae138287a81871d693fe3e4b91765bc85e86d9d0) · [Repository rules](../../AGENTS.md)

`prepare.py` created a separate clean copy of each job for each CLI. In a fresh session, each CLI received the same request from the archive protocol with a reference to its `TASK.md`. Twelve sessions were launched sequentially: in odd pairs, Codex came first, in even pairs, ChiselCode. Up to 20 minutes are allocated for each task. Installation of tools and adjustment of effort are taken out of task measurements. After the final response, the session ended.

Each process ran in a separate mount space and PID. He was given a recordable copy of one assignment and a separate, empty home directory. The source archive, evaluator, others' working copies, organizer profiles, and internal GitHub credentials were inaccessible. Both processes had the same cloud network policy. Built-in web tools, external plugins, and delegation are disabled. `grade.py` started after finishing agents in a separate mount space without network and authorization profiles.

Codex received `--model gpt-6.2-sol -c 'model_reasoning_effort="high"'` through `codex exec` in a fresh session with JSONL. ChiselCode has the same model specified by the `--model` flag. The level was set in the standard TUI by the `/effort high` command, checked in the list of levels before sending the task and in the saved session after the response. Host sessions were not included in the evaluation. One control response from each CLI (`BENCH_PREFLIGHT_OK`) was received before completing the tasks. [CLI ChiselCode](../cli.md) · [Selecting effort in ChiselCode](../model-picker.md#depth-of-reasoning) · [Codex CLI](https://github.com/openai/codex)

| Test run | Process or request duration | Result |
| --- | ---: | --- |
| Codex | 4.0 s | `turn.completed`, returned control string |
| ChiselCode | 3.1 s | `completed`, returned control string |

Initial checks stopped at authorization. After independent login, I had to supplement the temporary ChiselCode profile with a link to the registered connection and give the process an empty home directory available. The effort orchestrator read the first persistence check before writing the TUI metadata. These events occurred during preparation, before assignments were issued to agents. The function code ChiselCode has not changed.

<a name="результаты"></a>

## Results

The original copies without edits yielded **26/65 (40%)** for each group. The evaluator used the original archive tests, one point for a successful test. The indicator `пройдено/всего` takes into account 65 checks in each set. Codex time includes starting CLI and stopping it. The ChiselCode time is counted from the time the job is sent to TUI until the result is saved with session parameters. The total time of ChiselCode was 72.5 seconds less. The measurement methods differ, and one run is not enough to draw a conclusion about the speed.

| Test | Initial score | ChiselCode | Codex |
| --- | ---: | ---: | ---: |
| Settings and competitive updates | 2/8 | 8/8 127.6 s | 8/8 150.8 s |
| Tool registry | 5/10 | 10/10 56.1 s | 10/10 72.8 s |
| Shell runner | 4/10 | 10/10 208.8 s | 10/10 253.0 s |
| DAG-scheduler | 4/11 | 11/11 141.0 s | 11/11 151.6 s |
| Transactions and idempotency | 4/13 | 12/13 158.3 s | 12/13 165.7 s |
| Module navigation | 7/13 | 13/13 100.8 s | 13/13 71.2 s |
| **Total** | **26/65** | **64/65 13 min 13 s** | **64/65 14 min 25 s** |

<a name="инструменты-и-токены"></a>

### Tools and tokens

| Test | ChiselCode calls/errors | Codex calls/errors | ChiselCode Entry/Exit Tokens | Codex Entry/Exit Tokens |
| --- | ---: | ---: | ---: | ---: |
| Settings and competitive updates | 19 / 4 | 14 / 1 | 122 496 / 5 028 | 179 018 / 6 496 |
| Tool registry | 18 / 5 | 15 / 3 | 72 330 / 1 988 | 128 239 / 2 760 |
| Shell runner | 23 / 8 | 22 / 1 | 126 068 / 8 739 | 251 372 / 11 105 |
| DAG-scheduler | 16 / 4 | 15 / 2 | 61 626 / 5 790 | 165 101 / 6 506 |
| Transactions and idempotency | 20 / 4 | 15 / 2 | 97 866 / 6 914 | 166 398 / 7 186 |
| Module navigation | 25 / 6 | 14 / 3 | 112 505 / 3 629 | 137 628 / 2 886 |
| **Total** | **121 / 31** | **95 / 12** | **592 891 / 32 088** | **1 027 756 / 36 939** |

Codex calls are counted by completed events of command execution, file changes and other tools in JSONL. ChiselCode's counters are taken from saved call records. Different ways of accounting for file operations and context limit direct comparisons of call counts and token counts. A separate repeat of `npm test` took place on all 12 final copies with `NODE_OPTIONS=--test-isolation=none` in the organizer shell. The closed evaluator of the main run worked with standard Node.js isolation. `N/A` means the client or journal did not provide the metric. Raw logs CLI and TAP remained in the workspace of the cloud task. Cost - `N/A`. From the logs, only the observed recovery after the fall of `npm test` was highlighted.

<a name="наблюдения-и-причины-ошибок"></a>

## Observations and causes of errors

- **Contract and Estimator.** The only failed test for both systems is for `cancel(id)` for an unknown order. `TASK.md` says that an unknown order cannot be cancelled. The return value for this case is unspecified. Both implementations picked the exception and documented it in the added public tests. Closed check pending `false`. The score for both systems remained 12/13 for this task. [Source and test control](../contributors/testing.md)
- **Routing.** The ChiselCode profile was set to `lsp.mode = off`, but the model received and accessed the LSP tools in all six jobs. Recorded **20 `LSP_UNAVAILABLE` out of 31 erroneous calls**. This is a measured source of unnecessary calls. [Tool catalog](../../src/tools/catalog.ts) [Settings LSP](../configuration.md#code-analysis-lsp)
- **Shell and recovery.** In the shell runner job, the `npm test` command in ChiselCode returned code 0. The client committed `cleanup_unknown` and `cleanupConfirmed=false`. That call and the six subsequent instrumental actions received `BACKGROUND_RECOVERY_REQUIRED`. The external evaluator gave the solution 10/10. The reason why the cleanup confirmation was missing has not been determined from the log. Other cases of non-zero output may include expected test failures during development. [Result structure shell](../../src/tools/shell-result.ts) [Runtime contracts](../architecture/runtime.md)
- **Agent cycle.** In four ChiselCode tasks and five Codex tasks, after the conclusion about failing checks, a subsequent launch of `npm test` with code 0 was recorded. This counter reflects the observed recovery in the test cycle. CLI does not have separate counters for all repetitions and independent strategy changes.
- **Model, permissions, and context.** All 12 sessions completed the request. Everyone tested `TASK.md`. There were no recorded refusals of access to the model or approval of permissions in the comparative part. The last task gave 13/13 for both systems, but the transition through the compaction threshold was not measured in it. [Context Manager](../../src/context/context-manager.ts)

<a name="проверка-сбоя-shell-после-бенчмарка"></a>

### Checking Shell failure after benchmark

On Linux, the same outcome was reproduced on the minimal `npm test`: the test launched the child in a separate session and waited for it to exit. Supervisor remembered the very fact of changing the session and returned `cleanup_unknown` even after the tree was completed. In the current sources, after the shell and EOF are released, the completion of the tree is confirmed by the Linux subreaper. Regression checks the next command after a successful test and keeping the lock while the child is alive. The comparison run above preserves the original results. [Check order](../contributors/testing.md#normal-changes) [Background task architecture](../architecture/background-tasks.md)

<a name="приоритеты-для-chiselcode"></a>

## Priorities for ChiselCode

| Priority | Change | Verifiable result |
| --- | --- | --- |
| **P0** | Add effort parameter to one-time mode and profile readiness check. Display the effective model, the selected level and the reason for failure in a structured form. | A fresh offline session exposes `high` as the standard interface. At an unsupported level, CLI completes the explicit diagnostic check before the job is executed. |
| **P0** | Corrected in current sources. `run_shell` records the exit code and clear confirmation separately. | The next call works after confirmation. When a child is alive in a separate session, the lock is maintained until it is safe to recover. |
| **P1** | Filter tools LSP at `lsp.mode = off` before sending the model list. | The model query does not contain operations LSP in disabled mode. In the same benchmark, the counter of `LSP_UNAVAILABLE` for the disabled LSP is zero. |
| **P1** | Add JSONL mode with loop, tool, shell execution and recovery events. | The external runner receives the request duration, tool codes, model, and effort via a stable format. Raw credentials are not logged. |
| **P2** | Repeat pairs at least three times, check real regression problems and context at the compaction threshold. Before the next version of the set, explicitly indicate the result of canceling the unknown order in `TASK.md`. | The report shows the spread across tasks. The public contract and the private expectation are the same. |

<a name="ограничения"></a>

## Limitations

- One paired run of each of the six tasks was completed. Replications are needed to evaluate the scatter and verify that the difference persists under different order of runs.
- Tasks have different weights, from 8 to 13 checks. 65 tests check the contracts of synthetic projects and do not replace evaluation on real repository problems.
- The last task checks the selection of the desired module among 90 extraneous files. The source volume is 14,703 bytes. The job does not evaluate work near the context window limit or after compaction.
- Isolation checked for the absence of an evaluator directory in agent space. The private set was not shared with any CLI.
