<a name="интерфейс-chiselcode-исследование-opencode-и-реализация"></a>

# ChiselCode Interface: OpenCode Research and Implementation

[Contributor Content](../README.md) · [Themes and Animations](../../themes.md) · [Architecture](../../architecture/interface-motion.md) · [Source footage](../../assets/ui-design/README.md)

Changes were prepared after CLI 0.6.40 and included in [CLI 0.6.41](release-0.6.41.md). This is a modification of ChiselCode CLI; published 0.6.40 and the Desktop concept remain the same. Below are the studied OpenCode solutions, accepted ChiselCode solutions and the results of implementation phase checks; release tolerance is described separately.

<a name="что-изучено-в-opencode"></a>

## What's learned in OpenCode

Study pinned to [`anomalyco/opencode@17b79f4`](https://github.com/anomalyco/opencode/tree/17b79f4e0c16dcff200b0417567ed22aeb2d7166/packages/tui/src), October 24, 2026. The sources of home, prompt footer, dialog/select, animation, spinner renderable, fade/shimmer, scroll and theme v2 have been checked. Separately viewed [official screenshot from README](https://github.com/anomalyco/opencode/blob/17b79f4e0c16dcff200b0417567ed22aeb2d7166/packages/web/src/assets/lander/screenshot.png). The screenshot is an illustration of the project; experimental branches `new-designs` in the sources are not declared enabled for each user.

| Observation and primary source | Solution for ChiselCode |
| --- | --- |
| [Home](https://github.com/anomalyco/opencode/blob/17b79f4e0c16dcff200b0417567ed22aeb2d7166/packages/tui/src/routes/home.tsx): centered prompt with limited width, free space, separate footer | Coder Mini and central input retained; clear transitions to the model, history and settings appeared nearby |
| [Dialog](https://github.com/anomalyco/opencode/blob/17b79f4e0c16dcff200b0417567ed22aeb2d7166/packages/tui/src/ui/dialog.tsx): general container, padding, header, body and footer | Operating windows use common surfaces and a soft appearance; focus and buttons are immediately available |
| [Dialog select](https://github.com/anomalyco/opencode/blob/17b79f4e0c16dcff200b0417567ed22aeb2d7166/packages/tui/src/ui/dialog-select.tsx): search, groups, select and scroll | The ChiselCode menu has been searched by words and opened by Enter; existing commands and action owners are preserved |
| [Theme v2](https://github.com/anomalyco/opencode/blob/17b79f4e0c16dcff200b0417567ed22aeb2d7166/packages/tui/src/theme/assets/v2/opencode.json): base/raised surfaces, focused/hovered/selected, semantic feedback | Unified hover/selection and explicit home button use existing Palette, including light and external themes |
| [Animation](https://github.com/anomalyco/opencode/blob/17b79f4e0c16dcff200b0417567ed22aeb2d7166/packages/tui/src/ui/animation.ts): spring/tween, general list of tasks, disabling timer at rest | One clock per renderer, local subscriptions, final cubic transitions; editor and Markdown preserve identity |
| [Spinner renderable](https://github.com/anomalyco/opencode/blob/17b79f4e0c16dcff200b0417567ed22aeb2d7166/packages/tui/src/component/spinner-renderable.ts): limited indicator redraw and cleanup | Small tab indicators and query strings; a stationary marker is used to wait for permission |
| [Fade](https://github.com/anomalyco/opencode/blob/17b79f4e0c16dcff200b0417567ed22aeb2d7166/packages/tui/src/component/fade-in-text.tsx) and [shimmer](https://github.com/anomalyco/opencode/blob/17b79f4e0c16dcff200b0417567ed22aeb2d7166/packages/tui/src/component/shimmer-text.tsx): mask movement over text | Light bar in the active query line; message and input remain fully readable |
| [Sroll](https://github.com/anomalyco/opencode/blob/17b79f4e0c16dcff200b0417567ed22aeb2d7166/packages/tui/src/util/scroll.ts): standard acceleration and speed control | Limited native wheel acceleration; reduced leaves linear scrolling |

The installed [OpenTUI skill](https://github.com/msmps/opentui-skill) was used for React, animation, layout, keyboard and testing. API are checked against the installed OpenTUI 0.5.12. OpenCode's custom renderables code, branding and settings do not carry over to ChiselCode.

<a name="что-мешало-работе-и-что-изменено"></a>

## What hindered the work and what has changed

The menu required Space, although Enter usually opens the selected item; there was no search. Now the action opens Enter/Space, and `/` quickly finds the partition. Numbers entered into the search do not switch panel tabs. Repeated Enter does not go to the window that just opened and does not send the draft.

The heavy, identical frames of the composer and tabs competed with the content. Composer got a quieter top/left border and explicit dispatch; tabs - an active bottom line and a more convenient closing area. The regular reply now has a limited line length and indentation before the message. The menu uses the same interactive lines as other windows.

Previously, the query string only changed elapsed once per second. Now your work is visible through the activity bar and tab indicators. Short color transitions connect the highlighting and the appearance of windows. The settings screen has an instantly saved choice of smooth or minimal animations. On 24x8, input and permissions are placed, but Enter and exit settings remain signed.

<a name="настоящий-интерфейс"></a>

## Real interface

Before changes, CLI 0.6.40:

![Home before changes](../../assets/ui-design/obsidian-before-home-120x36.png)

After changes:

![New main Obsidian](../../assets/ui-design/obsidian-home-120x36.png)

![New main Paper](../../assets/ui-design/paper-home-120x36.png)

![Chat and panel](../../assets/ui-design/obsidian-chat-120x36.png)

![Search menu](../../assets/ui-design/paper-menu-search-120x36.png)

![Design settings](../../assets/ui-design/obsidian-appearance-120x36.png)

![Settings for 24×8](../../assets/ui-design/obsidian-appearance-24x8.png)

![Real frames of request activity](../../assets/ui-design/obsidian-motion.gif)

PNG exported from native `captureSpans`. GIF is assembled from 16 consecutive native frames with saved intervals; The original JSON are nearby. Before and after, different test configurations are used: in the new scenario, local `fixture-design` is selected, in the previous scenario the profile is not configured. This is a visual comparison and not a speed measurement. The PNG-export font may show emoji differently than the physical terminal; native text and Unicode cursor position are checked separately.

<a name="проверки-реализации"></a>

## Implementation checks

Local, Linux/Bun 1.4.4: speed dial 440 pass, 0 fail; typecheck, lint, build and compile are successful. Lint completed without errors: 401 warnings and 58 information messages. Target sets tested navigation (21 pass), settings and motion (29 pass), menu/messages/logic (23 pass); the sets intersect and do not add up. The remaining UI regressions are included in the full source CI.

The production scenario took place in Obsidian and Paper: regular app/runtime, real OpenAI SDK with local endpoint, saving settings, Unicode draft/cursor, resize main and settings 120×36 / 80×24 / 40×18 / 24×8, real changes in bar colors and indicator frames, model response and menu search. Switching screens does not create model queries.

Separately, we went through a compiled UI fixture, manifest smoke of a locally packaged npm package, and a production script of working copies with real Git, approval, isolated write, transfer, and secure deletion. Public permissions and lifecycle continue to be tested by existing scripts. The final Native CI and coverage boundaries are given below.

<a name="обратная-связь-первого-native-ci"></a>

## First Native CI Feedback

[First run](https://github.com/TheAsrada/ChiselCode/actions/runs/40123916227) checked source `6e80e401b89fe708281cb40176aa50f50f4e706f`: Linux native passed, full Linux source gave 1356 pass, 3 skip, 7 fail; macOS - 360 pass, 3 skip, 1 fail; Windows - 361 pass, 1 skip, 2 fail in the platform set.

Two production fixtures maintained the same expectation that Enter in the menu is inactive. They are updated to open the selected window with a draft saved, a running parent query, and no entry from one view. Five Linux checks found an extra empty line in the standalone `FormattedMessage`: the indentation was moved to the tape, standalone/streaming assertions were preserved. A separate Windows crash occurred when deleting a test folder (`EBUSY`) after disposal; To clean this folder, three standard retries are set with a delay of 50 ms, without changing runtime deadlines or lifecycle checks.

All 19 scans of the affected files passed locally after the fixes. Periodic indicators are additionally translated to native text buffer: the frame updates the small renderable, preserving React components and the editor.

<a name="обратная-связь-второго-native-ci"></a>

## Second Native CI Feedback

[The second run](https://github.com/TheAsrada/ChiselCode/actions/runs/40125136720) checked the source `c4d889938501174efe5eeb4de44d6042bc97e0fc`. Full Linux source passed: 1363 pass, 3 skip, 0 fail, 353.29 sec. Typecheck, lint and eval also passed. Native Linux and macOS passed, including compiled interface; the macOS platform set gave 361 pass, 3 skip, 0 fail in 149.24 s.

The Windows platform set passed: 363 pass, 1 skip, 0 fail in 378.50 seconds. Subsequent compiled checks passed to controls/media; workflow concurrency canceled the Windows job when the final run started during the worktree fixture. Design fixture was not running then, so this job is not considered a successful native result of Windows.

After the complete set, a separate step of the outer SDK detected a third former wait for an idle Enter in `tui-external-extensions.ts`. The script has been updated: Enter opens the selected extension without changing the file, Esc closes the window, Space reopens it. The approval, real post and undo, inaccessible source, redaction, small screen and draft checks are saved. All fixture and typecheck were done locally. This edit changes the test and menu description; the product code remains the same. The final Native run checks the corrected script along with the rest of the required jobs.

<a name="итоговая-проверка"></a>

## Final check

[Final Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/40126152111) completely passed on source `23db8a211a1a18112b0c169b68e330cfd8f453a4`, Bun 1.4.2. [Quick CI of the same source](https://github.com/TheAsrada/ChiselCode/actions/runs/40126148864) is also successful.

| Job | Result | Job time |
| --- | --- | --- |
| Full source, Linux | 1363 pass, 3 skip, 0 fail; 1366 tests in 176 files in 261.38 s; typecheck, lint, eval and both additional source fixtures passed | 307 s |
| Native Linux | Installed SDK/runtime, compiled CLI, protected UI actions, Settings, worktrees and design fixture passed | 150 s |
| Native macOS | Platform set: 361 pass, 3 skip, 0 fail in 113.81 s; installed/compiled scripts, including design fixture, passed | 266 s |
| Native Windows | Platform set: 363 pass, 1 skip, 0 fail in 309.93 s; real update EXE, installed/compiled scripts, worktrees and design fixture passed | 674 s |

From the creation of the workflow to the completion of the last job, 689 s (11 minutes 29 s) passed, the sum of the jobs durations was 1397 s (23 minutes 17 s runner time). These are the duration of a specific run, and not an estimate of interface acceleration. Subsequent editing of the report and clarification of the wording of CHANGELOG changes only the documentation.

<a name="границы-результата"></a>

## Result limits

The full source set is made on Linux; macOS and Windows received a platform set and installed/compiled smoke. In Linux, the native OS clipboard without a desktop session and two Windows-only CMD/Python scripts are skipped. On macOS, detached orphan and two Windows-only scripts are skipped; on Windows - detached orphan. Keyboard, highlight, and Unicode UI cursor are tested separately, but these results do not replace missing system clipboard checks.

The rendering speed of the physical terminal and 60 FPS were not measured. Clock sets the update frequency of small components; actual smoothness depends on the terminal, font, SSH and load. The test renderer confirms frames, focus, borders and actions. The main model, network latency and tool speed are not accelerated by this design.
