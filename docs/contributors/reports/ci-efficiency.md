<a name="ci-сокращение-повторов-и-быстрый-профиль"></a>

# CI: Reduce Repetitions and Fast Profile

[Materials for participants](../README.md) · [Inspection procedure](../testing.md) · [Development](../../development.md)

Changes were made after CLI 0.6.31 directly in main. Verified code source - `5b34cef03c9a66e90aec7a2dac9e91b67783761d`; subsequent editing of the report changes only Markdown. The version and published tag have not changed; the separate release was not launched.

<a name="изменения"></a>

## Changes

Regular push uses Quick CI and a profile of 38 test files without servers, child applications and OpenTUI renderer. It contains 343 checks for permissions/SSRF, provider contracts, compaction/tool ​​pairs, extension lifecycle, configuration and interface state. `bun run test`/`npm test` use fast profile; `bun test` and `bun run test:full` keep the entire set.

Native validation is launched manually: one full source set on Linux and three native smoke. These are four jobs instead of nine, without three repetitions of the full source set and the full server directory on each push. Installed package and compiled CLI perform various short delivery checks. Complex processes, helpers, worktrees and UI remain in source tests; The extended installed/compiled UI harness is available separately when changing bundling/SDK. The full catalog LSP is launched separately when changing backends/provisioning, with the ability to select languages. The exact map and platform restrictions are given in [check order](../testing.md).

In two crash tests of packages, after the real SIGKILL and the confirmed exit of the worker, the age of its isolated lock is set. This eliminates two 30 second waits; recovery, atomic commit boundaries and replay prohibition are checked by the previous assertions. Production lock/deadlines have not changed. All original test files are saved.

Release requires the latest successful manual Native validation on the exact SHA tag. Quick CI, old SHA, missing jobs and GitHub error API are not suitable. Repeating the full set in Release has been removed; builds undergo a short run and version check. Package downloads are cached, not user data.

<a name="измерения-и-проверки"></a>

## Measurements and checks

Local fast profile: 343 pass, 0 fail, 2859 assertions, 38 files, 908 ms (Linux/Bun 1.4.2; previous run - 888 ms). This is the duration of tests with module loading; preparation of CI runner, npm install, typecheck/lint/build is not included in it.

Modified real process tests: 4 pass, 23 assertions, 1.86 seconds on Linux; two crash points took 249 and 259 ms. Not directly comparable to Windows runner speed.

Base: [CI release 0.6.31](https://github.com/TheAsrada/ChiselCode/actions/runs/38749466513), source `3d61b6a`, final attempt 2. Windows Quality took 33:54, source tests inside - 12:48, UI packaging - 7:29, installed CLI - 3:22, compiled CLI - 2:56. The sum of six successful jobs is 82:52 runner minutes, excluding unsuccessful attempts. These numbers describe the old scheme and are not a promise to speed up the current native run.

<a name="промежуточные-отказы"></a>

## Intermediate failures

The initial attempt to just parallelize the old matrix did not solve the cost of iterations. In [run 38762092668](https://github.com/TheAsrada/ChiselCode/actions/runs/38762092668), source `eaf584b`, macOS PHP download returned HTTP 502. Added one limited retry of initial preparation after cleanup, without repeating assertions/activation.

In [run 38763775890](https://github.com/TheAsrada/ChiselCode/actions/runs/38763775890), source `16e7ad8`, Windows UI packaging lost the early command to mount and focus prompt: `Settings did not open`. Fixture now waits for ready input and explicitly focuses the field; The script was run on Linux in source and compiled versions. Its functional assertions and deadline are preserved.

[Run 38764815910](https://github.com/TheAsrada/ChiselCode/actions/runs/38764815910), source `0022034`, canceled due to decision to shorten full runs. These runs are not issued as a successful final native matrix.

Final [Quick CI 38767175942](https://github.com/TheAsrada/ChiselCode/actions/runs/38767175942) on `5b34cef`, attempt 1: success. The only job `Fast checks` completed in 25 seconds (16:13:35–16:14:00 UTC, 15.10.2026), including setup/cleanup. Inside: 343 pass, 0 fail, 2859 assertions, 38 files, 1210 ms; typecheck - 3 seconds, lint - 2, build - 1, installing dependencies - 5. These steps durations are rounded by GitHub to seconds. Locally, we also passed typecheck, lint (existing warnings were saved), build/CLI version, actionlint of four workflows and checking of 110 relative links/anchors in eight Markdown.

The complete new native matrix, the LSP catalog and the positive real release gate check were not run in this task; Windows/macOS crash harness changes have not yet been confirmed. The real GitHub API previously confirmed gate's refusal to accept an incomplete run; his new contract is tested by four unit tests inside the quick profile. No new release requested.
