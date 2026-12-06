<a name="менеджер-рабочих-копий-для-cli-0640"></a>

# Working copy manager for CLI 0.6.40

[Materials for participants](../README.md) · [Manual](../../worktrees.md) · [Architecture](../../architecture/worktree-manager.md) · [Initial analysis](worktree-session-review.md)

A real OpenTUI manager has been prepared for the [plan](../plans/worktree-manager.md). This is an implementation of CLI; The Desktop concept repository has not changed. [CLI 0.6.40 published](release-0.6.40.md); The release report contains the source, Native CI of three operating systems, checksums and verification restrictions.

<a name="что-реализовано"></a>

## What has been implemented

The Working Copies menu, the interactive `/worktree` and the transition from the context panel open one manager. The list distinguishes between the main project, managed copies, and other Git copies. There is a form for creating from a local database, opening a copy and returning to origin, full path/ID, search, standard diff cards and selection of files for transfer, closing tabs, reasons for blocking and confirmation of deleting a clean copy.

Fixed false interpretation of management readonly, assignment to the usual HEAD commit-result and use of zero shell UUID. The unknown ID error is separate from the actual mismatch. GUI passes fingerprints of viewed files to apply: the changed result is not written under the old view.

Rights, Plan/Build modes, Session ownership, queues, cancellation, blocking of active processes, unsupported/ignored files, conflict before writing and retention of the result remain in the current backend. There is no separate UI shell or workaround to remove it.

<a name="реальный-сценарий"></a>

## Real Scenario

The production fixture creates a regular Git repository and launches the standard `runOpenTuiAgent`. The user creates a copy through a window with real Git approval, opens it, then the agent through OpenAI SDK reads and changes the file using conventional tools. Until the result is transferred, origin contains the original bytes.

The manager shows the real diff, passes the selected files to apply and goes through the usual permissions. After the transfer, the original project is changed, a copy is saved. Returning to origin and closing the tab frees up the use of the folder. The modified copy is not deleted; a separate clean copy is deleted after separate verification and approval. The three model generations refer only to the agent's request to change a file; does not create a menu for additional generations. Lists do not go into model messages and do not propagate chatPresentations.

Native renderer checks sizes 120x40, 80x24, 40x20 and 24x8. Implementation frames are saved from `captureSpans`, PNG are exported without redrawing. Existing pictures in the plan remain for demonstration purposes and are not presented as product testing.

![Main project in this manager](../../assets/worktree-manager-0.6.40/obsidian-origin-120x40.png)

![Created copy, Paper](../../assets/worktree-manager-0.6.40/paper-created-120x40.png)

![View and select the actual result](../../assets/worktree-manager-0.6.40/obsidian-diff-120x40.png)

![Reason for failure to delete a busy/modified copy](../../assets/worktree-manager-0.6.40/obsidian-blocked-remove-120x40.png)

![Separate deletion confirmation](../../assets/worktree-manager-0.6.40/paper-remove-120x40.png)

![Narrow window](../../assets/worktree-manager-0.6.40/paper-list-40x20.png)

![Minimum size with returns available](../../assets/worktree-manager-0.6.40/obsidian-list-24x8.png)

<a name="локальные-проверки"></a>

## Local checks

On Linux/Bun 1.4.4 passed 18 target runtime/logic checks and 69 UI/navigation/commands/tools/recovery checks in seven files. After clarifying the navigation behavior, 9 separate checks of the manager and his actions were carried out. The sets intersect and do not add up. Quick profile: 438 pass, 0 fail in 45 files. Typecheck, lint, build and compile completed successfully; lint saves warnings from the existing project, there are no blocking errors.

The full production script of the manager was successfully completed in the sources for Obsidian and Paper, as well as in a compiled fixture with real Git, SDK, executor and confirmations. The installed npm package 0.6.40 passed version/manifest smoke, compiled CLI - manifest and full worktree smoke, saving the result. The Native CI results of the exact source and verification of the published delivery are in the [release report](release-0.6.40.md).

The original user Windows folder and the reason for its 425 lines modified are not reproduced in one log. The manager corrects the confirmed meaning of statuses and routing; it does not claim that unknown Git configuration or external provider failure is resolved.
