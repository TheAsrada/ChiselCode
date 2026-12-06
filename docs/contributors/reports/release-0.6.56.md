<a name="выпуск-chiselcode-cli-0656"></a>

# Release ChiselCode CLI 0.6.56

[Materials for participants](../README.md) · [Installation CLI](../../installation.md) · [Working copies](../../worktrees.md)

[CLI 0.6.56](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.56) published by 23.11.2026 at 20:32:59 (UTC+05:00). The tag `v0.6.56` points to [, a commit of `084dcbdf2f64`](https://github.com/TheAsrada/ChiselCode/commit/084dcbdf2f64509f01c397651ade0750927b88fb) from `main`. [Change history](../../../CHANGELOG.md).

<a name="рабочие-копии-во-время-запроса"></a>

## Working copies at time of request

The manager receives the list and diff separately from the conversation queue. When holding a registry lock, Esc closes the window and cancels the wait. The integration test holds the local provider's response and confirms that the request completes after the menu is closed. Creation, transfer, deletion and opening use the standard tab execution loop. [Manager device](../../architecture/worktree-manager.md#interface-action-path).

<a name="проверки"></a>

## Checks

- On Linux, we completed 536 quick tests, Git and real OpenTUI spot tests, typecheck, lint, documentation checks, and CLI and SDK builds.
- Testing on Linux PTY 92x28 confirmed loading the list during the request, closing via Esc and completing the response. The script was run on the compiled CLI and from the installed npm archive.
- All six required jobs were completed on the original commit. The full set of initial tests were run on Linux (1612 passed, 3 missed, 206 files). Platform checks and launch of the installed and compiled CLI were performed on Linux x64, Windows x64 and macOS arm64. [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/45202617059).

In the first matrix, Windows went through functional steps, including a working copy manager. The 15-minute limit stopped the loading of the artifact. Replay stopped updating status on platform checks. For the final initial commit, the overall Windows limit has been increased to 20 minutes. [First run](https://github.com/TheAsrada/ChiselCode/actions/runs/45191613919/attempts/1).

<a name="публикация"></a>

## Publication

Six installers, a portable Linux archive, an npm archive with SDK, an installation script, Homebrew recipes and AUR and `SHA256SUMS` have been published. The sizes of 12 downloaded files and SHA-256 were checked with GitHub API. All 11 entries from `SHA256SUMS` were verified. The version and script for closing the menu during a request in PTY were tested on the published Linux binary. [Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/45205240815).

| File | Size, bytes | SHA-256 |
| --- | --- | --- |
| `ChiselCode-0.6.56-linux-x64.tar.gz` | 46397231 | `1f0fbcabd91e1831e77de4d0c780068717289ec7c0153d172eefa6887fe7d17f` |
| `ChiselCode-Setup-0.6.56-linux-amd64.deb` | 39459056 | `82a26df24842aa2e42d0f94576bde506e0b9435e2f1bfe8b42ee27b4d6edfb21` |
| `ChiselCode-Setup-0.6.56-linux-x86_64.pkg.tar.zst` | 45495687 | `60b7e02f026f40aaa301c238bcb9a9395c62286a2bb5897b2fc91d1c31a2e044` |
| `ChiselCode-Setup-0.6.56-linux-x86_64.rpm` | 45630094 | `a319a5913aa9e6635c0266a82d4f7f6a63ebf98c4de39257df7baaa9be293301` |
| `ChiselCode-Setup-0.6.56-macos-arm64.pkg` | 33481994 | `9538b710d7e1ec68d67ca85fe4b231e27df378e081d1900368db4d807d89bc2c` |
| `ChiselCode-Setup-0.6.56-macos-x64.pkg` | 36064684 | `5d9aa552f1ece9f5ee973c31010919e666760d842a434f85b2adf8394d434ee0` |
| `ChiselCode-Setup-0.6.56.exe` | 38805855 | `b9e83877711a9f23f208fc953027ce1583968e908d3056502d9bbb0b8038aaac` |
| `SHA256SUMS` | 1073 | `32c6fc33d09b2a7aadf46e43f16547e46a90fe7796e7ac6f2aba8c5dd0a08a62` |
| `chiselcode-0.6.56-aur.tar.gz` | 714 | `2810c8ae6f9cc93660e45c09a16a37d28f9f35df5c922ceea30c44063d49b85f` |
| `chiselcode-0.6.56.tgz` | 5978820 | `c45b6de04717cca56eedd01a9379a641b98bad1ef073c137a9ee97ebf55a8fc7` |
| `chiselcode.rb` | 571 | `0cb24340b6eff23e4b4b6b266a9cc8038acef758cd163f452a1d621faf1e350e` |
| `install.sh` | 2730 | `21f5bbd672566f950b4f620ecd4605ed0a4d97db0f3b9dcd4479d1f6f13e6608` |

<a name="границы-проверки"></a>

## Verification limits

Windows and macOS installers are published without a signature. macOS PKG without notarization. The macOS x64 package is built, running on Intel Mac has not been tested. The Linux distribution is designed for x64 with glibc. The npm archive and recipes for Homebrew and AUR are available as GitHub Release files.
