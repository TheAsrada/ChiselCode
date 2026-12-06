<a name="единое-графическое-оформление-opentui"></a>

# Unified OpenTUI graphic design

[Materials for participants](../README.md) · [Interface settings](../../configuration.md#interface-options) · [Architecture](../../architecture.md#home-and-terminal-tabs)

The change applies to Unreleased after CLI 0.6.33. The published tag and 0.6.33 files are not modified.

<a name="решение"></a>

## Solution

The interactive chat already used a single OpenTUI renderer. The “Graphics” setting selected individual design branches: ASCII logo, frames and arrows, or Coder Mini, graphic frames and slider. These branches and their switches have been removed entirely. There is no context flag, alternate logo, save callback or UI switch. `TerminalScrollbox` sets the general defaults of the native slider, and the components use the usual OpenTUI frameworks.

When loaded and saved, `GlobalConfigV2Schema` removes the obsolete field `ui.unicodeDecorations`, including the old `false`. Theme, accent, sidebarMode, unknown future fields and other configuration are saved. The same normalization is applied to schema v1. Changing the settings on disk is not required for the first run with graphics.

Alternate-screen and split-footer remain ways to host a single OpenTUI renderer. One-time tasks, JSON, utility commands, and automation CLI retain the same behavior. A short text signature on the screen, where the full logo does not fit, is determined by the size of the window.

<a name="реальные-кадры"></a>

## Real footage

Production `runOpenTuiAgent` starts with the old config `unicodeDecorations: false`. The footage was received by real `captureCharFrame()`/`captureSpans()`; PNG were exported by the project script without changing the content.

The footage was re-shot using the corrected source `59219ef`.

| Scenario | Frame | Original capture |
| --- | --- | --- |
| Obsidian, main 120×36 | [PNG](../../assets/opentui-graphics/obsidian-home-120x36.png) | [JSON](../../assets/opentui-graphics/obsidian-home-120x36.json) |
| Paper, design without switch | [PNG](../../assets/opentui-graphics/paper-settings-120x36.png) | [TXT](../../assets/opentui-graphics/paper-settings-120x36.txt) |
| Obsidian, 40×18 | [PNG](../../assets/opentui-graphics/obsidian-home-40x18.png) | [TXT](../../assets/opentui-graphics/obsidian-home-40x18.txt) |
| Paper, 24×8 | [PNG](../../assets/opentui-graphics/paper-home-24x8.png) | [TXT](../../assets/opentui-graphics/paper-home-24x8.txt) |

<a name="проверки"></a>

## Checks

Local Linux, Bun 1.4.3: quick profile - 356 passed; production checks of tools, creator, dark/light theme and the previous `false` have passed. Checked preservation of editor instance, focus and Unicode draft during settings, changing tabs and resize; scroll position when adding content; diff cards and other panels. Duplicates of the matrix of two design options have been removed, themes, sizes, resolutions, cancellation and other assertions of scripts have been preserved.

Typecheck, lint without errors and CLI/SDK build passed; lint saves warnings/info. The new production script was also compiled compiled binary `chisel-graphics` with a number of skills installed. Tested 15 modified Markdown and 250 local links/anchors/images.

On the exact source [`59219ef`](https://github.com/TheAsrada/ChiselCode/commit/59219efcb597c6b4aa9674e831b6db7231700843) [Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/38908909494) and all four jobs [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/38908917627), Bun 1.4.2 / Node 24.19.0 were successfully completed:

| Check | Result |
| --- | --- |
| Full source set, Linux | 1233 passed, 3 skipped, 0 failed; 1236 tests in 161 files, 291.02 s |
| Evals, all categories | 14 out of 14 scenarios are successful |
| macOS platform/UI/config | 211 passed, 3 skipped, 0 failed; 214 tests in 29 files |
| Windows platform/UI/config | 213 passed, 1 skipped, 0 failed; 214 tests in 29 files |
| Native smoke Linux/macOS/Windows | Installed/compiled CLI and SDK, native OpenTUI, compiled creator and protected actions successful |
| Typecheck, lint, CLI/SDK build | Successful; lint with warnings/info |

The complete source set is completed once on Linux; On macOS/Windows, the entire affected UI/config test files and a new production script were tested. Smoke delivery does not replace a full source run of these OSs. Physical terminals, conhost/SSH and system GUI fonts were not manually checked here. The published release 0.6.33 has not been modified.

The first source run of `09374f7` showed 1224 passed, 3 skipped and 9 failed. Eight Web/Markdown checks expected ASCII or only removed `|` when checking wrapped text; they have been updated for graphic frames, retaining content checks and empty lines. Checking the clipboard found an overlay of the two-line compact header on the message: the header lines are now fixed height and not compressed. The same mouse selection/copy/cancel script runs with unchanged text checks. All 34 tests of the three files passed locally; files have been added entirely to the macOS/Windows set. Native smoke of the first source passed on all three OS; the corrected source went through a separate final run above, without repetitions on the same source.

Playback frames:

```bash
CHISEL_GRAPHICS_CAPTURES=docs/assets/opentui-graphics bun tests/fixtures/tui-graphics.ts
CHISEL_CAPTURE_THEME=paper CHISEL_GRAPHICS_CAPTURES=docs/assets/opentui-graphics bun tests/fixtures/tui-graphics.ts
python3 scripts/render-terminal-captures.py docs/assets/opentui-graphics
```
