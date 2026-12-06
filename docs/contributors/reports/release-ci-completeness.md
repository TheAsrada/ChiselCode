<a name="полнота-ci-и-допуск-к-публикации"></a>

# Completeness of CI and permission for publication

[Materials for participants](../README.md) · [Inspection procedure](../testing.md) · [Development](../../development.md)

The code source being checked is `82e3e7b9a41b27b8778b519954bc2778e798d051`, the base is `f7d857c9ae3ac6d3e3d62ac124eecfb10f87052a`. The version CLI remains 0.6.49. The task changes the CI and the order of admission to publication; the new release was not launched. Menu changes and tool cycle fixes have been saved. Subsequent addition to the report changes only Markdown.

<a name="найденные-пробелы"></a>

## Gaps found

Push code only launched Quick CI with a fast profile. Full Native validation required manual launch, so green regular CI did not mean passing the entire source set. Release already required six successful native jobs at the exact source, but checked their general status without the required steps and confirmation of the JUnit composition.

The full Linux run skips the native clipboard because the headless runner does not have a desktop clipboard. This file was not included in the additional source subset Windows/macOS: the previous matrix did not execute its only case at all. Also, build jobs re-resolved the tag name, and CI was only checked before starting builds.

<a name="текущий-порядок"></a>

## Current order

Each code push in main runs Quick CI and all six Native validation jobs. The complete source set is performed once on Linux with the direct command `bun test`; a separate script checks JUnit against the current test/spec files in `tests/unit` and `tests/integration`. Partial quick report, missing file, empty/truncated XML, errors or completely skipped regular file are not accepted. The only exception to the whole file is clipboard on Linux; the same file has been added to Windows/macOS native jobs.

Release takes the last main run on the exact SHA, automatic or manual, and checks the required steps of each job. Skipped/missing steps and new pending/failed run block publication. All builds and publishing use one saved SHA; Before transferring the draft to a public release, the CI check and resolution of the tag into this SHA are repeated.

PR saves quick checks. Changes only to Markdown and docs/assets are checked by Docs CI; To release on such a source, you need manual Native validation with `platform=all`. The full catalog of external LSP backends, paid live evals and extended SDK harness remain separate checks for changed behavior. The general source set is not declared as a full run on three OS: native deliveries, LSP lifecycle and selected platform source files are executed on Windows/macOS.

<a name="проверки"></a>

## Checks

Locally on Linux/Bun 1.4.2:

- JUnit spot checks and release gate: 12 pass, 0 fail, 251 assertions. Partial report, missing files and steps, incorrect SHA, old green run with new unsuccessful one, binding of assemblies to verified source and re-acceptance before publication were checked.
- Quick profile: 505 pass, 0 fail, 3731 assertions, 53 files, 1.76 sec. The new report check works without processes, servers and GUI.
- Typecheck, build and actionlint of all workflows are successful. Lint is successful with the previous 416 warnings and 58 infos. Documentation: 138 pages, 1550 local links, 0 errors.
- A real JUnit Bun with five successful cases and a Linux clipboard skip accepted with the corresponding file list. A partial report that has been checked against the entire source inventory is rejected.

Push source launched [Native validation 41640053713](https://github.com/TheAsrada/ChiselCode/actions/runs/41640053713) automatically, without workflow dispatch. [Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/41640053734) and [Docs CI](https://github.com/TheAsrada/ChiselCode/actions/runs/41640053269) are successful.

Native validation completed successfully on the first try, without rerun:

| Job | Actual result |
| --- | --- |
| `Full source (ubuntu-latest)` | 1517 pass, 3 platform skips, 0 fail; 192 files, 385.68 pp. The JUnit check confirmed 1520 cases from all files. Documentation, typecheck/lint, 14 offline evals and both additional source UI-fixtures are successful. |
| `Native smoke (ubuntu-latest)` | Installed/compiled CLI and SDK, real LSP, shell, helpers, worktrees, background processes and native OpenTUI are successful. |
| `Native smoke (macos-latest)` | Additional source subset: 467 pass, 3 platform skips, 0 fail; 59 files, 105.66 pp. Installed/compiled smoke are successful. |
| `Native smoke (windows-latest)` | Additional source subset: 469 pass, 1 platform skip, 0 fail; 59 files, 351.55 pp. The current NSIS updater/launcher and installed/compiled smoke are successful. |
| `LSP lifecycle (macos-latest)` | 56 pass, 0 fail; 8 files, 77.64 sec; installed/compiled menus are successful. |
| `LSP lifecycle (windows-latest)` | 56 pass, 0 fail; 8 files, 111.91 sec; installed/compiled menus are successful. |

The logs of both platforms contain a successful native clipboard case: Unicode copy/paste, linebreak normalization and editor saving. The full source remains a Linux check; subset and smoke Windows/macOS are not declared to be a repeat of the entire source set.

A real call to `GITHUB_REPOSITORY=TheAsrada/ChiselCode bun scripts/verify-release-ci.ts` while queuing this source failed `queued/null`. The old green native run of another commit was not accepted. After completing the same automatic run, the command completed successfully and confirmed the six required jobs and all 42 required steps on `82e3e7b9a41b27b8778b519954bc2778e798d051`.

The release workflow was checked through actionlint and unit contracts YAML: checkout against the saved SHA, mandatory jobs dependencies, tag verification and re-gate before publication. This publication, the creation of a draft/tag, the complete external directory LSP, paid live evals and running macOS x64 on Intel were not performed in this task.
