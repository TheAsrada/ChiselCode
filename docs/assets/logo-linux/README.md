<a name="логотип-главной-в-linux-терминале"></a>

# Home logo in the Linux terminal

[Checking terminal interface](../../opentui-compatibility.md) [Interactive mode](../../interactive.md)

Review 2026-11-10: Linux x64, Debian 13, xterm 398, DejaVu Sans Mono 13,
Bun 1.4.4, OpenTUI 0.5.12, Obsidian theme. The original condition is `7944af0`.
These are frames of real OpenTUI from an X11 xterm window, not a reconstruction from a text snapshot.
In Xfce Terminal 1.1.4 / VTE 0.80.1 with the same font, the original seams were not reproduced.
Windows, macOS and other fonts were not checked locally.

<a name="до-и-после"></a>

## Before and after

All three frames were taken from the same xterm window at 120x36 without changing the font,
scale and palette. Frame size is 1324x796, cell is 11x22 pixels.
The logo occupies 76×5 cells, starts in column 22, line 8 (from zero).

Before the fix:

![Seams in original logo](before.png)

Intermediate check: background added to `█` only. The seams of solid blocks have disappeared,
but there are still joints with `▀` and `▄`:

![Filling only solid blocks](solid-only.png)

After fix:

![Continuous strokes after correction](after.png)

`█` is preserved, but gets the same foreground and background. For `▀` and `▄`
the background gets the stroke color, the opposite half block cuts out the empty half
screen background color. The spaces remain the background of the screen. Original Coder Mini,
accent color border in column 15 and dimensions unchanged.
Antialiasing the outer edges of glyphs is still terminal and font dependent.

Comparison of PNG without scaling: all pixels of `█` cells are checked and two at a time
pixel in the center of each column at the junction of the lines, where both adjacent halves
must have the color of the stroke. The color is taken from the middle of the solid stroke of each frame.

| Option | Non-uniform pixels `█`, out of 27,346 | Broken line joints, out of 102 |
| --- | ---: | ---: |
| Before | 2340 | 102 |
| Background only `█` | 0 | 43 |
| After | 0 | 0 |

Native renderer tests additionally compare both halves of each cell
with original art in all built-in themes, including light. Background is checked
solid blocks, inversion of half blocks, dimensions and centering.

<a name="сужение-окна"></a>

## Narrowing the window

The same window with the same font size narrowed to 79x36. The original appears
one-line signature `<i> ChiselCode`; her image coincided with the original one.

![Compact logo with 79 columns](compact-after.png)

Expanding to 80x36 returns a large logo centered on
indented in two columns:

![Return large logo with 80 columns](width-80-after.png)

Autotest also passes boundaries of 80↔79 columns and 18↔17 lines with non-blank
draft: the signature changes, the input and focus are preserved.

<a name="воспроизведение"></a>

## Playback

Launch the main one via `bun run dev --launcher` in xterm with the specified font.
If there is no configured connection, the same main page without API can be opened
temporary preview next to the sources (JSX uses React binding project):

```tsx
/** @jsxImportSource @opentui/react */
import { createCliRenderer } from "@opentui/core";
import { createRoot } from "@opentui/react";
import { OpenTuiSpike } from "./src/ui/opentui-spike.js";
import { TuiWorkspace } from "./src/ui/tui-workspace.js";

const workspace = new TuiWorkspace(process.cwd());
const renderer = await createCliRenderer({ exitOnCtrlC: false, exitSignals: [] });
const root = createRoot(renderer);
const shutdown = () => {
  root.unmount();
  renderer.destroy();
  workspace.dispose();
};
process.once("SIGTERM", shutdown);
root.render(<OpenTuiSpike workspace={workspace} onExit={shutdown} />);
```

The shots above were taken with this preview, compiled via `bun build --compile`.
The only addition to the temporary launch is the recording of coordinates `welcome-logo`
to check pixels. Please provide the original and corrected builds for comparison.
into one xterm window, then resize it while maintaining the font size.


<a name="попиксельный-вывод-coder-mini"></a>

## Coder Mini Pixel-by-Pixel Output

On November 11, 2026, based on `4620b21`, the original Coder Mini form was checked
with OpenTUI graphic output. Grid, accent color border, dimensions
76×5 and position above the input correspond to the previous logo.
Pixel output eliminates streaks and light spots from half-blocks.

![Original Coder Mini in Foot with Paper theme](coder-mini-paper.png)

The frame was shot in Foot 1.28.0 with Sixel on Linux x64 with JetBrainsMono Nerd Font 12,
Bun 1.4.2 and OpenTUI 0.5.12. The window contains 100x25 cells of 10x22 pixels.
Each theme tested 83,600 logo pixels. Both halves of each
the cells coincided with the original picture. [Obsidian theme frame](coder-mini-obsidian.png). Sixel rounds RGB values ​​when transmitting colors. In the terminal
Without a graphics protocol, OpenTUI displays the drawing in blocks.

Autotests check image content in all built-in themes,
centering and changing a large logo to a signature on the borders
80↔79 columns and 18↔17 lines with the draft in focus.
