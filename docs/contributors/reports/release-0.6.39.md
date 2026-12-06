<a name="выпуск-cli-0639"></a>

# Release CLI 0.6.39

[Participant Materials](../README.md) · [Installation](../../installation.md) · [Diagnostics `web_fetch`](web-fetch-diagnostics.md)

[CLI 0.6.39](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.39) published October 23, 2026. The release contains diagnostics for HTTP failures and `web_fetch` incomplete static content, as well as UTF-8 safe pruning of tool results previews.

Release source - `88aa84e5d642a4b683c6096f6062bf4add371ca5`, prepared and sent directly to `main`. Annotated tag `v0.6.39` points to this source. Publication ended October 23, 2026 at 05:09 UTC.

<a name="проверки-release-source"></a>

## Release source checks

[Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/39902902208) completed successfully on the exact release source. All four required jobs passed: full Linux source and smoke for Ubuntu, macOS and Windows.

Full source on Ubuntu and Bun 1.4.2: 1339 successful tests, 3 passes, 0 errors, 11991 expectation checks; a total of 1342 tests in 170 files in 323.31 s. On Linux, three platform checks are missed: the system clipboard, CMD commands, and Windows Python output. Typecheck, lint, eval and OpenTUI/extension fixtures also completed successfully. Native smoke compiled CLI/SDK and checked installed and compiled options, including LSP, MCP, skills, extensions, tools and Windows update.

Bun is not installed in the current execution container, so local commands were not run. Source, native and installer builds are done by GitHub Actions on pinned Bun 1.4.2.

<a name="публикация-и-проверка-файлов"></a>

## Publishing and checking files

[Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/39903857676) successfully completed all six jobs. GitHub Release API confirmed the published release without draft/prerelease, tag `v0.6.39` and five uploaded files.

All five files were downloaded from GitHub Releases. The sizes matched the release metadata, and the SHA-256 of each matched the value from the `chisel update --json` published Linux binary.

| Asset | Size, bytes | SHA-256 |
| --- | ---: | --- |
| `ChiselCode-Setup-0.6.39.exe` | 38739107 | `d68b3ef355866a4790edf1ccac82abfe1b7c2a49b948aff3f49a9954b8c58f4b` |
| `ChiselCode-Setup-0.6.39-macos-arm64.pkg` | 33374559 | `ca65316f654505196e76f7b4e7df0772babc975e2a9513bd3069fed07239384b` |
| `ChiselCode-Setup-0.6.39-macos-x64.pkg` | 35963917 | `20434206a591e2e3e5fabaad20c0ce09a375f9d0ecec699f62b2759b590d53a2` |
| `ChiselCode-Setup-0.6.39-linux-amd64.deb` | 37011882 | `97e37781f4382b45588017634acdf905959d8fa4b633d713bf99630c459ab3cc` |
| `chiselcode-0.6.39.tgz` | 5882438 | `4198df7547d5e9a9a99420d9245e0c28b2a2808e4a5b67d96d371168a2e311e5` |

Extracted from the published DEB binary showed `0.6.39`. His `update --json` reported `current` and `latest` `0.6.39`, `updateAvailable: false` and all five published assets. The npm archive contains `chiselcode@0.6.39` and public declarations extension SDK.

Native CI ran on three operating systems. The macOS x64 package was built, but there was no separate launch on a physical Intel Mac; GUI installers were not launched manually. Workflow does not sign installers. The full source suite was not re-run for each delivery format.
