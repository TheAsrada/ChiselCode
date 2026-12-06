<a name="запуск-без-проекта-реализация-и-проверки"></a>

# Launch without a project: implementation and checks

[Materials for participants](../README.md) · [Decision made](../../architecture/project-startup.md) · [Initial plan](../plans/project-startup.md) · [First launch](../../getting-started.md)

The implementation was published on November 1 in CLI 0.6.44. The resulting remote checks, source and published files are recorded in the [release report](release-0.6.44.md). Below are the results of the local stage from October 30 with its original version and restrictions.

Date: October 30, 2026. The implementation basis is `main`, source `d7fe083679a655732e89eaf2dd7d2303f3045a97` and subsequent changes to the work tree of this task. This is condition `Unreleased` and not a new published release. The package version remains 0.6.43; The release source and the required remote CI for it have not yet been committed.

<a name="реализованное-поведение"></a>

## Implemented Behavior

- The main one has a separate draft without executor and dummy root. Settings, model, library, history and updates are available at the application level.
- Explicit `--cwd`, terminal folder and `--launcher` retain their origin. General permission checks root to project config, instructions and workspace activation. File-based tools eliminate utility subtrees for a broader project as well; verified managed worktrees use existing registry, Git and leases.
- Picker accepts full path, shows recent projects and limited directory pages. Opening has owner, cancellation and deadline. Selecting saves your input and returns focus; sending requires a separate Enter.
- Protected drafts use separate identity and revision-specific payload. The conflict saves both texts. Old service sessions are read-only; resume preserves the original root and checks the canonical identity.
- Runtime gets the identity of the current process and the actual request model. An OpenTUI Ephemeral snapshot is specific to the owner only and is not stored in history. The exact HTML transfer tokens are displayed correctly in Markdown, including tables.
- Windows shortcuts, finish-page and updater without a project use the common `--launcher`. Restarting with the real project saves `--cwd` and session.

User instructions have been updated in the manuals [startup](../../getting-started.md), [CLI](../../cli.md), [interactive mode](../../interactive.md), [sessions](../../sessions.md), [installation](../../installation.md), [safety](../../security.md) and [keys](../../keybindings.md). The original plans are saved as solution history; current contracts are included in the architecture.

<a name="локальные-результаты-windows-x64"></a>

## Local results Windows x64

Environment: Windows, Bun 1.4.2, dependencies from pinned lockfile. Checks were performed on the job's working tree; they are not the result of Native validation on the release commit.

| Check | Result and coverage |
| --- | --- |
| `bun run test:fast` | 488 pass, 0 fail, 3433 assertions, 50 files, 4.50 sec. Includes tolerance and context logic; renderer and processes have not been added to fast. |
| `bun run typecheck`, `bun run lint`, `bun run build` | Successful. Lint without errors, with warnings. JS CLI and public SDK are compiled by a standard script. |
| `bun run docs:check` | 124 pages, 1361 local links, 0 errors; checked anchors, images and reachability of new pages. |
| Access and encrypted drafts | Full files `project-admission.test.ts`, `terminal-drafts.test.ts`: 11 pass, 0 fail in the final run. Real junction, directory replacement, late A after B, default config in the absence of `APPDATA`, failure of atomic metadata publication and two processes with conflicting texts. |
| OpenTUI and context | Final run of the eight affected files: 61 pass, 0 fail, 569 assertions, 14.89 sec, including tolerance and drafts above. The real `project-startup.test.ts` with HTTP SSE checks the archive without extensions/model and session changes, selecting a folder without Git and saving text without sending. The next Enter makes one request with an identity/UI snapshot; snapshot is missing from the saved session. Additionally, you can enter global settings without a project and a API key. |
| Git/worktrees | All 15 tests of `worktrees-runtime.test.ts` passed on Windows: real Git, ownership, leases, transfer, conflict and cleanup. Production worktree manager also received real approvals. |
| Model hooks and Settings | 36 pass, 0 fail in an additional run of four files: `extension-agent-events`, `opentui-navigation`, `runtime-environment`, `settings-tools-runtime`. The routing model after the hook and both Settings themes have been tested. |
| Installed npm package | Isolated `npm pack` / `npm install`, then `manifest-cli.ts`: launcher failure before inference and real SSE → tool → model → persisted source. The custom installation was not replaced. |
| Compiled CLI and OpenTUI | Real Windows EXE passed manifest smoke. A separate compiled production composition was launched without a project, native picker, saved as a draft and sent explicitly. The complete source script of the archive is not repeated in compiled smoke. |
| NSIS launcher | Real `.lnk`, COM-check TargetPath/Arguments/WorkingDirectory, launch both shortcuts via ShellExecute and a common finish-page handler. All actions are isolated from user shortcuts. |
| Full installer script | `installer/chiselcode.nsi` is compiled with the real compiled CLI in a separate staging directory. The installer was not executed; the installation and user registry were not changed. |
| NSIS updater | Production OpenTUI → verified download → exit/cleanup → real replacement EXE → new console. Passed EXE lock with old file saving, error/recovery, drive root, session resume and temporary data. |

During preparation, the found errors of approval priority over history, early Esc when saving Settings and several quick Tab in picker were corrected. Narrow frames required expecting a visible archive marker instead of a cropped title. The first launcher runs revealed PowerShell encoding and cleanup of a still terminating process: fixture now reads UTF-8, waits for the actual exit and repeats only file cleanup to a limited extent. Assertions are not disabled, production deadlines are not reduced.

<a name="настоящие-кадры-opentui"></a>

## Real OpenTUI footage

PNG obtained from `captureSpans()` production composition via `tests/fixtures/project-startup.ts`; the dimensions and contents of the terminal are preserved. Project and provider data are synthetic. These are renderer frames, not generated layouts or physical terminal testing.

![Home without project, 80×24](../../assets/project-startup/home-80x24.png)

![Service folder failure, 40×12](../../assets/project-startup/private-refusal-40x12.png)

![Picker with full path, 120×40](../../assets/project-startup/private-refusal-120x40.png)

Additional frames: [main 40×12](../../assets/project-startup/home-40x12.png), [project selected and text saved](../../assets/project-startup/project-ready-80x24.png), [compact mode 24×8](../../assets/project-startup/home-24x8.png).

<a name="границы-результата"></a>

## Result limits

Isolated copies of npm packages and installer staging are stored in `.git/startup-*`: automatic check rejected their cleanup with reason `blocked by policy`. This is not a runtime cleanup failure in the listed tests.

Linux/macOS, remote Quick CI and Native validation on the final source were not run in this local work. The full Windows source set did not run entirely; affected files and listed native smoke executed. CI is complemented by a platform subset, label checking and a short compiled startup smoke, but the presence of a workflow does not mean a successful run.

The inaccessible network UNC share and all physical terminals have not been checked. UNC waiting in the UI is limited, but the OS may complete the underlying I/O later. The controlled HTTP provider confirms the payload and runtime path; The quality of a living model's response to a question about its own environment requires a separate manual run. OS shell, trusted JS and third-party MCP/LSP do not turn into a file sandbox.

To release on a separate order, you need a selected release source, successful mandatory native jobs on it and the usual publication procedure. Tags, assets, published by CLI and the separate Desktop concept were not changed by this task.
