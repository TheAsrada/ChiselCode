# Plan / Build

[Documentation](en/README.md) [Architecture](architecture.md)

The input field displays Plan/Build, the permission label Manual / Accept edits / Dont ask / Bypass and the selected model in the next line. Shift+Tab switches workflow in the editor; You can click on the label with the mouse. F4 separately toggles the available resolution modes; Bypass is enabled in Settings. The model, draft and conversation history are saved. [Permission semantics](permissions.md).

| Mode | Agent's work | Available actions |
| --- | --- | --- |
| Plan | Study the project, clarify significant unknowns, prepare a specific plan | Reading files, searching, Git status/diff, loading skill instructions and reading saved results, Web and external MCP reads with resolution |
| Build | Execute the task or agreed plan and check the changes | All the usual tools with existing permission rules and approvals |

A new session uses Build by default. To analyze, switch to Plan, submit the task, review the result, then switch to Build and ask the plan to be executed. Plan remains active until you switch. The “implement” request in Plan results in the preparation of the plan. The agent does not switch modes on its own.

The plan is maintained in conversation. A special file is not created in the project. A suitable result contains the information verified, the files affected, the solutions, the sequence of changes, the method of verification, and the significant risks. For a simple task, a short outline is sufficient.

<a name="переключение-и-сессии"></a>

## Switching and sessions

- `/plan` and `/build` select the mode locally, without querying the model and creating a tab.
- `chisel --mode plan` opens TUI in Plan; this flag also works for a one-time request. JSON - The result contains `mode`.
- The mode belongs to the tab. The new main one inherits the selected mode through “+”, existing tabs retain their values.
- Resume restores the saved selection; `--mode` clearly replaces it. Old sessions without this field are opened in Build.
- Shift+Tab while running changes the selection for the next query. The mode of the already sent message, including the queue, is fixed. If the selection is different from the query being executed, the signature shows `сейчас Plan` or `сейчас Build`.
- In settings, skill library and other popups, the combination controls the window; the agent mode does not change. Tab continues to complete commands or switch focus, Ctrl+Shift+Tab switches tabs in supporting terminals.

<a name="как-обеспечивается-plan"></a>

## How Plan is provided

`AgentMode` is separated from provider/profile/model, design and permissions. One runtime and one tool directory serve both modes. Handler declares `effect`: `read`, `workspace_write`, `process`, `git_write`, `library_write`, `external_read`, `external_write` or `external_destructive`; the old `external` remains compatible changing effect. This is a property of the tool code, the skill and the call arguments do not change it.

At the beginning of the request, runtime captures the selected mode. For Plan, the catalog provides models only `read` and `external_read` definitions. Executor checks effect again before parse, prepare and approval: an attempt to call write/edit/delete/apply_patch, shell, commit, create_skill or external change returns `MODE_RESTRICTION` and the invocation record in the state `denied`. Tool hiding is complemented by performance verification. Web passes network permissions and an independent SSRF check; MCP reads pass server permissions. Unknown SQL/RPC and inconsistent annotations do not convert a write to a read. More details: [Web](web.md), [MCP](mcp.md).

Plan rules apply to `--yes`, `--allow`, permissions from the frontmatter skill and an explicit request for change. The skills remain available as instructions through `load_skill`; their teams use the same runtime. Generic shell in Plan is disabled: the command name and its prefix are not sufficient to guarantee readability. There are structured tools for research. Git read is performed without optional index locks, fsmonitor hook, external diff and textconv, including the TUI context panel.

Build passes the actions to the existing PermissionPolicy. The transition to Build itself does not include auto-approval. Pending approval from Build, resumed in Plan, becomes a refusal without execution; Previously made calls are saved as history and are not repeated. To perform a rejected action after going to Build, the model must request a new call.

Mode instructions go into system every time a context is built, so compaction does not turn Plan into Build. History, checkpoint and internal artifacts are saved by the application; requests to the selected provider continue. Plan limits the actions of registered instruments; OS isolation remains a separate runtime feature.
