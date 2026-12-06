<a name="интерактивные-расширения-и-события-агента"></a>

# Interactive extensions and agent events

[Participant Materials](../README.md) · [User Manual](../../ui-mods.md) · [SDK UI](../../extensions/interactive-ui.md) · [Events](../../extensions/agent-events.md)

Current sources **Unreleased**, over CLI 0.6.37. No release was requested for this task. The implementation preserves API v1 and the usual trust/permissions/owner lifecycles; new packages declare the required capabilities before import.

The capabilities were subsequently published in [CLI 0.6.38](release-0.6.38.md). In preparation for the release, it was discovered that production `control.wait` limits one poll to 30 seconds: the 40 seconds passed to `6dcb1c4` did not actually increase the wait. In `55054eb` fixture corrected by re-polling within the previous total budget of 40 s; details and results of the release are recorded in a separate report. The results below are for the original issue and its commits.

<a name="реализовано"></a>

## Implemented

- Fields, selection, local callbacks, keyboard, standalone panels, Markdown/code, bytes-only images and colored clickable areas.
- Local styles and properties of regular input; mandatory input/error owners and secure confirmations are preserved.
- Event chains of messages, models and tools; rewrite before checks, explicit synthetic response, observers, cancellation and durable replay.
- Saving the actual result before the post-effect hook, fair usage when redirecting a request, the same response filter result in history and feed.
- Updated built-in `extension-creator`; the ready-made external package “Note Studio” is installed by the previous managed installer and activated after trust.

<a name="настоящие-кадры-opentui"></a>

## Real OpenTUI footage

The script `tests/fixtures/tui-extension-widgets.ts` installs the reviewed external package, starts production `runOpenTuiAgent` and uses the real OpenTUI renderer/controller. JSON - `captureSpans()`, TXT - terminal frame. PNG exports `scripts/render-terminal-captures.py` without redrawing or changing content. The test package completes the example with a small PNG and a button whose handler intentionally crashes; the normal example does not contain this error.

| Scenario | Frame | Initial data |
| --- | --- | --- |
| Form panel, code, map and standard input | [Dark theme](../../assets/extension-widgets/obsidian-form-wide.png) | [JSON](../../assets/extension-widgets/obsidian-form-wide.json) |
| Unicode field and saved chat draft | [Focus shape](../../assets/extension-widgets/obsidian-form-focused.png) | [TXT](../../assets/extension-widgets/obsidian-form-focused.txt) |
| Markdown and selected priority | [View](../../assets/extension-widgets/obsidian-preview.png) | [TXT](../../assets/extension-widgets/obsidian-preview.txt) |
| This confirmation of registration | [Confirmation](../../assets/extension-widgets/obsidian-approval.png) | [TXT](../../assets/extension-widgets/obsidian-approval.txt) |
| Panel transfer, 52×30 | [Narrow screen](../../assets/extension-widgets/obsidian-narrow.png) | [JSON](../../assets/extension-widgets/obsidian-narrow.json) |
| Callback error, standard input available | [Error](../../assets/extension-widgets/obsidian-callback-error.png) | [TXT](../../assets/extension-widgets/obsidian-callback-error.txt) |
| Light theme | [Shape](../../assets/extension-widgets/paper-form-wide.png) | [JSON](../../assets/extension-widgets/paper-form-wide.json) |
| Light theme on a narrow screen | [Narrow screen](../../assets/extension-widgets/paper-narrow.png) | [TXT](../../assets/extension-widgets/paper-narrow.txt) |

<a name="проверки"></a>

## Checks

