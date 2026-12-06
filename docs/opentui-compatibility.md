<a name="проверка-терминального-интерфейса"></a>

# Checking the terminal interface

[Development](development.md) [Testing in real terminals](opentui-terminal-matrix.md)

OpenTUI is used in the interactive `chisel` and `chisel setup`. Separate
`opentui-spike` checks renderer without API key: history, multiline input,
diff, resize, focus, scroll and terminal recovery.
In 0.6.34 only graphic design is used: ASCII branches and switch are removed; the old configuration field is ignored. [Solution and personnel](contributors/reports/opentui-graphics.md).

<a name="запуск-диагностического-приложения"></a>

## Launching the diagnostic application

Bun 1.3+ and project dependencies are needed. CI uses Bun 1.4.2.

```sh
npm ci
bun run opentui:spike
bun run opentui:compile
./dist/opentui-spike --smoke
```

For an interactive test, run `./dist/opentui-spike`.
Ctrl+B opens context, Ctrl+D opens diff, Tab switches focus,
Esc closes the panel or returns focus to the input. Ctrl+C stops the request
current tab; `/exit` terminates the application.
Variables `CHISEL_ALT_SCREEN=0` or `CHISEL_NO_ALT_SCREEN=1` include split-footer.

<a name="что-проверяет-ci"></a>

## What CI checks

CI on Linux, macOS and Windows installs the npm package, compiles CLI and probe,
tests `--version`, tools, SDK and native `--smoke`. Smoke creates shots
in memory, resizes, plays 10,000 history entries and exits the renderer.
Release collects both macOS targets: arm64 and x64; launch on Intel is not checked.

These checks confirm that native dependencies are loaded and the renderer is running;
input, copy and recovery of a specific physical terminal are verified
[manual](opentui-terminal-matrix.md). Ready-made binaries are available in CI artifacts
`native-<runner>`.

OpenTUI draws a large Coder Mini logo from one image per frame.
In terminals with Sixel or Kitty, font line spacing does not affect the drawing.
In other terminals, OpenTUI transmits the same frame in Unicode blocks, and the edges
depend on the font. The overflow of letters works in both versions.
[Main stage arrangement](architecture/interface-motion.md#main-stage) · [Pixel check of static logo in Foot](assets/logo-linux/README.md#coder-mini-pixel-by-pixel-output).

In built-in menus, use Tab/Shift+Tab for areas, arrows and Enter/Space for actions. On the small screen, operations are collected in the line “Actions: …”. This is a fallback path when the terminal intercepts the combination; global chat keys are preserved. [Frames and navigation checks](contributors/reports/menu-keybindings.md).
