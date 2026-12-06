<a name="искра-и-состояния-активного-запроса"></a>

# Spark and active request states

[Materials for participants](../README.md) · [Themes and animations](../../themes.md) · [Architecture](../../architecture/interface-motion.md)

The October 25, 2026 implementation replaces the activity bar with proprietary spark brackets and is included in [CLI 0.6.41](release-0.6.41.md). The results of the implementation phase are saved below; published by CLI 0.6.40 retains its interface.

<a name="движение-и-смысл"></a>

## Movement and meaning

The five-character sign retains its width, with a spark moving between the brackets and a soft wave of color running across the signature. When you start the tool, the orbit gathers in the center and its icon appears. The transition takes 180 ms, the wait cycle is 1400 ms, and the quieter response is 2200 ms. This is the timing of the animation clock, not the FPS measurement of the physical terminal.

| Real action | Signature |
| --- | --- |
| Model request / response received | I think / I answer |
| Read file, directory, result | Reading files |
| File search, grep, Web Search, navigation LSP | looking for |
| Write, change, delete a file | Editing files |
| Diagnostics of the built-in LSP | Checking the code |
| Git status/diff | Checking Git |
| Web Fetch / Download | Reading the page / Downloading a file |
| Shell | I'm executing the command |
| Unknown tool, MCP, third party extension | Executing the tool |

Signatures are determined by runtime events and the trusted `ToolSource`. A shell command with tests is not declared as a code test by guessing. The states of individual calls are counted by ID: multiple readings store the icon and counter, mixed readings show the number of actions. Ending one call does not hide the ongoing one.

When confirmed, a static yellow sign appears, when the request is rejected, a red sign appears, and when canceled, a muted stop status appears. “Minimum” mode leaves a static icon and signature. The timer is fixed on the right; in a narrow window, signatures are reduced; in the smallest window, status takes precedence over time. Completion of the request passes the space to the normal summary line with the actual duration.

Frames update only the native text buffer. They do not change the controller snapshot, model history, editor and transcript. The general clock task is released on pause, reduced, error, cancel, and unmount; elapsed in a static state is updated locally once per second. Motion customization, themes, and input control use existing mechanisms.

<a name="настоящий-opentui"></a>

## Real OpenTUI

GIF are collected from 22 consecutive snapshots of a line in a running application. The first 16 frames show movement; followed by actual parallel calls, read, search, edit, command and stream response. Capture intervals have been retained with the existing exporter limit of 30–1000 ms. This is a sample of script frames, not a recording of every frame of the transition.

Obsidian:

![Spark and real action in Obsidian](../../assets/request-activity/obsidian-spark.gif)

Paper:

![Spark and real action in Paper](../../assets/request-activity/paper-spark.gif)

Reading a file in full window:

![Real Obsidian interface while reading](../../assets/request-activity/obsidian-reading.png)

Editing in light theme:

![Real Paper interface while recording](../../assets/request-activity/paper-editing.png)

[Original captures and playback](../../assets/request-activity/README.md) contain JSON colors, TXT frames and the source of each cut line. Temporary paths and text only apply to the isolated fixture.

<a name="проверки"></a>

## Checks

Locally on Linux, Bun 1.4.4:

- `typecheck` and `lint` passed; lint retains 401 existing warnings and 58 information notes.
- Quick profile: 446 pass, 0 fail, 47 files, 3.09 sec. The new pure projection does not start the servers and renderer.
- Six test files affected: 23 pass, 0 fail, 202 assertions, 6.04 sec. Concurrent calls, permissions, changing tabs, error recovery, undoing, native colors of both themes, line/snapshot stability, narrow sizes and releasing clock with unmount have been tested.
- Production fixture took place in Obsidian and Paper; JS/SDK build and compiled version of the same passed fixture. Uses real SDK, executor, read, grep, confirmed write and shell. The extension's Observer holds in progress calls to capture without replacing events or results. The local endpoint performs the five specified model turns; menus do not add queries.

In `tui-agent-navigation.test.ts`, the external time limit was fixed: the child process already had a hard deadline of 15 s, and the Bun wrapper completed in the standard 5 s when launched together. Now it gives 17 seconds to execute and transmit the result; deadline of the child process and all concurrency and cancellation checks are preserved. The straight fixture and all affected kit have passed.

The full source set was not re-run locally; it was executed by CI once on Linux.

<a name="итоговая-ci"></a>

## Final CI

[Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/40171937940) and [Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/40171933918) passed on source `95b4e36ccf94b9e8411ef179bd8e8826af1ba7a6`, Bun 1.4.2. All jobs completed successfully on the first try.

| Job | Result | Job time |
| --- | --- | --- |
| Full source, Linux | 1373 pass, 3 skip, 0 fail; 1376 tests in 177 files in 351.69 s; typecheck, lint, eval and additional source UI-fixtures passed | 412 s |
| Native Linux | Installed SDK/runtime, compiled CLI and UI, including the new status script, passed | 169 s |
| Native macOS | Platform set: 361 pass, 3 skip, 0 fail in 135.38 s; installed/compiled smoke and new UI script passed | 334 s |
| Native Windows | Platform set: 363 pass, 1 skip, 0 fail in 380.00 s; real update EXE, installed/compiled smoke and new UI script have passed | 830 s |

From the creation of the workflow to the last job, 833 s (13 min 53 s) passed, the sum of jobs was 1745 s (29 min 5 s runner time). These durations relate to checks, not interface speed. Subsequently committing this result changes only the report; the product code remains verified by source.

The full source set is made on Linux. Windows and macOS received platform tests and installed/compiled smoke; The animation production script in CI uses Obsidian. Paper separately went through local production fixture and native unit tests of both themes on Linux. On Linux, the system clipboard without a desktop session and two Windows-only scripts CMD/Python are skipped; on macOS - detached orphan and two Windows-only scripts; on Windows - detached orphan. The speed of the physical terminal, SSH and hardware clipboard is not measured by the new script. At this stage, the release and tags have not yet been created; subsequent publication is described in [report CLI 0.6.41](release-0.6.41.md).
