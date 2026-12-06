<a name="выпуск-chiselcode-cli-0653"></a>

# Release ChiselCode CLI 0.6.53

[Materials for participants](../README.md) · [Installation CLI](../../installation.md) · [Diagnostics of commands](../../background-tasks.md#reason-for-ending-a-normal-command)

Issue: [CLI 0.6.53](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.53). The tag `v0.6.53` points to the source [`c351ccd9048b8eada963fb8b7777748be8be9ff7`](https://github.com/TheAsrada/ChiselCode/commit/c351ccd9048b8eada963fb8b7777748be8be9ff7). Work done in `main`; Documentation of the results is published as a separate commit after release.

<a name="что-изменилось"></a>

## What has changed

`ManagedOutcome` remains the only observed outcome of the process. Foreground and HostSandboxExecutor use a common conversion to the tool's result: code or `null`, signal, reason, specified limit, measured wait, and cleanup. The cleared ProcessLog is stored separately from the summary. The reason remains in the model message after transferring the log to artifact; A full log capture is different from an incomplete log capture. Capture failure with exit 0 is not considered a success. Approvals, cancellation status, cleanup and security locks are saved. A confirmed output is not overwritten by a later AbortSignal or hook.

References: [OpenCode 2.2.7](https://github.com/anomalyco/opencode/releases/tag/v2.2.7) and [patch #62141](https://github.com/anomalyco/opencode/pull/62141). In its notice, the timeout time is taken from the specified limit, and the conditional code `128 + N` can be calculated for the signal. ChiselCode stores the observed signal and exit code separately and measures the wait separately from the limit and cleanup. The Store PowerShell 7 fix applies to running pwsh in OpenCode; ChiselCode retains the standard CMD transport, tested on Windows.

Public ToolExecutionResult and SDK are not changed. Optional data is located in `details.shell`. Checked the message to the provider after offload, serialization of the result via SessionV3Schema, the result without a new field and hooks. Installed/compiled SDK smoke kept external extensions working.

<a name="проверки-перед-тегом"></a>

## Checks before tag

[Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/43029679867) and all six jobs [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/43029679848) are successful on release source. The `verify-release-ci.ts` script validated each required job and step before sending the tag; Release re-qualified before assembly and publication.

| Job | Result | Duration, s |
| --- | --- | ---: |
| [Full source (ubuntu-latest)](https://github.com/TheAsrada/ChiselCode/actions/runs/43029679848/job/130553367942) | Successfully | 491 |
| [LSP lifecycle (macos-latest)](https://github.com/TheAsrada/ChiselCode/actions/runs/43029679848/job/130553367731) | Successfully | 180 |
| [LSP lifecycle (windows-latest)](https://github.com/TheAsrada/ChiselCode/actions/runs/43029679848/job/130553367672) | Successfully | 245 |
| [Native smoke (macos-latest)](https://github.com/TheAsrada/ChiselCode/actions/runs/43029679848/job/130553367853) | Successfully | 464 |
| [Native smoke (ubuntu-latest)](https://github.com/TheAsrada/ChiselCode/actions/runs/43029679848/job/130553368237) | Successfully | 294 |
| [Native smoke (windows-latest)](https://github.com/TheAsrada/ChiselCode/actions/runs/43029679848/job/130553367308) | Successfully | 738 |

Native validation took 758 seconds from creation to completion; the sum of the durations of jobs is 2412 s.

| OS | Actual Coverage |
| --- | --- |
| Linux | Full source: 1592 passed, 3 skipped, 0 failed, 203 files, 432.03 s. JUnit completeness check succeeded. Installed/compiled CLI and SDK, real runtime, Linux packages/curl lifecycle and native UI smoke are successful. |
| macOS arm64 | Platform set: 535 passed, 3 skipped, 0 failed, 69 files. Full shell-runtime/background-process, LSP lifecycle, installed/compiled CLI and SDK, native UI smoke are successful. |
| Windows x64 | Platform set: 537 passed, 1 skipped, 0 failed, 69 files. Standard CMD, Unicode, both diagnostic paths, LSP lifecycle, updater/NSIS, shortcuts, installed/compiled CLI and SDK, native UI smoke successful. |

The general shell harness runs real processes through foreground and fallback: exit 0/7, POSIX SIGTERM with `exitCode=null`, timeout with partial output, cancel, close capture error on exit 0, capture limit on fast exit and long UTF-8 log. Checking the logs does not replace the command code with supervisor code.

Locally on Linux, 48 runtime/process/workspace point tests were passed (2 Windows-only tests were skipped), full shell file re-check after race clarification (10 passed, 2 skipped), background-runtime fixture, typecheck, lint, build and docs:check. `bun run test:fast`: 528 passed, 0 failed. The first local fast run gave 527 passed and one ChatGPT Responses test failed; Separately, all 10 tests of the file and the next fast run passed. The cause of the single failure was not reproducible; checks were not disabled.

The first push `56dbbd1` passed Quick CI; its incomplete Native validation has been replaced by a new push with clarification of the capture limit race. Only the results of `c351ccd` were used for admission.

<a name="публикация-и-проверка-файлов"></a>

## Publishing and checking files

[Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/43031636611) completed successfully in 187 seconds on the same SHA. Six CLI installers, a portable Linux archive, install.sh, Homebrew/AUR recipes, an npm archive SDK and SHA256SUMS have been published.

| File | Size, bytes | SHA-256 |
| --- | ---: | --- |
| `ChiselCode-0.6.53-linux-x64.tar.gz` | 46381124 | `b2cfaa159e12add31a4a753a19d154a6440ba50a5279f0f5ad324a77566b61b7` |
| `ChiselCode-Setup-0.6.53-linux-amd64.deb` | 39444148 | `37ef7ac6079fc071c73e655e61ff53e46c8366c07380f9210cf2a2826d0ad136` |
| `ChiselCode-Setup-0.6.53-linux-x86_64.pkg.tar.zst` | 45483222 | `e93ac510cb6fee161ecfd6f87771030627082cad5502938768690d0756fe1d79` |
| `ChiselCode-Setup-0.6.53-linux-x86_64.rpm` | 45615598 | `7aae6104c64cbfa01f39691b613feaba5909121a78881d192c11533f500a47ea` |
| `ChiselCode-Setup-0.6.53-macos-arm64.pkg` | 33461332 | `65c9592892a2d89cf104efe03aa85296cf0baef10656dc0ea38e3725093f7736` |
| `ChiselCode-Setup-0.6.53-macos-x64.pkg` | 36044542 | `934678e3cb2a008ddf91b8c01db8a819b2ba20ec0db77e6b462a60654c8a02bb` |
| `ChiselCode-Setup-0.6.53.exe` | 38797290 | `a4b8bc6c37cc838955a02b98fc87c1a40b6d9c8ffd64ce899d8a0c4524619364` |
| `SHA256SUMS` | 1073 | `4910b9b0f967f7ea3dd4e34285fb8360c1566776a23d64f77edff1852c5754b9` |
| `chiselcode-0.6.53-aur.tar.gz` | 713 | `88b2753fbbbce66c46f71628fa547832ba0a89dfd07f1e2bc31354e19cf72740` |
| `chiselcode-0.6.53.tgz` | 5963894 | `f8399aa78c0f72086806beba8a71d87babb66335b904bc00c8cb8d43c7f3bfc1` |
| `chiselcode.rb` | 571 | `456f1ed8a8fa87769c35288fd59896b639ab4ba1c537dd6744d448b2c7bfb642` |
| `install.sh` | 2730 | `976a82167edf58f102c1991a6b1cf570aa56e0f99d5a6251c2f69c92d7fcb05f` |

All 12 files were downloaded from the published Release. Independent verification with API confirmed the exact names, `uploaded`, dimensions and SHA-256, including the SHA256SUMS itself. `sha256sum -c SHA256SUMS` confirmed all 11 files listed. Local gh does not support `--slurp`, so independent reconciliation of API is done via Python; the regular assets check in Release is successful.

The binary from the portable Linux archive and DEB have the same SHA-256 `91794c1b60d95fdb6e8fc6fd2c6eaf482eae7e2069d7c9873b7a68ba81019af9`. Both are running and showed `0.6.53`. The downloaded compiled payload passed the manifest-cli: gateway SSE → tool → model → persisted source.

The published `chiselcode-0.6.53.tgz` is installed via npm into an isolated directory; CLI showed `0.6.53`. External SDK fixture passed on the installed package: author’s independent compilation of declarations, loading and trust, import/read/write/Plan, hooks, refusal of a modified asset and recovery. SDK is taken from the downloaded archive, without importing neighboring kernel sources.

<a name="границы-проверки"></a>

## Verification limits

The full source set was run on Linux; Windows/macOS performed platform sets and smoke. The POSIX signal is not carried over to Windows as a fictitious numeric code. Manual installation of the downloaded EXE and PKG was not performed; macOS x64 is built, but running on Intel Mac has not been tested. The installers are not signed, macOS PKG is not notified. Linux delivery - x64 with glibc.

The npm package with SDK is published as a GitHub Release asset and verified for installation. There is no publication in the npm registry: the channel is not configured in workflow, `npm whoami` in the environment returned `ENEEDAUTH`. Homebrew/AUR recipes published in Release; publishing to a separate tap or AUR was not performed.
