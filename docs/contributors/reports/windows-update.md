<a name="обновление-и-перезапуск-windows-cli-0635"></a>

# Updating and restarting Windows, CLI 0.6.35

[Materials for participants](../README.md) · [Installation](../../installation.md) · [Architectural solution](../../architecture/self-update.md)

CLI 0.6.35 released from `main`. The fix separates the normal exit and the upgrade exit. After saving drafts and cleanup, the update completes the process without Explorer/`--pause`. NSIS waits for the actual exit, retains the previous EXE when blocked, records the result and opens a new application via Windows Shell.

<a name="настоящие-кадры-opentui"></a>

## Real OpenTUI footage

The footage was received by production `runOpenTuiAgent` in Windows on source `db27cde`. The destination version `9.9.9` refers to a standalone fixture: a public release with this number is not used. JSON with native spans and colors are saved next to PNG; the contents of the frames did not change. [Successful Windows script](https://github.com/TheAsrada/ChiselCode/actions/runs/39101940117) confirms the same source.

| Scenario | Frame | Original capture |
| --- | --- | --- |
| The installer has been downloaded and verified | [PNG](../../assets/windows-update/ready.png) | [JSON](../../assets/windows-update/ready.json) |
| Previous installation stopped due to busy file | [PNG](../../assets/windows-update/failure.png) | [JSON](../../assets/windows-update/failure.json) |

<a name="проверки"></a>

## Checks

Locally Linux, Bun 1.4.3: 61 passed in full files `self-update`, `update-controller`, `opentui-update`; quick profile - 358 passed. CLI/SDK build and TypeScript are successful. The new checks cover single exit, no forced exit on normal close, control transfer status, old error showing, NSIS quoting and final `/D=`. Shared NSIS include compiled makensis 3.11 on Linux; This is a test of the build, not the execution of Windows.

`Windows update regression` is launched explicitly for narrow diagnostics. In the mandatory `Native validation`, the same script is included once in the Windows job, along with the full affected test files. The full source set remains on Linux.

`tests/fixtures/windows-update.ts` assembles two temporary EXE and a real NSIS installer with a general production `update.nsh`. The first EXE launches production OpenTUI, receives fixture release metadata and downloads real bytes of this installer with verification SHA-256. The model and external network are not called in the script. After the “Restart” button, the saved protected draft, completed cleanup and exit without pause are checked. The new payload records argv and the presence of a real console. The installed bytes are compared with the payload.

A separate attempt holds the file through Windows `FileShare.Read`: the installation should fail, retain the previous bytes and show a readable reason the next time the client is launched. Then the root path and session ID are checked. The script only works on Windows and a separate temporary folder; Application registration, shortcuts, and custom skill library entries are not made. This is a test of the production replacement and restart mechanism, and not the system GUI of the entire installation wizard.

Release source - [`db27cde582d8059fb0dd6c86b2fb4ee5aa7b7d6b`](https://github.com/TheAsrada/ChiselCode/commit/db27cde582d8059fb0dd6c86b2fb4ee5aa7b7d6b). [Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/39101928434), [narrow Windows run](https://github.com/TheAsrada/ChiselCode/actions/runs/39101940117) and all four jobs [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/39102080680) are successful on this source. The final Native run passed on the first try. CI uses Bun 1.4.2 and Node 24.19.0.

| Verifying release source | Result |
| --- | --- |
| Full source set, Linux | 1247 passed, 3 skipped, 0 failed; 1250 tests in 163 files, 315.55 s |
| Evals, all categories | 14 out of 14 scenarios are successful |
| Windows platform set | 300 passed, 1 skipped, 0 failed; 301 tests in 36 files, 104.95 s |
| macOS ARM64 platform kit | 298 passed, 3 skipped, 0 failed; 301 tests in 36 files, 52.55 s |
| Narrow Windows run | 61 passed in three files; real NSIS, protected draft, waiting process, new console, saving the old EXE when blocked, showing the reason for the error, root path and session ID |
| Native Linux/macOS/Windows | Successfully installed/compiled CLI and SDK, LSP, processes, real OpenTUI, compiled creator and MCP/Skills |
| Typecheck, lint, CLI/SDK build | Successful; lint with warnings/info |

Early diagnostic runs revealed two flaws in the fixture: clicking on the native layout and reading the draft using a short Windows alias instead of the canonical project path. Fixed geometry expectation and path identity; verification of the saved protected draft remains mandatory. On source `0843e5a` the real upgrade and the new console have already passed, but the log assertion detected a production error: NSIS `FileOpen a` opens an existing file from the beginning. After waiting, `FileSeek END` is now clearly executed. Native checking on the new source confirms the preservation of earlier records. Timeouts and assertions were not relaxed; unsuccessful runs were not used for tag admission.

Play on Windows with Bun and NSIS to PATH:

```powershell
bun test tests/unit/self-update.test.ts tests/unit/update-controller.test.ts tests/unit/opentui-update.test.tsx
bun tests/fixtures/windows-update.ts
```

<a name="выпуск-cli-0635"></a>

## Release CLI 0.6.35

[CLI 0.6.35](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.35) published on October 18, 2026 and verified as latest, not draft/prerelease. Annotated tag `v0.6.35` points to `db27cde582d8059fb0dd6c86b2fb4ee5aa7b7d6b`. The tag is created after all the required successful jobs on the exact source. Production `verify-release-ci.ts` confirmed clearance before sending tag and again in [Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/39102616965); all jobs Release are successful.

All five published assets were downloaded: the sizes and SHA-256 coincided with GitHub API, the formats EXE/PKG/DEB/tgz were checked using file signatures.

The extracted DEB and CLI, installed from the published npm archive into a separate temporary prefix, showed `0.6.35` and passed the real manifest/model/tool/persistence smoke with a local provider. `update --json` published DEB received the current public release and confirmed that there is no newer version. SDK from npm is imported separately (`API_VERSION=1`), declarations are present. All three bundled skills in DEB/npm are byte-by-byte identical to the release source. npm installation under Node 24.19.0 completed with OpenTUI dependency engine warning about Node ≥26.4; launch and smoke are performed under the supported Bun 1.4.3.

| Asset | Size, bytes | SHA-256 |
| --- | ---: | --- |
| `chiselcode-0.6.35.tgz` | 5863982 | `7b5346ba795cd2a81d0539b199e931875c8565f1abde900c491e93219310a06f` |
| `ChiselCode-Setup-0.6.35-linux-amd64.deb` | 36997320 | `5e30d58cde4501b0a7fe362ab5bc5c22ba35f918ef2f99cf620b1258c640b514` |
| `ChiselCode-Setup-0.6.35-macos-arm64.pkg` | 33359804 | `ddcc047e9266449c3479d2063fe1aad37f5d8d3e5842237fb5308018bcb16078` |
| `ChiselCode-Setup-0.6.35-macos-x64.pkg` | 35944662 | `94ec0790374a83e72258395c5b61198765b6f8fd5acf5ccde4148596c7b0d34e` |
| `ChiselCode-Setup-0.6.35.exe` | 38733184 | `63fd5df49e8c571c23ef6df285a1be398aa0be3c986d2216f7592a50dbb09564` |

When moving from a hanging client to 0.6.35, close its windows and start the new Windows EXE manually once: the fix in the new binary does not change the old logic that is already working. [Recovery procedure](../../troubleshooting.md#restart-hangs-after-update).

Release tested the launch of Windows x64, Linux x64 and macOS ARM64; macOS x64 is built, running on Intel has not been tested. Windows/macOS installers are not signed. Windows update script tested by real NSIS and console processes in CI; GUI full installation wizard and physical terminals were not manually tested here. The publication results and frames are fixed by a separate commit `main`; the tag and published assets do not change.
