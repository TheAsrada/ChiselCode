<a name="выпуск-chiselcode-cli-0655"></a>

# Release ChiselCode CLI 0.6.55

[Materials for participants](../README.md) · [Installation CLI](../../installation.md) · [Depth of reasoning](../../model-picker.md#depth-of-reasoning)

Release [CLI 0.6.55](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.55) is built from commit [`2b3847a919ba`](https://github.com/TheAsrada/ChiselCode/commit/2b3847a919bab7a6da801ea20ce38f6abc26acb6).

<a name="глубина-рассуждений"></a>

## Depth of reasoning

`/effort` reads the levels available for the active model. The session stores an explicit selection in `reasoningEfforts` for the “profile + model” pair. Auto leaves the effort field out of the request. The snapshot at the time of sending applies to all tool rounds and to the pending message in the queue.

The local HTTP script with real OpenTUI confirmed that changing the level after a message is queued only applies to the next send. When switching between two profiles with the same model, each profile received its own level. Checked returning focus and draft using Esc, using arrows and Enter, quick selection and reset. [Frame 80×24](../../assets/reasoning-effort/effort-80x24.png).

The tests verified the actual JSON bodies `reasoning_effort`, `output_config.effort` and `reasoning.effort`. For models without support and with Auto, the field is absent. Live GPT‑6.2 Sol via subscription not verified: available login did not provide ChatGPT account ID.

<a name="проверки-перед-тегом"></a>

## Checks before tag

- Locally on Linux, 47 point tests, 534 quick profile tests, typecheck, lint, help checking, building and opening `/effort` in Linux PTY 80×24 on compiled CLI and from the installed npm archive were completed.
- Successful [Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/44996970575) and [Docs](https://github.com/TheAsrada/ChiselCode/actions/runs/44996428662).
- [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/44996970551) passed on the original release commit. Linux performed a full set of source tests (1608 passed, 3 missed, 205 files) and smoke deliveries. Windows x64 (539 tests passed, 2 missed) and macOS arm64 (538 passed, 3 missed) performed platform checks, LSP and smoke installed and compiled CLI. The `verify-release-ci.ts` script confirmed all six required jobs and their steps.

The first run on commit `2841deb` found that the autocomplete scroll test was calculating the position of `/resume` using the same number of commands. The test checks the position against the actual registry and still checks that the selected command is visible beyond the first page. [First run](https://github.com/TheAsrada/ChiselCode/actions/runs/44996428727).

<a name="публикация"></a>

## Publication

[Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/44998050136) published six installers, a portable Linux archive, an npm archive with SDK, an installation script, Homebrew recipes and AUR and `SHA256SUMS`. For all 12 downloaded files, the status, size and SHA-256 were checked on GitHub API. 11 files from `SHA256SUMS` passed `sha256sum -c`.

| File | Size, bytes | SHA-256 |
| --- | --- | --- |
| `ChiselCode-0.6.55-linux-x64.tar.gz` | 46388110 | `e92598827b9c81de18a27ea0e0c03d279dbb835207ec647c6b7c8e0255d1524d` |
| `ChiselCode-Setup-0.6.55-linux-amd64.deb` | 39451288 | `10ecb917fb3d455cec677c8d9fb660b3e325fdb0b36033d506db76975a343c47` |
| `ChiselCode-Setup-0.6.55-linux-x86_64.pkg.tar.zst` | 45495137 | `99155c3aebc11170b74035e40a47a3eb0019cdcdd236a7b9b6f25e740b6bcb27` |
| `ChiselCode-Setup-0.6.55-linux-x86_64.rpm` | 45625418 | `b1f43528bd9bf301dae5628100a14a7148c95fbe7efbd63fe13a9a208915b64f` |
| `ChiselCode-Setup-0.6.55-macos-arm64.pkg` | 33471443 | `a3fd82e209cb71774deb01317e41e139ced7c1e50ef59c693eedf17c872fcd4b` |
| `ChiselCode-Setup-0.6.55-macos-x64.pkg` | 36055082 | `1a0f5f63a8ffcf2429753014765b07777d7afc1b694df0d694a1af2b7421a0d8` |
| `ChiselCode-Setup-0.6.55.exe` | 38807720 | `61525d3f741a61329990079e1d571cfecf437d00bc6815597e8c51d1a8ac5538` |
| `SHA256SUMS` | 1073 | `b7057098b388c1c65a7e9f1222441902a81e841d160657e1094b590fd775bd9d` |
| `chiselcode-0.6.55-aur.tar.gz` | 718 | `af364bf940cc59a148cc95f21d8eaea87209e699f20ff0989b9222546b66ddf1` |
| `chiselcode-0.6.55.tgz` | 5971995 | `e819cdddfc7af380569cb40ccd07e48f11d0bf7ff36b8cd2b6aac2ad7d1c27cf` |
| `chiselcode.rb` | 571 | `49904f2b4bebb07af2b3c6ec01ed20194f334195a3df1579f7c4ad7697cc8a45` |
| `install.sh` | 2730 | `3cdb484b0fa93fce234e45ce56d91afdaf335af83bd8a41a8e1315848c2a6385` |

<a name="границы-проверки"></a>

## Verification limits

Windows and macOS installers were released without a signature. macOS PKG without notarization. The macOS x64 package is built, running on Intel Mac has not been tested. The Linux distribution is designed for x64 with glibc. The npm archive and recipes for Homebrew and AUR are published as GitHub Release files.