Application code: [`4f54c6d`](https://github.com/TheAsrada/ChiselCode/commit/4f54c6dfcdbde682f44dbec05c0aea1f9fa3f64f). The subsequent [`6dcb1c4`](https://github.com/TheAsrada/ChiselCode/commit/6dcb1c4d433f64253e567fbb3e05ee6db5c7ff4a) only changes fixture, CI platform selection and documentation, not runtime/UI. Local environment - Linux x64, Bun 1.4.3; CI uses Bun 1.4.2.

Locally passed the quick profile (428 tests), typecheck, lint and CLI/SDK build. Lint completed without errors, with warnings. Middleware, model port, observer and post-effect hook cancellation, durable replay, capabilities/editing keys, focus and separation of repeating fields were separately tested. After fixing the identity editor, the three affected files Settings/forms/side-query were completely passed: 10 tests, 88 assertions.

Installed and compiled external SDK smoke on Linux tested separate TypeScript consumer public declarations, exact package trust, read/write/Plan, model/tool hooks and coding assistant, rejection of modified bytes and recovery after raw exit. Compiled UI smoke tested the actual loading of the new external package, Input/Select, Markdown/code/image/canvas and cleanup. Full front-end UI script done for Obsidian and Paper: approval before actual recording, moving panel, saving draft and callback fallback. Interactions do not trigger a request to the model or network.

| CI | Source and result |
| --- | --- |
| [Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/39537558185) | Successful: fast tests, typecheck, lint, build, launch CLI. |
| [Quick CI after changing fixture](https://github.com/TheAsrada/ChiselCode/actions/runs/39538912853) | `6dcb1c4`: successful. |
| [Full source — Linux](https://github.com/TheAsrada/ChiselCode/actions/runs/39537560942) | 1331 pass, 3 skip, 0 fail; 11897 assertions, 169 files, 326.40 pp. All 14 eval scripts and individual source UI fixtures have been successfully completed. |
| Native smoke — Linux | Successfully: installed/compiled SDK and runtime, native OpenTUI, creator, Settings and new widgets. |
| Native smoke — macOS arm64 | Successful: platform files, installed/compiled runtime and UI. |
| [Native smoke — Windows x64](https://github.com/TheAsrada/ChiselCode/actions/runs/39538915609) | `6dcb1c4`: 316 pass, 1 skip, 0 fail, 2457 assertions, 41 files, 194.00 sec. Real NSIS updater, installed/compiled SDK/runtime and all UI smoke are successful; the entire job took 601 seconds. |

Both Windows attempts on `4f54c6d` failed to wait for the large readonly subagent in 30 seconds: `control.wait` returned `running` without the child error. One retry on the same source reproduced the failure, after which the replays stopped. The script performs 104 reads, 27 generations, real compression, and numerous atomic checkpoints of the large parent history. On the previous source, the same unchanged test was completed in 25.59 s - close to the 30 s limit.

In the `6dcb1c4`, the fixture wait is limited to 40 s inside the previous external deadline of 45 s; success still requires completion, accurate counts, real reads, compaction, usage, and a full artifact. Added measured time and progress diagnostics in case of failure. Production deadlines, restrictions and storage/cleanup checks have not changed. Locally, the script completed in 6.34 seconds of waiting. To recheck Windows, a new point native run was selected; successful Linux/macOS jobs and full source were not repeated for the sake of changing one fixture. This point run does not replace the required `platform=all` before a future release.

On Windows, in the final run, this entire test completed in 23.01 seconds. This measurement, together with the previous 25.59 s and two incomplete waits of 30 s, shows the spread of duration; no statement is made about a specific system cause for runner delays.

The first completed [Native run on `0abca1d`](https://github.com/TheAsrada/ChiselCode/actions/runs/39536932757) found a regression: the native textarea wrapper changed its reconciliation path with a compact layout. This broke the assertions of returning to the same editor in Settings and side query. Fixed saving of the children form; assertions on identity, text and cursor are not weakened. The repeating fields test now waits for a ready layout and hit map before sending the mouse. Earlier native runs were stopped during modifications; Quick on `6e12fe3` identified a missing mandatory usage in the test terminal event, which was fixed with the next commit.

Checked relative links and anchors in 16 modified Markdown (212 local links), existence of capture JSON/TXT/PNG and navigation to new tutorials. Delivery checks are not a complete set on every OS; separate macOS Intel runtime, assembly of a complete set of release installers and publication in this task have not been tested. Desktop is not included in this work.

To play back frames:

```bash
CHISEL_WIDGET_CAPTURES=docs/assets/extension-widgets bun tests/fixtures/tui-extension-widgets.ts
CHISEL_CAPTURE_THEME=paper CHISEL_WIDGET_CAPTURES=docs/assets/extension-widgets bun tests/fixtures/tui-extension-widgets.ts
python3 scripts/render-terminal-captures.py docs/assets/extension-widgets
```
