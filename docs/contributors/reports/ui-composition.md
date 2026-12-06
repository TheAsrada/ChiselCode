<a name="композиция-opentui-и-создание-расширений-агентом"></a>

# OpenTUI composition and agent creation of extensions

[Participant Materials](../README.md) · [User Manual](../../ui-mods.md) · [SDK](../../extensions/ui-composition.md) · [Architectural solution and sources Claude mods](../../architecture/ui-contributions.md#composition-and-live-ui)

The implementation was carried out in `main` after 0.6.32 and included in CLI 0.6.33. Below are the initial implementation checks and individual release results on the exact release source. Desktop is not included in this task.

<a name="реализация"></a>

## Implementation

Added 29 render sites, declarative text/value/box/button/native and stable layer order. The package can complement, hide, replace and wrap standard areas. The full history, protected dialogs, errors, native editor and the work of the main conversation are saved. The tree is validated and cleaned before publication; The provider is not executed in React render.

`kind: ui` uses a separate lifecycle per workspace/package. Settings applies enable/disable, reviewed update and parameters without stopping the core and neighboring UI package. UI-tool goes through the usual guards, Plan, approval, queue and checkpoints; disabling owner cancels pending approval. Regular extensions save restart lifecycle. An unconfirmed cleanup blocks repeated UI mount.

The built-in `extension-creator` is available automatically and via slash. The English instructions require you to create custom signatures in the language of the conversation. `create_extension` statically checks the package and installs it through the atomic manager, disabled and untrusted. The package is enabled only after exact-content Settings review.

<a name="реальные-кадры"></a>

## Real footage

This is the `captureSpans()` of a real OpenTUI with a production renderer/controller/executor and a real managed store; PNG were obtained by the script for exporting terminal frames without changing the content. Provider in a scripted scenario: it confirms the transfer of the bundled skill and authoring tool, and does not evaluate the quality of an arbitrary model.

The script uses the `workbench` example, adding a custom recording tool and a managed failure provider to check permissions and restore the UI. These checks are not included in the normal example. Footage updated to source `c75e0e0`.

| Scenario | Frame | Original capture |
| --- | --- | --- |
| The agent created a disabled package | [PNG](../../assets/ui-composition/created-disabled.png) | [JSON](../../assets/ui-composition/created-disabled.json) |
| Enable in the same application | [PNG](../../assets/ui-composition/enabled-settings.png) | [TXT](../../assets/ui-composition/enabled-settings.txt) |
| New home logo | [PNG](../../assets/ui-composition/custom-home.png) | [TXT](../../assets/ui-composition/custom-home.txt) |
| Panel and answers | [PNG](../../assets/ui-composition/live-workbench.png) | [JSON](../../assets/ui-composition/live-workbench.json) |
| Secure write confirmation | [PNG](../../assets/ui-composition/protected-approval.png) | [TXT](../../assets/ui-composition/protected-approval.txt) |
| Narrow screen 46×25 | [PNG](../../assets/ui-composition/narrow-workbench.png) | [TXT](../../assets/ui-composition/narrow-workbench.txt) |
| One provider failure | [PNG](../../assets/ui-composition/provider-fallback.png) | [TXT](../../assets/ui-composition/provider-fallback.txt) |
| Disable, return native UI | [PNG](../../assets/ui-composition/disabled-restored.png) | [TXT](../../assets/ui-composition/disabled-restored.txt) |
| Light theme, Unicode | [PNG](../../assets/ui-composition/paper-unicode/live-workbench.png) | [JSON](../../assets/ui-composition/paper-unicode/live-workbench.json) |
| Light theme, narrow screen | [PNG](../../assets/ui-composition/paper-unicode/narrow-workbench.png) | [TXT](../../assets/ui-composition/paper-unicode/narrow-workbench.txt) |

<a name="проверки"></a>

## Checks

Local Linux, Bun 1.4.3:

- `bun run test:fast`: 356 passed.
- Point source tests: order of several layers; normal and structural updates with preservation of cursor/draft; errors and cyclic DTO; foreign actions; lifecycle of several packages/projects; readonly boot and `--no-external-extensions`; Plan/guards and cancellation UI approval; refusal/retry/permission of recording; path protection, JS syntax/import closure and immutability of an already installed package.
- Production OpenTUI fixture: automatic `load_skill` → `create_extension` → disabled package without import → custom review/trust → live UI; mouse Settings and keyboard buttons; native approval fresh settings snapshot without re-executing ESM module; shutdowns and checkpoints. Made by Obsidian/ASCII and Paper/Unicode, including 46x25.
- The same script was executed by compiled binary `chisel-ui-creator` with a number of bundled skills installed. The name corresponds to the runtime detection installed `chisel-*`.
- `typecheck`, `lint`, CLI/SDK build passed. Lint saves warnings/info; no errors. Checking the npm distribution confirms the three bundled skills and opens them from the built package; the former `/skill-creator` has been tested in Russian and English.

The first macOS run revealed a mismatch between `/var` and `/private/var` when filtering UI diagnostics. Runtime now uses cached alias → canonical workspace identity; added check for symlink/junction and closing via alias. The recheck performs the entire affected platform set. On Windows, the first run also exceeded the previous scripted shell fixture's wait once; the next full platform set passed without changing its timeouts.

In compiled macOS scripts, the long path moved the settings button behind the viewport. Fixed test harness: before mouse click it scrolls nearby scrollboxes and waits for visible geometry. The source script is played separately with a long time path; timeouts did not change.

The final CI dated October 16, 2026 checked source [`c75e0e0`](https://github.com/TheAsrada/ChiselCode/commit/c75e0e0011b3aee79567f2e546548e84b7092254), Bun 1.4.2 and Node 24.19.0. [Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/38897064007) and all four jobs [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/38897066836) completed successfully:

| Check | Result |
| --- | --- |
| Full source set, Linux | 1258 passed, 3 skipped, 0 failed; 1261 tests in 160 files |
| Evals, all categories | 14 out of 14 scenarios are successful |
| Affected platform set, macOS | 63 passed, 3 skipped, 0 failed |
| Affected platform set, Windows | 65 passed, 1 skipped, 0 failed |
| Installed and compiled, Linux/macOS/Windows | Successful smoke, real OpenTUI and compiled creator with protected actions |
| Typecheck, lint, CLI/SDK build | Successful; lint with warnings/info |

New platform tests check authoring paths and UI lifetime, compiled fixture - skill delivery and real renderer. The complete source set is completed once on Linux; The affected platform set was checked on macOS/Windows; the full source set did not run there. In installed/compiled formats, the full source set was not duplicated.

Additional regression confirmed that Bun `transformSync` and `scan` are capable of executing macro imports. Authoring now uses the passive Acorn AST parser; macro imports are rejected until approval. The test checks for the absence of a marker file and a permission request, while maintaining default export, syntax, and import closure checks.

Playback frames:

```bash
CHISEL_CAPTURE_DIR=docs/assets/ui-composition bun tests/fixtures/tui-extension-creator.ts
CHISEL_CAPTURE_THEME=paper CHISEL_CAPTURE_UNICODE=1 CHISEL_CAPTURE_DIR=docs/assets/ui-composition/paper-unicode bun tests/fixtures/tui-extension-creator.ts
python3 scripts/render-terminal-captures.py docs/assets/ui-composition
python3 scripts/render-terminal-captures.py docs/assets/ui-composition/paper-unicode
```

<a name="выпуск-cli-0633"></a>

## Release CLI 0.6.33

[CLI 0.6.33](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.33) published on October 16, 2026 and verified as latest, not draft/prerelease. Annotated tag `v0.6.33` indicates release source [`d6e4567`](https://github.com/TheAsrada/ChiselCode/commit/d6e4567263933f5dd7f2135e199c899ec8895f3a). The tag was created after successful [Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/38903051415) and all four jobs [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/38903062886) exactly on this source; repeating the same source was not required. Production `verify-release-ci.ts` validated the tag before creating the tag, then Release re-validated it.

| Verifying release source | Result |
| --- | --- |
| Full Linux source | 1258 passed, 3 skipped, 0 failed; 1261 tests in 160 files, 323.83 s |
| All categories evals | 14 out of 14 scenarios are successful |
| macOS platform-set | 63 passed, 3 skipped, 0 failed |
| Windows platform set | 65 passed, 1 skipped, 0 failed |
| Native smoke Linux/macOS/Windows | Installed/compiled CLI, SDK, LSP, helpers/worktrees/background processes, native OpenTUI and compiled creator successful |
| Typecheck, lint, CLI/SDK build | Successful; lint with warnings/info |

[Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/38903957740) completed successfully and published exactly four installers and the npm archive CLI/SDK. The full source set was not duplicated upon release.

All five files were downloaded from the public release: sizes and SHA-256 matched GitHub API; EXE/PKG/DEB formats and npm/DEB version have been verified. The extracted DEB and the package installed from the published tarball showed `0.6.33` and passed the real manifest/model/tool/persistence and external SDK/trust/read/write/Plan/refusal/exit/recovery smoke. Published SDK exports 29 UI surfaces, contains declarations; all three bundled skills in DEB/npm are byte-by-byte identical to the release source.

| Asset | Size, bytes | SHA-256 |
| --- | ---: | --- |
| `chiselcode-0.6.33.tgz` | 5859853 | `3c0621cf500a7ba6b2231f1164540fc81fdbdc662d87cb42c0fa16d29426865b` |
| `ChiselCode-Setup-0.6.33-linux-amd64.deb` | 36992136 | `3fe67976c3b11741bd651b4a6de56e9ac823d3e966a8cb5b0a293ce7d0c92148` |
| `ChiselCode-Setup-0.6.33-macos-arm64.pkg` | 33355801 | `80493ee25a12d0453188d266ce5bc9766263debbaf95eeec8bafe8511295b3e2` |
| `ChiselCode-Setup-0.6.33-macos-x64.pkg` | 35942231 | `677c5885b3466a24f83c19721931298bafbcb42b055ae00ca176bf3eb7cabe24` |
| `ChiselCode-Setup-0.6.33.exe` | 38726199 | `0708d8402212b83ffbfea5fabfc80a29903ff58249904010ba829bc10a33594b` |

Release tested the launch of Windows x64 and Linux x64; on macOS launch is tested for runner architecture. macOS x64 built; launch on Intel has not been tested. Windows/macOS installers are not signed; system GUI installations were not launched locally. The full source set is made on Linux, macOS/Windows have the specified platform/smoke coverage. Once published, documentation is committed to a separate commit main; tag and assets did not change.
