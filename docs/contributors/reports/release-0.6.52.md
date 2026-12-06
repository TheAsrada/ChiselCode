<a name="выпуск-cli-0652"></a>

# Release CLI 0.6.52

[Materials for participants](../README.md) · [Installation](../../installation.md) · [Update channels](../../architecture/self-update.md)

[CLI 0.6.52](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.52) published on November 10, 2026 at 20:52:50 (UTC+05:00). [Change history](../../../CHANGELOG.md#0652---2026-11-10).

The tag `v0.6.52` points to the commit `49a4924152465fb6b4cc093001413b2b1a688408` from `main`. The annotated tag object is `29077db80b0c70843f49667e41c174345bf72531`. The version matches in `package.json`, both entries `package-lock.json` and `src/version.ts`.

<a name="проверки-исходников"></a>

## Source checks

[Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/42845009983) and [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/42845009486) completed successfully on tag commit. Before sending the tag, the admission script verified all six tasks and required steps.

| Problem | Result | Duration, s |
| --- | --- | ---: |
| [Full source (ubuntu-latest)](https://github.com/TheAsrada/ChiselCode/actions/runs/42845009486/job/129930039200) | 1586 passed, 3 missed. JUnit validated 1589 tests in 203 files. Completed documentation, typecheck, lint, eval and individual UI scripts. | 484 |
| [LSP lifecycle (macos-latest)](https://github.com/TheAsrada/ChiselCode/actions/runs/42845009486/job/129930039966) | Configuration, processes, cancel, native menu and installed/compiled smoke. | 136 |
| [LSP lifecycle (windows-latest)](https://github.com/TheAsrada/ChiselCode/actions/runs/42845009486/job/129930039677) | Configuration, processes, cancel, native menu and installed/compiled smoke. | 219 |
| [Native smoke (macos-latest)](https://github.com/TheAsrada/ChiselCode/actions/runs/42845009486/job/129930039828) | Platform checks, native clipboard, installed and compiled CLI. | 393 |
| [Native smoke (ubuntu-latest)](https://github.com/TheAsrada/ChiselCode/actions/runs/42845009486/job/129930039666) | Installed and compiled CLI, OpenTUI, Arch, Fedora 43 and Ubuntu packages 24.04, script `install.sh` with corrupted download. | 243 |
| [Native smoke (windows-latest)](https://github.com/TheAsrada/ChiselCode/actions/runs/42845009486/job/129930039798) | Platform checks, native clipboard, NSIS with replacement of EXE and restart, shortcuts, installed and compiled CLI. | 897 |

Native validation took 901 seconds from creation to completion. The sum of task durations is 2372 s. The complete Linux set was completed in 426.71 seconds.

On Linux, 73 update and admission point tests, 528 quick tests, `docs:check`, typecheck, lint, clean `npm ci` and launch via PATH after installing the archive via npm and Bun in isolated directories were completed locally. Arch, Fedora 43 and Ubuntu 24.04 have been installed, updated and uninstalled with built-in skills, PATH and data persistence tested. After a corrupted boot, `install.sh` returned error SHA-256, and `chisel` launched via PATH retained the version 0.6.51.

[First Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/42844436392) and [first Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/42844436668) on `71fd339` stopped at `npm ci`. The trial local installation of Bun wrote the dependency to a temporary tarball in the manifest. The entry has been deleted and the settings have been retested in isolation.

![Frame of real OpenTUI after verification RPM](../../assets/linux-update/fedora-update.png)

In the picture, `/update` offers a command to the verified RPM. Version 0.6.53 is taken from the test fixture.

<a name="публикация-и-проверка-файлов"></a>

## Publishing and checking files

[Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/42847721796) completed in 431 seconds on the same SHA. Before publication, he re-checked the Native validation, exact composition, dimensions and SHA-256 of the draft.

| File | Size, bytes | SHA-256 |
| --- | ---: | --- |
| `ChiselCode-0.6.52-linux-x64.tar.gz` | 46380708 | `4c7a0cdbc4a7b9c752cbd9fd00098d482ad7e8b65bbbcb80a420199fcdac54d3` |
| `ChiselCode-Setup-0.6.52-linux-amd64.deb` | 39442776 | `4c7b475d820c3b07121ed320d3b45d8855dc6f0a37f9b9915fdd087a0599fcaa` |
| `ChiselCode-Setup-0.6.52-linux-x86_64.pkg.tar.zst` | 45494622 | `1167392d8c8e45699f63e05f184b3d78b664239a6c2a5c5228c5bd65e22fafc7` |
| `ChiselCode-Setup-0.6.52-linux-x86_64.rpm` | 45725930 | `580431141ee9cd36cecd2a091a55f6b3c17f8df04b2ff3ddec965a44cad65278` |
| `ChiselCode-Setup-0.6.52-macos-arm64.pkg` | 33460183 | `38c883e7502cb9bd00098172ce65049725c2c767c4ac7a3ac1cbfec386583e81` |
| `ChiselCode-Setup-0.6.52-macos-x64.pkg` | 36042417 | `fcecf066fcecf171dcc68e54791f41cc55f6cfd2266c9baa353b7363f40435c5` |
| `ChiselCode-Setup-0.6.52.exe` | 38794683 | `c4fc3da7de8618d533dd1ec7968a7668207ee9ee124e97b136c372e107fa6986` |
| `SHA256SUMS` | 1073 | `e44fa7d1681d833e1ffa08db9c3d03d9cff50935a8b66b3a8b1f89ea1661df89` |
| `chiselcode-0.6.52-aur.tar.gz` | 716 | `2b324f37fa4f2aaa1aa04b5ef51d735e85711baa96807bb5c5b15c1ee39a6d55` |
| `chiselcode-0.6.52.tgz` | 5962343 | `20caeab6f9e89e09d8a48cef62df654ffa1835b4ba846ccea5759dd5354b6aa4` |
| `chiselcode.rb` | 571 | `b98b848aa74ab990cb5d345a909e17af810bc50e53c4ab275348437ce55a7497` |
| `install.sh` | 2730 | `0f6020454f9e787b2c181a74ac3468ba74dd430bdd3437208bfbcec7a3596f75` |

All 12 files were downloaded from GitHub. For them, the sizes of SHA-256 from API coincided. `sha256sum -c SHA256SUMS` verified the files listed in the manifest. The binary from DEB, RPM, Arch package and portable archive has one SHA-256 `e0ad018cbc6860213272be59bfad813df481ba80b9378a343321ae98075f0a08`.

Installation from the published `releases/latest/download/install.sh` took place in a separate home directory. Tested PATH, version, SHA-256 of the installed binary, loading the built-in skill and `chisel update --json`. The published archive is installed via a direct link via npm and Bun into separate directories. In both cases, the launch from PATH and the declaration SDK were checked. The Homebrew formula has passed Ruby syntax validation. In the formula and recipe AUR the archive of the tag and its SHA-256 are checked. The recipe AUR was compiled via `makepkg` with an archive from the Release workflow, `pacman -Qp` confirmed the name and version of the package.

<a name="границы-проверки"></a>

## Verification limits

The full set of initial tests were run on Linux. macOS and Windows have passed platform sets and smoke in CI. Manual installation of published EXE and PKG, running on Intel Mac and installation via Homebrew were not performed. Installers released without signature, PKG without notarization. The Linux distribution is designed for x64 with glibc, Linux ARM64 and musl have not been tested.

The npm/Bun archive and recipes are available via GitHub Releases. Publishing by name requires access to the npm registry, a separate Homebrew tap, or the AUR maintainer account.
