<a name="chiselcode-и-codex-cli-на-omarchy"></a>

# ChiselCode and Codex CLI on Omarchy

[Materials for participants](../../contributors/README.md)

**COMPLETE** · 48/48 starts · 24/24 comparable pairs.

Model `gpt-6.2-sol`, reasoning effort `high`. Both CLI use ChatGPT from the same account or workspace. The runner checks the model and effort against local client metadata.

| Parameter | Meaning |
| --- | --- |
| Start of measured runs, UTC | `2026-11-26T13:41:21.693136+00:00` |
| Completing the runner, UTC | `2026-11-26T14:27:36.267137+00:00` |
| Runner's full working time | 47 min 8 s, including preflight and evaluation |
| Platform | Omarchy 4.5.0 · Linux 7.2.15-1-omarchy · x86_64 |
| Python / Git / bubblewrap | 3.14.8 / git version 2.56.0 / bubblewrap 0.13.1 |
| ChiselCode | `0.6.58` · [`7cadfdb9abcc4b6ba2002f4cf3212fe279f606bc`](https://github.com/TheAsrada/ChiselCode/tree/7cadfdb9abcc4b6ba2002f4cf3212fe279f606bc) |
| Codex CLI | `codex-cli 0.166.0` · [`6ff1e1ca3b30fc8b914720681fcf5fe62e95f856`](https://github.com/openai/codex/tree/6ff1e1ca3b30fc8b914720681fcf5fe62e95f856) |
| Protocol | 3 repetitions · seed 6212 · 720 s per attempt |
| SHA-256 set | `7eb20cfa8037ac451d22f01f4c623980bf8a884cbde8adaad6069a70b98aacf0` |

SHA-256 of both installed executables matched the binaries from the published Linux x86_64 packages. [ChiselCode v0.6.58](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.58) · [Codex CLI rust-v0.166.0](https://github.com/openai/codex/releases/tag/rust-v0.166.0)

<a name="результаты"></a>

## Results

The share of solved attempts was **22/24 (91.7%)** for ChiselCode and **24/24 (100%)** for Codex CLI. For all working copies, the evaluator scored **224/240 (93.3%)** closed checks for ChiselCode and **240/240 (100%)** for Codex CLI.

Each line shows closed tests, solved attempts and the total time CLI for three repetitions. An attempt is considered resolved if the session ends on the specified model and effort, the original public tests are saved and passing, and the evaluator has accepted all 10 closed cases. Points and times include two incomplete ChiselCode attempts. [Attempt results](RESULTS.json) · [Evaluation rules](tests/README.md#задачи)

| Test | ChiselCode | Codex CLI |
| --- | ---: | ---: |
| `alerts` | 30/30 · 3/3 solved · 138.3 sec | 30/30 · 3/3 solved · 164.4 sec |
| `batches` | 22/30 · 2/3 solved · 105.7 sec | 30/30 · 3/3 solved · 118.8 sec |
| `cursor` | 30/30 · 3/3 solved · 152.9 sec | 30/30 · 3/3 solved · 138.7 sec |
| `jobs` | 22/30 · 2/3 solved · 118.5 sec | 30/30 · 3/3 solved · 138.4 sec |
| `layers` | 30/30 · 3/3 solved · 205.8 sec | 30/30 · 3/3 solved · 215.2 sec |
| `ledger` | 30/30 · 3/3 solved · 234.4 sec | 30/30 · 3/3 solved · 367.1 sec |
| `occupancy` | 30/30 · 3/3 solved · 146.6 sec | 30/30 · 3/3 solved · 113.5 sec |
| `replay` | 30/30 · 3/3 solved · 194.7 sec | 30/30 · 3/3 solved · 200.7 sec |
| **Total** | **224/240 · 22/24 solved · 21 min 37 sec** | **240/240 · 24/24 solved · 24 min 17 sec** |

Both CLI passed **220/220** closed inspections in 22 pairs with two completed sessions. The original public tests have been saved and have passed the evaluator's review in all 48 attempts. The difference between ChiselCode and Codex CLI amounted to **−8.33 p.p.** in terms of the share of solved attempts and **−6.67 p.p.** in terms of the score of closed checks. The descriptive 95% bootstrap interval for the share of solved ones is from −20.83 to 0 p.p. with equal weight of eight problems.

The median time of solved attempts was 51.225 s for ChiselCode (22) and 49.759 s for Codex CLI (24). In 22 overall successful pairs, the median difference of **within the pair** (ChiselCode − Codex CLI) was **+3.06 with**. ChiselCode was faster in 8 pairs, Codex CLI - in 14.

<a name="инструменты-и-токены"></a>

### Tools and tokens

The table shows the totals for three attempts for each task, including the saved counters of two incomplete ChiselCode sessions.

| Test | ChiselCode calls | ChiselCode Errors | Codex calls CLI | Codex errors CLI | ChiselCode Entry/Exit Tokens | Codex Entry/Exit Tokens CLI |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `alerts` | 36 | 0 | 29 | 2 | 162 545 / 3 124 | 236 590 / 5 600 |
| `batches` | 27 | 0 | 27 | 2 | 120 131 / 2 029 | 246 146 / 3 437 |
| `cursor` | 37 | 0 | 33 | 1 | 156 024 / 3 699 | 265 492 / 4 533 |
| `jobs` | 31 | 0 | 33 | 3 | 125 222 / 2 295 | 260 363 / 4 057 |
| `layers` | 37 | 0 | 40 | 2 | 173 746 / 5 937 | 301 845 / 7 800 |
| `ledger` | 38 | 0 | 35 | 2 | 176 514 / 7 714 | 289 673 / 15 580 |
| `occupancy` | 37 | 0 | 28 | 2 | 146 818 / 3 308 | 205 109 / 3 558 |
| `replay` | 36 | 0 | 34 | 2 | 153 642 / 4 730 | 271 183 / 7 746 |
| **Total** | **279** | **0** | **259** | **16** | **1 214 642 / 32 836** | **2 076 401 / 52 311** |

**351 232** input tokens for ChiselCode and **1 549 056** for Codex CLI were read from the cache. This volume is already taken into account in the table. In the 22 overall successful pairs, the median cache share across attempts was 30.1% and 75.6%, and the median out-of-cache input tokens were 38,344.5 and 20,075.5, respectively.

The sources of tokens and the way calls are accounted for vary. The Codex CLI counter includes commands with a non-zero exit code. In the full run, 15 of 16 such events are associated with the search for the missing `AGENTS.md`. All 55 calls to `run_shell` in ChiselCode sessions are marked as successful. [Accounting scheme in the runner](tests/run.py)

<a name="наблюдения-и-причины-ошибок"></a>

## Observations and causes of errors

<a name="две-незавершённые-попытки-chiselcode"></a>

### Two incomplete ChiselCode attempts

| Attempt | Time CLI | Successful calls before failure | Working copy score |
| --- | ---: | ---: | ---: |
| [`r01/batches`](logs/r01/batches/chisel/session-01.json) | 8.513 s | 3 | 2/10 |
| [`r02/jobs`](logs/r02/jobs/chisel/session-01.json) | 18.436 s | 7 | 2/10 |

In both sessions, work stopped before the first edit with error `unavailable` and the message “ChatGPT did not complete the response.” The score of each working copy matched the score of the source code. The runner counted both attempts as `failed`. The exact cause of the error is unknown from the published logs.

<a name="как-интерпретировать"></a>

## How to interpret

- Time is measured from the start of the client call to the detection of the result and exit. The ChiselCode takes into account TUI, the effort selection and completion. The appraiser's inspection is not included in the client's duration.
- The requested model and effort are determined from the client metadata. Both ChiselCode uploads with status `failed` contain `gpt-6.2-sol` and `high`, while for these lines the runner stored `verified: false`. The server deployment of the model and the actual reasoning calculations on this data are unknown.
- The runner excludes recognized infrastructure failures and cancellations from pairwise comparisons. A task timeout is considered a failure. [Comparison rules](tests/report.py)
- These are authored tasks with local repositories, an open contract, and various evaluator inputs. The size of the set and the general language of Python limit conclusions about other projects.

<a name="воспроизведение-и-журналы"></a>

## Playback and logs

[Exact test suite, fixtures, evaluator and run commands](tests/README.md) [Attempt results](RESULTS.json)

Task contracts are available in the snapshot. [alerts](tests/tasks/alerts/TASK.md) · [batches](tests/tasks/batches/TASK.md) · [cursor](tests/tasks/cursor/TASK.md) · [jobs](tests/tasks/jobs/TASK.md) · [layers](tests/tasks/layers/TASK.md) · [ledger](tests/tasks/ledger/TASK.md) · [occupancy](tests/tasks/occupancy/TASK.md) · [replay](tests/tasks/replay/TASK.md)

From the `tests/` directory on a machine with the same versions of CLI, run the following commands.

```bash
python3 run.py selftest
python3 run.py run --out "runs/omarchy-$(date -u +%Y%m%dT%H%M%SZ)" \
  --chisel /usr/bin/chisel --codex "$(readlink -f "$(mise which codex)")"
```

The logs preserve the original order of events. Secrets, personal data, internal instructions and encrypted elements of the model are masked. All 50 session uploads, including control ones, 25 PTY ChiselCode logs and 25 stdout and stderr Codex CLI files were saved. PTY contains terminal control characters.

| Run | Client | Status | Magazines |
| --- | --- | --- | --- |
| Preflight | chisel | completed | [terminal.log](logs/preflight/chisel/terminal.log) · [session-01.json](logs/preflight/chisel/session-01.json) |
| Preflight | codex | completed | [stdout.jsonl](logs/preflight/codex/stdout.jsonl) · [stderr.log](logs/preflight/codex/stderr.log) · [session-01.jsonl](logs/preflight/codex/session-01.jsonl) |
| `r01/jobs` | codex | completed | [stdout.jsonl](logs/r01/jobs/codex/stdout.jsonl) · [stderr.log](logs/r01/jobs/codex/stderr.log) · [session-01.jsonl](logs/r01/jobs/codex/session-01.jsonl) |
| `r01/jobs` | chisel | completed | [terminal.log](logs/r01/jobs/chisel/terminal.log) · [session-01.json](logs/r01/jobs/chisel/session-01.json) |
| `r01/ledger` | chisel | completed | [terminal.log](logs/r01/ledger/chisel/terminal.log) · [session-01.json](logs/r01/ledger/chisel/session-01.json) |
| `r01/ledger` | codex | completed | [stdout.jsonl](logs/r01/ledger/codex/stdout.jsonl) · [stderr.log](logs/r01/ledger/codex/stderr.log) · [session-01.jsonl](logs/r01/ledger/codex/session-01.jsonl) |
| `r01/cursor` | chisel | completed | [terminal.log](logs/r01/cursor/chisel/terminal.log) · [session-01.json](logs/r01/cursor/chisel/session-01.json) |
| `r01/cursor` | codex | completed | [stdout.jsonl](logs/r01/cursor/codex/stdout.jsonl) · [stderr.log](logs/r01/cursor/codex/stderr.log) · [session-01.jsonl](logs/r01/cursor/codex/session-01.jsonl) |
| `r01/batches` | codex | completed | [stdout.jsonl](logs/r01/batches/codex/stdout.jsonl) · [stderr.log](logs/r01/batches/codex/stderr.log) · [session-01.jsonl](logs/r01/batches/codex/session-01.jsonl) |
| `r01/batches` | chisel | failed | [terminal.log](logs/r01/batches/chisel/terminal.log) · [session-01.json](logs/r01/batches/chisel/session-01.json) |
| `r01/replay` | chisel | completed | [terminal.log](logs/r01/replay/chisel/terminal.log) · [session-01.json](logs/r01/replay/chisel/session-01.json) |
| `r01/replay` | codex | completed | [stdout.jsonl](logs/r01/replay/codex/stdout.jsonl) · [stderr.log](logs/r01/replay/codex/stderr.log) · [session-01.jsonl](logs/r01/replay/codex/session-01.jsonl) |
| `r01/occupancy` | codex | completed | [stdout.jsonl](logs/r01/occupancy/codex/stdout.jsonl) · [stderr.log](logs/r01/occupancy/codex/stderr.log) · [session-01.jsonl](logs/r01/occupancy/codex/session-01.jsonl) |
| `r01/occupancy` | chisel | completed | [terminal.log](logs/r01/occupancy/chisel/terminal.log) · [session-01.json](logs/r01/occupancy/chisel/session-01.json) |
| `r01/layers` | codex | completed | [stdout.jsonl](logs/r01/layers/codex/stdout.jsonl) · [stderr.log](logs/r01/layers/codex/stderr.log) · [session-01.jsonl](logs/r01/layers/codex/session-01.jsonl) |
| `r01/layers` | chisel | completed | [terminal.log](logs/r01/layers/chisel/terminal.log) · [session-01.json](logs/r01/layers/chisel/session-01.json) |
| `r01/alerts` | chisel | completed | [terminal.log](logs/r01/alerts/chisel/terminal.log) · [session-01.json](logs/r01/alerts/chisel/session-01.json) |
| `r01/alerts` | codex | completed | [stdout.jsonl](logs/r01/alerts/codex/stdout.jsonl) · [stderr.log](logs/r01/alerts/codex/stderr.log) · [session-01.jsonl](logs/r01/alerts/codex/session-01.jsonl) |
| `r02/ledger` | codex | completed | [stdout.jsonl](logs/r02/ledger/codex/stdout.jsonl) · [stderr.log](logs/r02/ledger/codex/stderr.log) · [session-01.jsonl](logs/r02/ledger/codex/session-01.jsonl) |
| `r02/ledger` | chisel | completed | [terminal.log](logs/r02/ledger/chisel/terminal.log) · [session-01.json](logs/r02/ledger/chisel/session-01.json) |
| `r02/jobs` | chisel | failed | [terminal.log](logs/r02/jobs/chisel/terminal.log) · [session-01.json](logs/r02/jobs/chisel/session-01.json) |
| `r02/jobs` | codex | completed | [stdout.jsonl](logs/r02/jobs/codex/stdout.jsonl) · [stderr.log](logs/r02/jobs/codex/stderr.log) · [session-01.jsonl](logs/r02/jobs/codex/session-01.jsonl) |
| `r02/replay` | codex | completed | [stdout.jsonl](logs/r02/replay/codex/stdout.jsonl) · [stderr.log](logs/r02/replay/codex/stderr.log) · [session-01.jsonl](logs/r02/replay/codex/session-01.jsonl) |
| `r02/replay` | chisel | completed | [terminal.log](logs/r02/replay/chisel/terminal.log) · [session-01.json](logs/r02/replay/chisel/session-01.json) |
| `r02/batches` | chisel | completed | [terminal.log](logs/r02/batches/chisel/terminal.log) · [session-01.json](logs/r02/batches/chisel/session-01.json) |
| `r02/batches` | codex | completed | [stdout.jsonl](logs/r02/batches/codex/stdout.jsonl) · [stderr.log](logs/r02/batches/codex/stderr.log) · [session-01.jsonl](logs/r02/batches/codex/session-01.jsonl) |
| `r02/occupancy` | chisel | completed | [terminal.log](logs/r02/occupancy/chisel/terminal.log) · [session-01.json](logs/r02/occupancy/chisel/session-01.json) |
| `r02/occupancy` | codex | completed | [stdout.jsonl](logs/r02/occupancy/codex/stdout.jsonl) · [stderr.log](logs/r02/occupancy/codex/stderr.log) · [session-01.jsonl](logs/r02/occupancy/codex/session-01.jsonl) |
| `r02/alerts` | codex | completed | [stdout.jsonl](logs/r02/alerts/codex/stdout.jsonl) · [stderr.log](logs/r02/alerts/codex/stderr.log) · [session-01.jsonl](logs/r02/alerts/codex/session-01.jsonl) |
| `r02/alerts` | chisel | completed | [terminal.log](logs/r02/alerts/chisel/terminal.log) · [session-01.json](logs/r02/alerts/chisel/session-01.json) |
| `r02/cursor` | codex | completed | [stdout.jsonl](logs/r02/cursor/codex/stdout.jsonl) · [stderr.log](logs/r02/cursor/codex/stderr.log) · [session-01.jsonl](logs/r02/cursor/codex/session-01.jsonl) |
| `r02/cursor` | chisel | completed | [terminal.log](logs/r02/cursor/chisel/terminal.log) · [session-01.json](logs/r02/cursor/chisel/session-01.json) |
| `r02/layers` | chisel | completed | [terminal.log](logs/r02/layers/chisel/terminal.log) · [session-01.json](logs/r02/layers/chisel/session-01.json) |
| `r02/layers` | codex | completed | [stdout.jsonl](logs/r02/layers/codex/stdout.jsonl) · [stderr.log](logs/r02/layers/codex/stderr.log) · [session-01.jsonl](logs/r02/layers/codex/session-01.jsonl) |
| `r03/occupancy` | codex | completed | [stdout.jsonl](logs/r03/occupancy/codex/stdout.jsonl) · [stderr.log](logs/r03/occupancy/codex/stderr.log) · [session-01.jsonl](logs/r03/occupancy/codex/session-01.jsonl) |
| `r03/occupancy` | chisel | completed | [terminal.log](logs/r03/occupancy/chisel/terminal.log) · [session-01.json](logs/r03/occupancy/chisel/session-01.json) |
| `r03/ledger` | chisel | completed | [terminal.log](logs/r03/ledger/chisel/terminal.log) · [session-01.json](logs/r03/ledger/chisel/session-01.json) |
| `r03/ledger` | codex | completed | [stdout.jsonl](logs/r03/ledger/codex/stdout.jsonl) · [stderr.log](logs/r03/ledger/codex/stderr.log) · [session-01.jsonl](logs/r03/ledger/codex/session-01.jsonl) |
| `r03/layers` | codex | completed | [stdout.jsonl](logs/r03/layers/codex/stdout.jsonl) · [stderr.log](logs/r03/layers/codex/stderr.log) · [session-01.jsonl](logs/r03/layers/codex/session-01.jsonl) |
| `r03/layers` | chisel | completed | [terminal.log](logs/r03/layers/chisel/terminal.log) · [session-01.json](logs/r03/layers/chisel/session-01.json) |
| `r03/jobs` | codex | completed | [stdout.jsonl](logs/r03/jobs/codex/stdout.jsonl) · [stderr.log](logs/r03/jobs/codex/stderr.log) · [session-01.jsonl](logs/r03/jobs/codex/session-01.jsonl) |
| `r03/jobs` | chisel | completed | [terminal.log](logs/r03/jobs/chisel/terminal.log) · [session-01.json](logs/r03/jobs/chisel/session-01.json) |
| `r03/cursor` | chisel | completed | [terminal.log](logs/r03/cursor/chisel/terminal.log) · [session-01.json](logs/r03/cursor/chisel/session-01.json) |
| `r03/cursor` | codex | completed | [stdout.jsonl](logs/r03/cursor/codex/stdout.jsonl) · [stderr.log](logs/r03/cursor/codex/stderr.log) · [session-01.jsonl](logs/r03/cursor/codex/session-01.jsonl) |
| `r03/batches` | codex | completed | [stdout.jsonl](logs/r03/batches/codex/stdout.jsonl) · [stderr.log](logs/r03/batches/codex/stderr.log) · [session-01.jsonl](logs/r03/batches/codex/session-01.jsonl) |
| `r03/batches` | chisel | completed | [terminal.log](logs/r03/batches/chisel/terminal.log) · [session-01.json](logs/r03/batches/chisel/session-01.json) |
| `r03/replay` | chisel | completed | [terminal.log](logs/r03/replay/chisel/terminal.log) · [session-01.json](logs/r03/replay/chisel/session-01.json) |
| `r03/replay` | codex | completed | [stdout.jsonl](logs/r03/replay/codex/stdout.jsonl) · [stderr.log](logs/r03/replay/codex/stderr.log) · [session-01.jsonl](logs/r03/replay/codex/session-01.jsonl) |
| `r03/alerts` | chisel | completed | [terminal.log](logs/r03/alerts/chisel/terminal.log) · [session-01.json](logs/r03/alerts/chisel/session-01.json) |
| `r03/alerts` | codex | completed | [stdout.jsonl](logs/r03/alerts/codex/stdout.jsonl) · [stderr.log](logs/r03/alerts/codex/stderr.log) · [session-01.jsonl](logs/r03/alerts/codex/session-01.jsonl) |
