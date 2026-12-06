<a name="проверка-помощников-и-правой-панели"></a>

# Checking assistants and right panel

[Participant Materials](../README.md) · [User Help](../../subagents.md) · [Internal Contract](../../architecture/subagents.md)

<a name="статус-и-база"></a>

## Status and base

The implementation of P2.2 is completed directly in `main`, without new branches, worktrees for development and PR. Verified source base - `687fe370729f71f813e1a7144ca78ddd755d2078`, version 0.6.20. Issue code **0.6.21**: `cca379993555b1022b6d300cc17222711a3c7dbe`; the basic implementation is `cdb7db8b79f6478539640818139a3381520568ef`. [Full matrix CI](https://github.com/TheAsrada/ChiselCode/actions/runs/38121496583) and [Release](https://github.com/TheAsrada/ChiselCode/actions/runs/38122660702) successful. [Release published](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.21) **11 October 2026, 07:55:21 UTC**: four installers, no draft/prerelease. Documentation `main` updated after publication; runtime sources correspond to the verified tag.

<a name="что-изменилось"></a>

## What has changed

`builtin.subagents` is included in the ordinary default composition. Parent production tools and `/agent` accept tasks; core runs its own AgentRuntime, Session, ContextManager, tool runtime and checkpoint writer helper. This is a full cycle model → tools → model, and not a side text completion `/btw`.

For coding, owned detached worktrees are created by the existing P2.1 executor/approval path. Readonly has an enforced allowlist and the intersection of frozen parent ceiling with the current global/origin/child policy. Faking source, alias, and direct write/shell calls do not extend readonly. Children do not delegate further, do not manage Git refs/worktrees, and do not apply their results.

The right Agents view uses the existing panel; "Context" saved. Selection by child ID, order by durable ordinal. The Viewer shows the real child history, diff and result without creating a conversation or request. F7 opens tree; S stops the selected task, including the addressed approval. Ctrl+C checks the input owner before canceling the main work. Settings again centered the popup to 104x30, with a left directory and a separator inside it.

Key changes are in `src/subagents`, `src/app/subagent-runtime.ts`, `src/security/approval-arbiter.ts`, `src/extensions/builtins/subagents.ts`, existing executor/access/session seams and native TUI components. Private one-time Worktree capability allows only a specific core create/read plan. The general Git lock remains; parallel create is rechecked by WorktreeService and not rejected by unrelated common revision.

<a name="настоящий-сценарий"></a>

## Real Scenario

`tests/fixtures/subagents-runtime.ts` sends a production parent request to the controlled OpenAI-compatible HTTP endpoint. The parent delegates two coding tasks. Each helper reads `same.txt`, changes it through the core EditingService and completes a new model turn. Real Git/files/store/executor are not replaced by mocks. Origin and unrelated dirty file are saved; refs/heads are not replenished. After the usual diff/apply, the first result is transferred, the second one receives a conflict before recording; repeat of the first - no-op. Index and HEAD origin are saved.

`tests/fixtures/tui-subagents.ts` runs the regular `runOpenTuiAgent` with a real OpenTUI renderer. The main model request is held by the HTTP barrier. The two coding helpers complete after individually addressed edit approvals, the readonly helper reads the file and issues a partial stream. Another coding assistant stopped directly at its edit approval: the prepared entry is not executed. A local S in a readonly view only overrides it; The main query and siblings continue to run. The user opens history/diff/result, resizes the terminal, closes and reopens the saved conversation. The history is loaded even when the viewer is opened before the end of the owner binding; There are no new model requests and replays.

<a name="ограничения-и-восстановление"></a>

## Restrictions and recovery

Only one level of delegation; default 2 active per owner / 4 per application, queue 8, accepted 32. Deadline 10 minutes includes queue/approvals. 12 iterations, 24 observable attempts, 100 tools; 16,000 estimated input / 2048 output. Reservations child/group are atomic. SDK retries and compatibility fallback are disabled for child; the only bounded transient retry to text is included in the budget. Unknown outcome saves reserve and unknown cost.

Task records schema 1 live in canonical Home; Session/global schema versions remain 3/2 with optional typed metadata. Parent main/side/child patches merge under the existing index lock; cumulative child receipts are replaced by revision and are not added again. Child technical Sessions are excluded from the regular list of conversations so that inclusive parent expenses are not counted twice. Active records are not evicted; The 33rd task is clearly rejected. Files/copies/retained commits are not deleted by timer.

After a crash, saved active records become interrupted only after process identity check; unknown live owner is blocking the new runtime. Pending tools are not launched via ordinary resume child. Cleanup is limited to ten seconds; unconfirmed writer saves recovery block on apply/remove. Neither worktree nor trusted in-process JS are OS sandboxes. The shell of one repository is serialized by a common Git lease. MCP and arbitrary extension tools are not issued to children; dependencies are not auto-installed.

<a name="проверки"></a>

## Checks

Local environment: Linux x64, Bun **1.4.2**, Node **24.19.0**, OpenTUI **0.5.12**, Git **2.52.0**. Real LSP regressions use external typescript-language-server **6.0.1** and TypeScript **6.0.3**, not dev TypeScript applications. The minimal Git **2.39.5** is checked separately.

At the final runtime, `bun run typecheck`, `bun test` (**1092 pass, 1 skip, 0 fail; 9662 assertions, 124 files, 176.88 seconds**), `bun run lint` (exit 0, 47 warnings and 14 infos), were completed locally. `bun run eval --category all` (**14/14** deterministic cases successful), `bun run build` and `bun run compile`. The only skip is the existing native OS clipboard check, which requires desktop; untouched baseline had the same. Untouched baseline: 1069 pass, 1 skip, 0 fail. After editing hook routing targeted native UI regression completed: **75 pass, 0 fail, 677 assertions**. Captured model race checks the model for submit and change of selection before the queued child starts.

`subagents-cli.ts ./dist/chisel` went through the real loop and saving, Plan refusal, unavailable headless approval and unrestricted child resume ban. `subagents-runtime.ts` passed separately from Git **2.39.5**. The complete `command-packaging.ts` went through the installed bundle and compiled native TUI for commands, LSP Settings/real server, parallel `/btw`, working copies and helpers. The regular `chiselcode-0.6.21.tgz` is installed separately: the production entrypoint went through the same CLI loop. Archive **about 5.64 MB / 18 files**, without test fixtures and smoke bundles.

Checked relative links/anchors/images: **37 Markdown documents, 306 local links, 6 images, 18 anchors**, no errors. Unused desktop/macOS/Windows environments are not declared locally verified; the CI matrix runs native tests installed by package and compiled paths on all three OSes.

Final CI: **6/6 tasks successful** - quality and real Auto LSP on Windows/macOS/Linux. Windows: **1093 pass, 0 fail, 9670 assertions**, including system clipboard; separate real child runtime acceptance via junction and installed/compiled CLI/TUI are also successful. Both Windows root identity errors have been fixed at runtime, the ownership and permissions checks have been preserved. Minimal Git **2.39.5** retested on the final code via symlink and real apply/conflict/no-op.

The published `ChiselCode-Setup-0.6.21-linux-amd64.deb` was downloaded from the release page and unpacked separately. Its SHA-256 matches GitHub: `8c5443681b1428956005b18baf15129f0079520a0399ebb4868313ae47507c45`. The finished `/usr/bin/chisel` shows **0.6.21** and passes `subagents-cli.ts`: real model/tool ​​loop, isolated bytes, durable refs, Plan refusal, approval_unavailable and prohibition of the usual resume child. Windows/macOS installers are not verified locally: their assembly and corresponding compiled runtimes are confirmed by CI. The regular npm archive is verified by the installation; Publishing to npm registry is not performed by this workflow.

To play:

```bash
bun scripts/prepare-lsp-tests.ts
bun run typecheck
bun test
bun run lint
bun run eval --category all
bun run build
bun run compile
bun tests/fixtures/command-packaging.ts
bun tests/fixtures/subagents-cli.ts bun dist/cli.js
bun tests/fixtures/subagents-cli.ts ./dist/chisel
CHISEL_CAPTURE_DIR=/absolute/captures bun tests/fixtures/tui-subagents.ts
```

External models and paid API are not required for testing. Budget tests use real OpenAI and Anthropic drivers/HTTP attempts: 429×2 → success gives three calls; missing terminal and partial error are not repeated. Redaction is checked across text deltas boundaries. Fault runner is used only for lifecycle races, not instead of acceptance tool loops.

<a name="первый-межплатформенный-прогон"></a>

## First cross-platform run

[CI basic implementation](https://github.com/TheAsrada/ChiselCode/actions/runs/37978060819) confirmed quality/installed/compiled checks of Linux and macOS and real Auto LSP on all three OS. Windows quality has encountered a bug in the new implementation: WorktreeService returns the original path with actual case, whereas ExtensionHost stores the Windows canonical root in lower case. Direct comparison rejected the legitimate working copy to the model loop. Runtime now compares canonical paths and uses the root of its workspace scope for child Session/tools/LSP. This is our fault, not a pre-existing failure. Fixtures now print safe child errors and release the endpoint barrier in case of failure, so that the reason is not hidden behind timeout.

Visual addition: task time updates one shared clock only in time strings, without re-rendering Markdown; the last unmount releases the timer. A separate "Copy path" saves the full path, and the compact result is not filled with raw OID. An additional native test checks the general timer and cleanup; targeted suite **13 pass, 0 fail**.

[The next CI](https://github.com/TheAsrada/ChiselCode/actions/runs/38119648133) confirmed the real TUI of two assistants on Windows and the rest checked Linux/macOS/LSP. A separate runtime fixture kept freezing. His HTTP barriers are now linked by explicit events; The total timeout of a script with three apply is 45 seconds, strict assertions are preserved. Diagnostics showed the second production defect: the usual `runPrompt` created tools with the source string `cwd`, and the invocation-bound port of helpers was bound to canonical root. On Windows and via symlink this rejected delegation before accepting tasks. Now prompt runtime uses the root of its workspace scope for Session/config/tools. Regression runs the real parent via symlink/junction: before the fix, both tools received `SUBAGENT_OWNER_CLOSED`, after the fix, two child loops and three apply/conflict checks pass. These are real root identity fixes, not permission bypass and not pre-existing failure.

After restarting the cloud environment, temporary LSP dependencies were missing: an unprepared run gave six setup failures, without silent skip. Repeat after `bun scripts/prepare-lsp-tests.ts`: **1092 pass, 1 skip, 0 fail; 9662 assertions, 124 files, 155.01 seconds**. Repeated eval (14/14), build/compile, full installed/compiled packaging and the usual npm archive took place on version `bfed467`.

<a name="кадры-настоящего-opentui"></a>

## Real OpenTUI footage

The PNG below is rasterized from the `captureSpans` with actual colors and geometry; `captureCharFrame` TXT and raw JSON are saved nearby. This is a native renderer, not a browser/imagegen mockup. Visually checked wide/small panels, Obsidian, Paper, Graphite, Ember, ASCII/Unicode, selected/focused row, queued/approval/failed/interrupted and partial states themes.

- [Real delegation and tree, 120×40](../../assets/subagents/ordinary-tui-120x40-tree.png): [TXT](../../assets/subagents/ordinary-tui-120x40-tree.txt), [JSON](../../assets/subagents/ordinary-tui-120x40-tree.json).
- [History](../../assets/subagents/ordinary-tui-120x40-details.png), [diff](../../assets/subagents/ordinary-tui-120x40-diff.png), [total](../../assets/subagents/ordinary-tui-120x40-result.png), [history after opening a saved conversation](../../assets/subagents/ordinary-tui-120x40-resumed-history.png).
- [Separate resolution of the first](../../assets/subagents/ordinary-tui-120x40-approval-1.png) and [second](../../assets/subagents/ordinary-tui-120x40-approval-2.png) assistant; [real stop of a separate task](../../assets/subagents/ordinary-tui-120x40-approval-stop.png), [stop in approval at 24×8](../../assets/subagents/obsidian-24x8-child-approval-stop.png).
- [Partial before the stop](../../assets/subagents/ordinary-tui-120x40-readonly-partial.png) and [after it](../../assets/subagents/ordinary-tui-120x40-cancelled-partial.png).
- Resize: [160×50](../../assets/subagents/ordinary-tui-160x50-result.png), [80×24](../../assets/subagents/ordinary-tui-80x24-result.png), [40×12](../../assets/subagents/ordinary-tui-40x12-result.png), [24×8](../../assets/subagents/ordinary-tui-24x8-result.png).
- Topics: [Obsidian](../../assets/subagents/obsidian-true-160x50-tree.png), [Paper](../../assets/subagents/paper-true-160x50-tree.png), [Graphite](../../assets/subagents/graphite-true-160x50-tree.png), [Ember/recovery](../../assets/subagents/ember-true-120x40-recovery-tree.png).
- [32 entries in Paper/ASCII, 24×8](../../assets/subagents/paper-ascii-24x8-32-records.png): the keyboard has reached the last task; footer and back are available.
- [Assistant settings, Paper](../../assets/subagents/paper-settings-subagents-120x40.png); restored general popup: [Obsidian 120×40](../../assets/subagents/settings-popup-obsidian-120x40.png), [Paper 40×12](../../assets/subagents/settings-popup-paper-40x12.png).

![Right tree with real helpers](../../assets/subagents/ordinary-tui-120x40-tree.png)

![Settings again in the pop-up window](../../assets/subagents/paper-settings-subagents-120x40.png)

The tests use real input/mouse events and save the main draft/scroll. Native screenshot of rare error states - data fixture, which is clearly different from the above production scenario. The source of common surface/Palette/scroll/ownership patterns is the existing ChiselCode Dialog/sidebar and API of the installed OpenTUI 0.5.12; no separate design system or TreeRenderable added.

[Participant materials](../README.md) · [Development](../../development.md) · [Working copies](../../worktrees.md)
