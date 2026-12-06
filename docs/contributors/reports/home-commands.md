<a name="команды-без-служебной-ленты-на-главной"></a>

# Commands without a service ribbon on the main page

[Participant materials](../README.md) · [Commands and input](../../interactive.md) · [Architecture](../../architecture/interface-motion.md#teams-on-the-main-page) · [Source frames](../../assets/home-commands/README.md)

The change was prepared after CLI 0.6.40 and included in [CLI 0.6.41](release-0.6.41.md). The results of the implementation phase are saved below; the previous release and the results of its checks are preserved.

<a name="что-изменилось"></a>

## What has changed

Home used to show up to six lines of transcript under the input. It included unknown commands, argument and path errors, as well as extension notices. This block has been removed from Home entirely. The master controller discards successful service notifications and forwards errors and warnings from `append` and `appendNotice` to a separate scrolling message; conversations retain the same transcript. After closing, the message is freed and does not appear under the input.

`/status` and `/doctor` have been removed from slash registry, autocompletion and application dispatch. Removed their formatter and DTO dashboard; There are no compatible handlers. The folder is shown at the bottom of the main one, the model and connection are available in Settings, service statuses are available in F9. The separate CLI command `chisel doctor` stores the local setting check.

`/cwd` prepares `/cwd ` without arguments and places the cursor after the space. Opening the graphical `/worktree` does not create messages in the main page. The error of his text arguments uses the general dialogue; The manager loading error remains inside the manager. Real create/open/diff/apply/remove, approval, protection of dirty paths and operations in conversations are preserved.

<a name="ввод-и-владение"></a>

## Entry and ownership

The message can be closed with Enter, Esc, Ctrl+C or the mouse. Long text scrolls; closing returns the native editor. Pasting and clicking do not go into the field outside the window, Ctrl+C does not trigger the cancellation of other work. Captured owner contains conversation, generation and message ID. Stale closure does not remove newer result, changing project clears feedback. Approval and already open windows have priority.

<a name="настоящие-кадры-opentui"></a>

## Real OpenTUI footage

After unknown commands, path errors and manager closing:

![Clean main after commands](../../assets/home-commands/obsidian-home-after-commands-120x36.png)

The remote command is rejected without asking for a model:

![Command error message](../../assets/home-commands/obsidian-command-error-120x36.png)

![Error on narrow screen](../../assets/home-commands/obsidian-command-error-24x8.png)

Testing `/worktree` in a test folder without Git: the text is inside the manager and disappears after it is closed.

![Error inside manager](../../assets/home-commands/obsidian-worktree-error-120x36.png)

<a name="проверки"></a>

## Checks

Locally on Linux/Bun 1.4.4 passed the quick profile (441 pass), target UI/controller/commands (32 pass), typecheck, lint and build. Lint: 401 warnings, 58 information messages, no errors. Production fixture passed to the source and compiled binary: `/status`, `/doctor`, unknown command, invalid arguments `/worktree`, non-existent `/cwd`, insert outside the window, sizes 120x36 and 24x8, closed and no model calls/new tab. The same streaming, motion and Unicode cursor script has been retained.

Separately, we went through the production fixtures of the extension teams and the working copy manager with real Git, approval, isolated editing, migration, dirty refusal and deletion. Added waiting for a ready editor after the asynchronous `/cwd` to the fixture commands; queue assertions, cancellations, shared activation, checkpoints and artifacts are saved.

The final checks are successful: [Linux source and native Linux/macOS](https://github.com/TheAsrada/ChiselCode/actions/runs/40166211945) on `5c38e4939fbe76c678907c4f4ccbb4745f01ffd6`, [dot Windows native](https://github.com/TheAsrada/ChiselCode/actions/runs/40166852141) on `bc1e851ee19690c1dccba68f8ef4a66896b77e40`. Between these sources, only the approvals order fixture and the report have changed; the product code is the same. [Quick CI of the latest source](https://github.com/TheAsrada/ChiselCode/actions/runs/40166848692) also passed. CI used Bun 1.4.2.

| Check | Result | Job time |
| --- | --- | --- |
| Full source, Linux | 1364 pass, 3 skip, 0 fail; 1367 tests in 176 files in 273.85 s; typecheck, lint, eval and both additional source fixtures passed | 321 s |
| Native Linux | Installed SDK/runtime, compiled CLI, protected UI actions, Settings, worktrees and new main checks passed | 181 s |
| Native macOS | Platform set: 361 pass, 3 skip, 0 fail in 107.98 s; installed/compiled scripts passed | 251 s |
| Native Windows | Platform set: 363 pass, 1 skip, 0 fail in 302.76 s; real update EXE, installed/compiled CLI, worktrees and new main one passed | 663 s |

666 s passed from the start of the point Windows workflow to completion; This is a separate wait measurement, not the sum of the jobs durations of different runs. After the successful full Linux source and native Linux/macOS, only Windows was repeated. Subsequent recording of the results only changes the report.

Full source is made on Linux; macOS and Windows received a platform set and installed/compiled smoke. Linux skips: native OS clipboard without desktop session and two Windows-only CMD/Python scripts. macOS skips: detached orphan and two Windows-only scripts; Windows skip: detached orphan. The speed of the physical terminal was not measured separately.

<a name="обратная-связь-первого-native-ci"></a>

## First Native CI Feedback

[First run](https://github.com/TheAsrada/ChiselCode/actions/runs/40165007854) on source `32f5755f77e899a33678229023b10ac61894af78`: native Linux passed; full Linux source gave 1355 pass, 3 skip, 9 fail. macOS: 358 pass, 3 skip, 3 fail; Windows: 360 pass, 1 skip, 3 fail in platform sets.

A run discovered an unnecessary effect from transferring successful notices to the dialog: pinning a skill left a delayed message after closing Settings. Successful notifications are now dropped on the main page. Invalid mode/permission arguments clearly have tone `warn`, their window is closed before the next action. Bypass, F4, Queue and Cancel checks are retained. MCP test creates a real tab instead of a fake conversation in home; History saving checks have been strengthened. The tooltip scroll check takes into account the deleted item. Theme tests check the actual fallback palette and saved configuration instead of the deleted message on the main one.

After the fixes, all 36 checks of the seven affected files, quick profile 441 pass, typecheck, lint and compiled production UI fixture were passed locally. The sets intersect and do not add up.

<a name="обратная-связь-второго-native-ci"></a>

## Second Native CI Feedback

[The second run](https://github.com/TheAsrada/ChiselCode/actions/runs/40165626589) checked the source `c11dd7dda2b934c34ecc46fd9d5dd8abbfc71bfa`. Full Linux source passed: 1364 pass, 3 skip, 0 fail in 340.01 s; typecheck, lint and eval also passed. Native Linux and macOS passed, including compiled interface. macOS platform set: 361 pass, 3 skip, 0 fail in 146.54 s.

A separate source fixture of an external SDK pressed F9 while the startup error was still open. Added window checking, its explicit closing and waiting for the editor to be ready before F9; assertions of a safe message, absence of raw cause, ordinary loader status and further actions are saved.

Windows gave 361 pass, 1 skip, 2 fail in 353.76 s: unmodified helper scripts did not complete beyond their timeout limits. Large context reached 18 generations and 72 instruments by 40 s; In a parallel scenario, one of the two assistants completed the check. In the first Windows run, both scenarios passed. A temporary slowdown of the runner is expected; This is not a confirmed diagnosis. These are re-tested in the runs below. The code of the helpers, their deadlines and assertions did not change.

<a name="обратная-связь-третьего-native-ci"></a>

## Third Native CI Feedback

[Third run](https://github.com/TheAsrada/ChiselCode/actions/runs/40166211945), source `5c38e4939fbe76c678907c4f4ccbb4745f01ffd6`: complete Linux job completed, including both additional source fixtures. Set: 1364 pass, 3 skip, 0 fail in 273.85 s. Native Linux and macOS are gone. macOS: 361 pass, 3 skip, 0 fail in 107.98 s.

On Windows, both previous assistant scripts completed in 29.25 and 39.07 seconds. The platform set gave 362 pass, 1 skip, 1 fail in 395.78 s: TUI-fixture assumed the order of arrival of three independent approvals. The confirmation for “Stop on Permission” could come before the other two. Fixture now accepts any order, explicitly resolves two named tasks and stops the third; final statuses, files and cleanup continue to be checked. Only the test changes. Windows is checked separately; the product code remains the same as in successful Linux/macOS jobs.

The spot Windows run after fixing the fixture went completely. Large context, two headless assistants and an ordinary TUI completed in 24.51 / 28.74 / 15.58 s. Waiting times and backend remain the same. All four checks of `subagents-runtime.test.ts` also passed locally, typecheck was successful.
