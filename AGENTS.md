<a name="правила-работы-по-поручению-владельца"></a>

# Rules for working on behalf of the owner

- Work directly in `main`. Do not create branches, development worktrees, or PRs until the owner explicitly changes this rule.
- Preserve unrelated changes in the working tree. Do not use reset, force push or history rewrite.
- Before using historical technical specifications, study the current sources and tests. Verify the complete workflow in the runtime and UI.
- Keep `/help` removed and preserve keyboard shortcuts on the home screen.
- For UI changes, show a preview of the real OpenTUI: frames of the terminal interface, not generated mockups.
- Perform project quality checks and appropriate checks on installed packages and compiled builds. Report actual results and explicitly identify untested platforms.
- Write project messages and commit subjects in Russian. Use English as the default language for the documentation. Preserve API names, commands, and parameters verbatim.

<a name="uiux-и-opentui"></a>

## UI/UX and OpenTUI

- For any UI/UX tasks of the terminal client, use three skills with separated roles: `opentui` with [opentui.com](https://opentui.com) - API and components; `opentui-design` from [akiojin/skills](https://github.com/akiojin/skills) - navigation, focus, input and status; `tui-visual-design` from [josiahsiegel/claude-plugin-marketplace](https://github.com/josiahsiegel/claude-plugin-marketplace) - layout, visual hierarchy, colors and readability. Before work, read their `SKILL.md`, then profile references.
- Install missing skills: `npx skills add https://opentui.com --skill opentui`, `npx skillfish add akiojin/skills opentui-design`, `npx skills add josiahsiegel/claude-plugin-marketplace --skill tui-visual-design`.
- Save React and pinned project dependencies; Adapt SolidJS examples to the current architecture. Check the manuals against the versions in `package.json` and the installed OpenTUI types. In case of discrepancies, the project rules and the available API apply; New examples themselves do not require changing dependencies or frameworks.

<a name="проверки-скорость-и-эффективность"></a>

## Checks: Speed and Efficiency

- Select checks based on changed behavior and risk. Run appropriate point tests first. For documentation, checking the text, references and examples is sufficient; to fix one script, don't repeat the full set after every small change.
- Check regular changes using `bun run test:fast` and `Quick CI`: short logic checks without starting servers, child applications and GUI. `bun run test` uses the same profile; `bun test` and `bun run test:full` launch the entire set. Follow the [testing guide](docs/contributors/testing.md). Don't expand your fast profile with expensive fixtures and pauses.
- Each code push in `main` automatically launches the full `Native validation`; wait for its result when you finish working with the code. The full source set is performed once on Linux with JUnit checking against the list of all test files; on three operating systems there is installed/compiled smoke, on Windows/macOS there are additional checks of paths, atomic storage, processes and native clipboard. You can manually select one OS for diagnostics, but such a run does not replace all six required jobs before release. Do not repeat the entire source set and all TUI scripts in each delivery format. Check the full catalog of LSP servers separately via `LSP catalog` when changing backends/provisioning; a normal change does not need it.
- Linux was chosen as the base environment for speed and CI resource consumption. A successful full run on Linux and smoke on other OSes give different coverage. When fixing a Windows/macOS bug or changing OS-dependent behavior, run the affected test files in their entirety on the relevant OS; For a reproduced Windows error, checking on Windows takes priority. Provide each result's platform and untested scenarios.
- Before adding a CI-step, check if the same fixture is already included in `bun test` or another check of the same delivery format. Installed and compiled smoke should detect packaging and startup errors; don't turn them into another copy of the entire source set. When deleting a take, indicate where its assertions and coverage remain.
- In asynchronous UI fixtures, expect a visible element, ready input, or actual status, and set a final deadline. A fixed pause does not in itself confirm that keys and commands are ready to be sent.
- Keep real checks for permissions, paths/SSRF, undo and cleanup, atomic write, conflicts/revision, migrations and installed runtime. Speedup does not justify skipping assertions, substituting a real mock script, or hidden failure to check the OS. Don't add tests that just iterate the implementation or check for a risk-free reversible edit.
- Distribute long-term independent checks across jobs; use a cache of downloaded dependencies with an attached lockfile. Do not migrate user storage, credentials, or test session state via CI cache. Instead of waiting for the stale lease to expire, set the age of the isolated test lock after the owner's confirmed exit; do not shorten live leases and production deadlines. Measure the duration of jobs and total waiting time separately from the total runner minutes.
- If there is a failure, first investigate the cause. One repetition of an unsuccessful job on the same source is allowed in case of a confirmed or suspected temporary failure with an honest recording of the result. A repeated failure requires diagnosis. Limit network replays within fixtures to temporary provisioning of dependencies; Functional assertions and activation errors must remain errors. Do not increase timeouts or disable checks for the sake of green status without explaining and checking the final time limit.
- Local spot checks and native CI complement each other. After a successful check, expand or repeat it only for a new reason. In the report, indicate the source, checks performed and unchecked platforms; Do not pass off calculated acceleration as measured.

<a name="бенчмарки"></a>

## Benchmarks

Use this section only when the user explicitly requests to perform a benchmark or document the results of a specific run performed. For regular tests, CI and smoke checks, the order of checks above applies. When preparing a script or runner, create a run folder after you actually start taking measurements.

- For each run, create `docs/benchmarks/<name>-<date-or-id>/` with a unique suffix. Store only materials from this run in it. To measure again, use a new folder.
- `README.md` - report with environment, versions and commits if available, model and effort, launch commands, results, restrictions and links to artifacts. `RESULTS.json` — results of attempts if the runner generated this file.
- `tests/` - a snapshot of the tasks, fixtures, checks and evaluator used in the measurements, with start-up instructions. Use the file versions at the time of launch.
- `logs/r<number>/<task>/<agent>/` - Unload the participant's session and the original CLI output (stdout/stderr or PTY) of this attempt, including failures. Check the attempt number, task and agent with the report. Before publishing, remove secrets and personal information, maintaining the format and order of events. Indicate missing or truncated records in the report.
- In the report, separately indicate the proportion of completed sessions among all attempts and the evaluator's score for completed sessions. Verify model and effort against the final metadata snapshot of each session, including failed attempts. In `RESULTS.json`, keep the execution status separate from the result of this reconciliation (`verified`).
- When publishing, add a link to the report in the [table of contents for participants](docs/contributors/README.md) and check the links to the run files.

<a name="документация-структура-и-навигация"></a>

## Documentation, structure and navigation

Documentation review is required in every assignment, including corrections and minor changes. Do it together with work on the sources; relevance, style and navigation are part of the task completion criteria.

- Before making changes, read the [README](README.md), the [documentation index](docs/en/README.md), and the affected guides. Check their descriptions against the current code, interface, configuration, scripts, and published versions. Fix inaccuracies in the same task.
- When behaviors are added, corrected, or removed, update the associated user manuals, architecture/API, development, installation, and problem solving for the actual impact. Record a significant change in the solution in the accepted format of architectural decisions. Complete CHANGELOG into `Unreleased`; Save historical records and test results with their versions and source commits.
- For each documentation change, update the English and Russian versions in the same commit, including fixes, additions, and removals. Check both versions before committing. For changes to the main README, update both `README.md` and `README.ru.md`. For changes recorded under `Unreleased`, update both `CHANGELOG.md` and `docs/ru/CHANGELOG.md`.
- Use concrete steps, short explanations, and consistent names for features and UI elements in both languages. Write commands, paths and API exactly as in the implementation. Don't add marketing promises, neural network introductory notes, repetitive explanations, or empty sections for the sake of space.
- Build materials around the reader's goals. Separate user instructions from system design, implementation history, and future plans. Dedicate one document to one coherent scenario; Place long independent topics on separate pages with clear, stable names.
- Keep the route from the top-level README through the language selector at `docs/README.md` and each language index to the relevant guide. The English index is `docs/en/README.md`. English guides retain their established paths under `docs/`. Russian guides mirror those paths under `docs/ru/` and link to shared assets in their original locations. Each new page must be reachable from a suitable table of contents; add a link back to the table of contents and links to related activities as needed. Keep the root README as a short entry point, not a copy of the entire help.
- Maintain a consistent hierarchy of headings without skipping levels, use lists for steps and tables for comparisons. Group table of contents items by purpose and audience; Name links by where they lead, instead of “here” or “read more” without context.
- Don't create divergent copies of the same instruction: maintain and reference the core material. When migrating or renaming a page, update tables of contents, relative links, anchors, images, and links from another repository; save the path to new material for links from published releases.
- Distinguish between current source, published release, and roadmap. Don't call a feature released before publication and don't declare a script/platform tested without results. Check versions, installer names, restrictions, migrations, and example commands; Do not include secrets or user data in examples.
- Describe the actual availability of features in ChiselCode. Update the Desktop concept documentation only as part of a separate Desktop assignment; the presence of common logic does not extend task CLI to a second repository.
- Before finishing, check the modified Markdown: relative links and anchors, existence of images and target files, reachability of new pages from the table of contents, and consistency of examples with real scripts/API. Test risky commands in a suitable isolated script, do not run them on user data for the sake of example. In the final response, briefly indicate updated materials and factual checks; if the certificate does not require changes, indicate a specific reason.

<a name="desktop--отдельный-концепт"></a>

## Desktop is a separate concept

[ChiselCodeDesktop](https://github.com/TheAsrada/ChiselCodeDesktop) is still an experimental concept. ChiselCode changes do not require updating the Desktop, its engine lock, documentation, GUI checks or release. Don't clone or open a second repository for the normal CLI task.

Work on the Desktop only when specifically authorized by the owner. In this case, please read its `AGENTS.md` and [joint development and release order](docs/contributors/desktop-sync.md). The general runtime logic remains in ChiselCode; the client uses the public protocol/SDK without copying the core and importing internal `ChiselCode/src` into the renderer. When changing the public contract itself, maintain compatibility or explicitly version incompatibility.

<a name="просьба-владельца-сделать-релиз"></a>

## The owner's request to “make a release”

The default instruction is to issue **ChiselCode CLI**. The Desktop release requires a separate explicit mandate; its condition does not block the release of CLI. Changing the code or these instructions does not constitute a release request.

1. Prepare code, documentation, `CHANGELOG.md` and ChiselCode checks. Select the new free version of SemVer and update the associated version/lock files.
2. Wait for successful mandatory jobs and steps native CI **on the selected release source commit** according to [check order](docs/contributors/testing.md). Usually this is an automatic run after push; if a documentation-only commit is selected, run Native validation manually with `platform=all`. Create and submit a new CLI tag only after these results. The green run of another commit and one local smoke do not replace them. Release checks the exact source and all required steps via GitHub API, pins the builds to this SHA and repeats the check before publishing; the full source set is not re-run.
3. Wait for a successful Release workflow and publication of six CLI installers, a portable Linux archive, installation script and recipes, an npm archive with SDK extensions and the SHA256SUMS file. Service artifacts of the Desktop concept are not published in the CLI release. Check tag/source/version, assets status and checksums.
4. Record the version and release link in the documentation. In the final answer, indicate CLI version, the results of checks and the real limitations of platforms/signatures.

Published tags and assets are immutable. Don't create a tag in advance, don't move it after a bug, and don't overwrite a public release: a fix needs a new free version. When requesting a joint release separately, use the order in the Desktop manual.
