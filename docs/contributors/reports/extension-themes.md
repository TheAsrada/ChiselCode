<a name="проверка-тем-расширений"></a>

# Checking extension themes

[Reports](../README.md) · [Architecture](../../architecture/themes.md) · [User Help](../../themes.md) · [SDK](../../extensions/themes.md)

Changes and checks are made directly in main. Roadmap has not been changed. Runtime source/tag `v0.6.26`: `d8da4ca3061d343c31e5f09d528adb43f6c02035`. [Source CI 38396214104](https://github.com/TheAsrada/ChiselCode/actions/runs/38396214104) completed success: all six Quality / Real Auto LSP jobs Windows/macOS/Linux. Issue [0.6.26](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.26) published by 13.10.2026 at 12:56:08 UTC. [Release 38400115956](https://github.com/TheAsrada/ChiselCode/actions/runs/38400115956) completed success: verify, SDK, Windows/macOS/Linux installers and publish. All five assets have the status uploaded; draft=false, prerelease=false.

<a name="реальные-сценарии"></a>

## Real Scenarios

A separate `fixture.themes` announces "North" and "Len". The author's TS is copied outside checkout and collected in `.mjs`; package appears in canonical Home after harness is built, passes inspect/exact trust and ordinary loader. Fixture is not added to distribution defaults or payload.

`tests/fixtures/tui-extension-themes.ts` runs ordinary `runOpenTuiAgent`: real dark/light palettes from captureSpans, search, apply, cancel, config persistence, saved accent, editor instance/draft/focus, rerun and deleted package with fallback. Browse/select does not call network/model. `command-packaging.ts` checks this script in the installed npm bundle and compiled binary. `external-extensions-cli.ts` typechecks by a separate author of two topics based on the declarations installed by SDK.

The author's source is excluded from the application's TS program: it separately typechecks outside the checkout for the declarations of the real npm package. The first clean CI `38395926527` revealed the dependence of this fixture on the local `dist`; the border has been corrected, the author check in distribution smoke has been preserved.

Unit scenarios check completeness/schema/contrast, immutable namespace, invalid-theme isolation, accent override, old settings and app catalog after workspace close. The production background fixture additionally changes the theme when the process is alive and the model response is retained: spawn remains alone, model requests are not added, retained output and selected stop continue to work. Existing process/task suites are preserved.

<a name="кадры-opentui"></a>

## OpenTUI frames

32 sets TXT/JSON/PNG saved. The [ASCII](../../assets/extension-themes/ascii/) and [Unicode](../../assets/extension-themes/unicode/) folders contain captureCharFrame TXT, captureSpans JSON and exported PNG. Catalog dimensions: 160×50, 80×24, 40×12, 24×8; interface: 160×50, 40×12, 24×8. There is a repeated startup and unavailable fallback. PNG are built from real spans, not browser/imagegen mockups.

The first visual inspection revealed a hidden selected row and cropped undo on small screens. Windowed list calculation and compact signatures have been fixed; regression checks visible selection after each resize. The final retake shows the selected row and both actions at all sizes. PNG manually viewed: light and dark interface/catalog, ASCII/Unicode, wide 160x50, 80x24, 40x12 and 24x8. The frames intentionally retain the custom accent override from the fixture.

<a name="regression-текущей-базы"></a>

## Regression of the current base

CI `38388017094`, Windows Quality: promotion fixture expected “Saved line” in live tail after a series of capture/resize. The log viewer was showing real "Newline" so the tail expectation was erroneously requiring early lines. Fixture now accepts real initial/live output, compares frozen strings of both kinds, and keeps a separate search for early retained output. Result/cleanup assertion not cleared; runtime stop/ownership is not changed. Windows Quality of the new source underwent regression twice: an early compiled/native smoke and a full suite; promotion - 6605.77 and 6570.13 ms, without new spawn.

<a name="проверки-и-ограничения"></a>

## Checks and restrictions

Local Linux: full `bun test` - 1169 pass / 3 skip / 0 fail, 1172 tests in 141 files, 10936 assertions, 201.83 p. Omissions: native OS clipboard and two Windows CMD/Python scripts. Typecheck/build and full installed/compiled command-packaging smoke passed. Lint — 0 errors, 226 warnings / 29 infos of existing and tested rules; eval - 14/14 assertions in four scenarios. Native promotion of one shell instance with a change of theme took place separately. Cross-platform results are confirmed by our own jobs CI:

| Platform | Full suite | Time | Distribution |
| --- | --- | --- | --- |
| Linux | 1169 pass / 3 skip / 0 fail | 210.20 with | npm/compiled themes, SDK and native TUI success |
| macOS | 1169 pass / 3 skip / 0 fail | 328.92 with | npm/compiled themes, SDK and native TUI success |
| Windows | 1170 pass / 2 skip / 0 fail | 668.10 with | npm/compiled themes, SDK and native TUI success |

Native OS clipboard check is not available in a local headless environment. Changes to code/trust/package inclusion require a restart; themes do not promise hot unload trusted in-process JS. The original palette is checked, the custom accent override is applied separately and saved.

<a name="файлы-опубликованного-выпуска"></a>

## Published Release Files

- `chiselcode-0.6.26.tgz` — 5732190 bytes; `sha256:1a63c4403bf00e8509c0a8b82fb20d609af5c300200214a2e17e76f07d7c0a86`.
- `ChiselCode-Setup-0.6.26-linux-amd64.deb` — 36905932 bytes; `sha256:78fc747646a2356808b0bc95137c9bdcdb4876ddb48f39220d41d0ba665b6d6a`.
- `ChiselCode-Setup-0.6.26-macos-arm64.pkg` — 33234450 bytes; `sha256:d3b84daff41417ed59fa0c5f885ad80d289aee1aefffe34e22599e8f4c6dd8ef`.
- `ChiselCode-Setup-0.6.26-macos-x64.pkg` — 35826603 bytes; `sha256:941e49f8583ea4ee89943210118977e7f7ac7150ebed61b32cb3c464352dabde`.
- `ChiselCode-Setup-0.6.26.exe` — 38647461 bytes; `sha256:f90e11b8e7d0735822b801153b0559fd6aa9f5b549325bdbd186e954e4f17bd2`.

Source/tag are unchanged; a subsequent commit updates only the documentation information. Its CI cannot be considered complete based on the results of the release source.
