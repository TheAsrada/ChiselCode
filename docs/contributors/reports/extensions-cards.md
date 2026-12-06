<a name="каталог-и-карточки-расширений-opentui-0634"></a>

# Catalog and expansion cards OpenTUI 0.6.34

[Materials for participants](../README.md) · [Extension management](../../extensions.md) · [Architectural solution](../../architecture/extension-settings.md#opentui-directory-and-expansion-card)

CLI 0.6.34 released from `main`. The general Settings shell is saved. The extensions directory is separated from the card: pressing or Enter opens the description, status and menu of allowed actions. Letter package change commands have been removed. Available buttons and keyboard actions are built from the same structured entries; trust, CAS/revision, cancellation and package operations remain in the same management service.

<a name="что-изменилось"></a>

## What has changed

The catalog allows you to search by name, ID and description, filter with counters, install and re-read the list. The names have a calm base color; states are moved to the right with semantic color. The card shows the cause of the error and the need to restart until the technical information is collapsed. In review, the buttons remain below the scrollable content, trust is initially removed.

Arrows select a visible button, Enter/Space executes it, Esc goes back. Selection, filter and search are saved. The card does not change the selected package when navigating through activities. An incomplete field value is counted as dirty; the secret remains a mask during resize. Scrolling to the selected element occurs after the native layout; The mouse and keyboard use the same guards.

The view does not import installed JavaScript or call the model. Managing standard packages still requires a restart, UI packages apply changes through the existing live mount. Desktop, public SDK and engine protocol do not change in this task.

<a name="настоящие-кадры-opentui"></a>

## Real OpenTUI footage

The frames were obtained by production `runOpenTuiAgent`, and not by the layout. Fixture installs the real ESM from the folder and ZIP and restarts the application between the four phases. Calling the command and tool confirms the loading of the saved parameters; The network/model counter remains zero. Historical frames 0.6.30 are saved in the previous [report](extension-settings.md).

| Scenario | Obsidian | Paper |
| --- | --- | --- |
| Catalog, 120×36 | [Frame](../../assets/extensions-cards/obsidian/catalog-120x36.png) | [Frame](../../assets/extensions-cards/paper/catalog-120x36.png) |
| Filter selection | [Frame](../../assets/extensions-cards/obsidian/filters-120x36.png) | [Frame](../../assets/extensions-cards/paper/filters-120x36.png) |
| Card of a working extension | [Frame](../../assets/extensions-cards/obsidian/working-120x36.png) | [Frame](../../assets/extensions-cards/paper/working-120x36.png) |
| Installed without trust | [Frame](../../assets/extensions-cards/obsidian/installed-untrusted-120x36.png) | [Frame](../../assets/extensions-cards/paper/installed-untrusted-120x36.png) |
| Technical details | [Frame](../../assets/extensions-cards/obsidian/metadata-120x36.png) | [Frame](../../assets/extensions-cards/paper/metadata-120x36.png) |
| Verification and trust | [Frame](../../assets/extensions-cards/obsidian/install-review-120x36.png) | [Frame](../../assets/extensions-cards/paper/install-review-120x36.png) |
| Options | [Frame](../../assets/extensions-cards/obsidian/settings-120x36.png) | [Frame](../../assets/extensions-cards/paper/settings-120x36.png) |
| Versions | [Frame](../../assets/extensions-cards/obsidian/versions-120x36.png) | [Frame](../../assets/extensions-cards/paper/versions-120x36.png) |
| Card 80×24 | [Frame](../../assets/extensions-cards/obsidian/details-80x24.png) | [Frame](../../assets/extensions-cards/paper/details-80x24.png) |
| Card 40×16 | [Frame](../../assets/extensions-cards/obsidian/details-40x16.png) | [Frame](../../assets/extensions-cards/paper/details-40x16.png) |
| Card 24x8 | [Frame](../../assets/extensions-cards/obsidian/details-24x8.png) | [Frame](../../assets/extensions-cards/paper/details-24x8.png) |

Next to PNG, `.txt` and `.json` with symbols and renderer colors are saved. On the smallest screen, controls scroll to the selected action; To read all the information simultaneously, a larger size is needed.

<a name="проверки-и-выпуск"></a>

## Reviews and release

Local Linux: fast profile - 356 passed; new UI checks - 6 passed. They check for no letter mutations, directory/card splitting, long list of 120 packages, context preservation, separate trust, hidden input on resize, and going to inline settings. TypeScript, lint and CLI/SDK build are successful; lint contains warnings/info. The real lifecycle took place in Obsidian and Paper. Source and compiled creator check the previous live enable/settings/disable and tool confirmations through the updated card.

When checking a long list, an attempt was detected to scroll before calculating the native geometry. It is replaced by a deferred request in `renderBefore`, without fixed pauses. On a 24-column directory, the hidden refresh button is also excluded from keyboard targets; a separate test confirms the transition to a visible filter. In fixture, select expects a visible row and repeats only scrolling to it; Content, trust, file, and model checks are preserved.

The final source is [`8f7c1a2`](https://github.com/TheAsrada/ChiselCode/commit/8f7c1a26568ebd734efff012caddef29e3726dba). It successfully completed [Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/39008616122) and all four jobs [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/39008624478). CI uses Bun 1.4.2, local checks use Bun 1.4.3.

| Verifying release source | Result |
| --- | --- |
| Full source set, Linux | 1243 passed, 3 skipped, 0 failed; 1246 tests in 163 files, 307.68 s |
| Evals, all categories | 14 out of 14 scenarios are successful |
| Affected platform set, macOS ARM64 | 252 passed, 3 skipped, 0 failed; 255 tests in 34 files, 65.90 s |
| Affected platform set, Windows x64 | 254 passed, 1 skipped, 0 failed; 255 tests in 34 files, 82.54 s |
| Native smoke Linux/macOS/Windows | Installed/compiled CLI and SDK, real OpenTUI, compiled creator and built-in MCP/Skills sections are successful |
| Typecheck, lint, CLI/SDK build | Successful; lint with warnings/info |

The first Windows job of this source ended with 253 passed, 1 skipped, 1 failed: the previous tool action fixture did not wait for the first shell command in Obsidian/graphics in 15 seconds. The remaining three theme/display combinations and all six new extension checks passed. After studying the log, only the Windows job was repeated, once, on the same source: the controversial scenario was completed in 7.56 seconds, the entire job was successful. Production deadlines, fixture timeout and assertions did not change. The results of the remaining three jobs are saved; a repeat full source run was not performed.

Playback:

```bash
CHISEL_EXTENSION_SETTINGS_CAPTURES=docs/assets/extensions-cards/obsidian bun tests/fixtures/tui-extensions-settings.ts
CHISEL_EXTENSION_SETTINGS_THEME=paper CHISEL_EXTENSION_SETTINGS_CAPTURES=docs/assets/extensions-cards/paper bun tests/fixtures/tui-extensions-settings.ts
python3 scripts/render-terminal-captures.py docs/assets/extensions-cards/obsidian
python3 scripts/render-terminal-captures.py docs/assets/extensions-cards/paper
```

<a name="выпуск-cli-0634"></a>

## Release CLI 0.6.34

[CLI 0.6.34](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.34) published on October 17, 2026 and verified as latest, not draft/prerelease. Annotated tag `v0.6.34` points to `8f7c1a26568ebd734efff012caddef29e3726dba`. The tag was created after successful mandatory native jobs; `verify-release-ci.ts` confirmed the exact source before sending the tag and again in the [Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/39009429615). All jobs Release are successful. The complete source set was not duplicated when assembling the delivery.

All five published assets were downloaded: the sizes and SHA-256 matched the GitHub API metadata. The extracted DEB and CLI, installed from the published npm archive into a separate temporary prefix, showed `0.6.34` and passed the real manifest/model/tool/persistence smoke with a local provider. SDK from npm distribution is imported separately (`API_VERSION=1`), declarations are present. All three bundled skills in DEB/npm are byte-by-byte identical to the release source. At `npm install` under Node 24.19.0 an OpenTUI dependency engine warning was received about Node ≥26.4; The installation was completed successfully, startup and smoke were performed under the supported Bun 1.4.3.

| Asset | Size, bytes | SHA-256 |
| --- | ---: | --- |
| `chiselcode-0.6.34.tgz` | 5863152 | `b7cf7ed223a78dfdbd0f88beb72e5160f12dd2c743b4898e4357940b5d141530` |
| `ChiselCode-Setup-0.6.34-linux-amd64.deb` | 36996178 | `2e35bb51bc151b4c87db9cb552a5c7dced5ece11922a0394b5a57cc9eda0358b` |
| `ChiselCode-Setup-0.6.34-macos-arm64.pkg` | 33359486 | `67b73425088fd610fc6239472e7e7405c2a6b56a9665ed2ecb4307bd055bb46c` |
| `ChiselCode-Setup-0.6.34-macos-x64.pkg` | 35944351 | `cddda3c4f543f0dcbd096d005f4c40539a11c591bf7586dfa1a223e35c716a38` |
| `ChiselCode-Setup-0.6.34.exe` | 38724392 | `ac6003b487c49e672d02f45a8060d12b15239dbfdf58699a6ca22b3d94126ecf` |

Release tested the launch of Windows x64, Linux x64 and macOS ARM64. macOS x64 is built, running on Intel has not been tested. Windows/macOS installers are not signed; system GUI installations and physical terminals were not tested here. The full source set is made on Linux; macOS/Windows have the specified platform/smoke coverage. The publication results are recorded by a separate commit `main`; the tag and published assets are not changed.
