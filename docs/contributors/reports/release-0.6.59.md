<a name="выпуск-chiselcode-cli-0659"></a>

# Release ChiselCode CLI 0.6.59

[Materials for participants](../README.md) · [Installation CLI](../../installation.md) · [Change history](../../../CHANGELOG.md)

Issue published November 27, 2026 at 05:50:24 UTC. The tag `v0.6.59` points to the commit `ff08517ca5e98b9e5e9ceb40a5a9bb995a5a7181` from `main`. [Release](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.59) · [Initial commit](https://github.com/TheAsrada/ChiselCode/commit/ff08517ca5e98b9e5e9ceb40a5a9bb995a5a7181).

<a name="системный-промпт-gpt62"></a>

## System prompt GPT‑6.2

Sol, Astra and known aliases receive an adaptation of the universal prompt. The universal basis for other models is stored byte by byte. The main agent and assistant select a profile according to their model. The ChatGPT provider transmits the selected prompt GPT‑6.2 with the first message `developer`. [Profiles and assembly of prompt](../../architecture/system-prompt.md) · [Responses thread](../../architecture/chatgpt.md#flow-of-responses).

<a name="проверки"></a>

## Checks

- On Linux, 546 quick and 26 target tests, typecheck, lint, documentation check and assembly CLI and SDK were completed. Seven mock coding evals confirmed the selected text and its SHA‑256 in the report.
- Quick CI and all six required Native validation tasks passed on the release commit. The complete set on Linux included 210 files: 1643 successful tests, 3 platform passes. Installed and compiled smoke took place on Linux x64, macOS arm64 and Windows x64. [Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/45946652093) · [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/45946652104).
- The local HTTP script checked the profile GPT‑6.2 in the main request, the alias in the helper and the universal text in GPT‑6.1. From the installed npm package, the local compiled CLI and the published Linux binary, the assistant script with selecting a model and reading a file was also passed through. The quality of responses was not measured in live models.

<a name="публикация"></a>

## Publication

Six installers, a portable Linux x64 archive, an npm archive with SDK, an installation script, Homebrew recipes and AUR and `SHA256SUMS` have been published. All 11 records from `SHA256SUMS` matched the downloaded files. For all 12 files, names, sizes, download status and SHA‑256 were checked against GitHub API. The version `0.6.59` is confirmed on the downloaded Linux binary. [Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/45947914461) · [Checksums](https://github.com/TheAsrada/ChiselCode/releases/download/v0.6.59/SHA256SUMS).

Windows and macOS installers published without signature, macOS PKG without notarization. The macOS x64 package is built, running on Intel Mac has not been tested. The Linux distribution is designed for x64 with glibc. The npm archive and recipes are available in the GitHub Release files.
