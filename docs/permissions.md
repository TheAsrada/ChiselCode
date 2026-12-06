<a name="режимы-разрешений"></a>

# Permission Modes

[Documentation](en/README.md) · [Plan and Build](agent-modes.md) · [Security](security.md)

The label next to Plan/Build shows the current permission mode. Click it or execute `/permissions` to open a popup with descriptions. F4 toggles the available modes for the next request; Shift+Tab separately switches Plan/Build. The model and draft are saved.

| Mode | ID for CLI and commands | Behavior in Build |
| --- | --- | --- |
| Manual | `default` | Reading and explicitly allowed actions are performed immediately. Other actions require confirmation |
| Accept edits | `acceptEdits` | Editing project files is allowed. Shell, Git commit and creating skills outside the project require confirmation, except for explicit allow rules |
| Dont ask | `dontAsk` | Read only and explicitly allowed actions. Everything else is rejected without dialogue and without waiting for an interactive resume |
| Bypass | `bypassPermissions` | Actions are performed without asking for permission. Available only after enabled in user Settings |

By default, Manual is selected. In Plan, any permission mode allows only read tools. `deniedCommands`, file tool boundaries, checking the relevance of the read file, patch and argument validation are preserved in all modes. Bypass is not a system sandbox: the shell runs with process rights and can access outside the project.

`run_shell` uses CMD on Windows and `/bin/sh` on Linux/macOS; the terminal shell from which ChiselCode is running does not change this. On Windows, the commands are separated by `&`/`&&`, and PowerShell is launched explicitly. The UTF-8 setting and syntax error hints do not allow additional commands or turn a failed exit code into a successful one. More details: [background commands and shell](background-tasks.md#launch-and-put-into-background). The [Scratch Workspace](scratch-workspace.md) has a separate file management approval and the previous `run_shell` permissions.

The confirmation shows the command or all diffs of the atomic operation and resolves the action **once**. Press **Y** (or **Н** on a Russian keyboard) to approve. Press **N**, **Т**, or **Esc**, or click outside the dialog, to reject. The preview is scrolled with the mouse, arrows, PgUp/PgDn, Home/End. The next operation is checked again according to the rules. The permission request takes precedence over other popups and survives screen re-creation.

<a name="mcp-инструменты"></a>

## MCP-tools

In `/mcp`, permissions are set per server, category, or individual tool. Any applicable `deny` takes precedence; then the rule is checked: tool → category → server → `ask`. Only external reading is available in Plan. Accept edits does not allow external writing; Dont ask rejects `ask`. Bypass preserves explicit prohibitions and trust in the design configuration. **Always this tool** saves a narrow rule only for the selected tool; destructive actions are resolved once. [Settings and examples MCP](mcp.md#permissions-and-plan).

<a name="публичный-web"></a>

## Public Web

Native `web_search` and `web_fetch` have Allow by default: public sources are available without confirmation in Manual, Accept edits and Dont ask, including Plan and headless. This is a separate Web policy and not a permission for other MCP, shell or recording tools. In `/settings` → Web, you can separately enable Ask or Deny to search and open pages; the saved explicit selection is not changed. Dont ask rejects Web Ask, and Allow executes immediately.

User `denyDomains`, project `web.denyDomains`, operation prohibition and Web disabling are checked before Allow, `allowDomains`, session grants, `--allow` and Bypass. Redirect and cached final URL are checked again. Localhost, private/reserved IP, metadata and insecure addresses remain blocked by a separate SSRF boundary, regardless of permissions. [Setting up Web](web.md#access-and-confirmations).

<a name="доступ-к-bypass"></a>

## Bypass access

Open **Settings → Permissions → Allow Bypass**. The switch is saved immediately; enabling adds Bypass to the popup and F4 loop, maintaining the current mode. After this, Bypass must be selected separately. Disabling it removes it from selection and transfers the tabs and queue that selected it to Manual.

The setting is only in the custom `config.json`:

```json
{
  "schemaVersion": 2,
  "profiles": {},
  "permissions": {
    "allowBypassPermissions": false
  }
}
```

No field means `false`. `.chiselrc`, skill, its `allowed-tools`, model response, saved `approvalMode` and flag `--yes` do not enable this feature. A save error does not change the switch. Settings does not close while recording settings.

There is also a check at runtime: when access is disabled, the explicit `--approval bypassPermissions` tells you where to enable the setting, and the resumed Bypass session starts in Manual. An active request receives a live availability check. After shutdown, the following actions undergo Manual check; if access is revoked between preparation and execution of an action, it is rejected. An external process that has already started or an edit that has been made is not automatically rolled back.

<a name="команды-cli-и-совместимость"></a>

## Commands, CLI and compatibility

`/permissions` opens the menu locally, without accessing the model or creating a session. `/permissions <ID>` selects the mode. `manual` and old `ask` are aliases of `default`. Old `auto`, `--yes` and `.chiselrc.autoApprove: true` now mean **Accept edits**: they do not open Bypass and do not allow any commands.

```bash
chisel --approval default
chisel --mode build --approval acceptEdits "Выполни задачу"
chisel --approval dontAsk --allow write_file,edit_file "Исправь файл"
chisel --resume <session-id> --approval default
# Только при включённом доступе в пользовательских Settings:
chisel --approval bypassPermissions "Выполни задачу"
```

Priority: explicit `--approval` → `--yes` → saved session mode → `.chiselrc.autoApprove` → `default`. The narrow `--allow` and `allowedCommands` are retained; `deniedCommands` have priority over the permission of any mode. Prefix allow rule is valid only for a simple shell command, without operators, redirection and unknown expansions.

The session scheme takes the old `ask/auto` and converts them into `default/acceptEdits`, including `runtime.turnApprovalMode`; the conversation and the source file are not overwritten when reading. After saving, the new IDs are used. The old Auto mode does not migrate to Bypass.

In a non-interactive Manual or Accept edits, an action that requires confirmation saves a pending checkpoint and returns `APPROVAL_UNAVAILABLE`, exit 2. In Dont ask, such an action receives `PERMISSION_DENIED` and the model can continue working. Resume rechecks the pending action; Completed and rejected calls are not played back.

If in a parallel batch one call is waiting for an acknowledgment, the results of the remaining completed calls are stored until the pause, including the results of subsequent calls. Once resumed, they are not executed again; the model receives results in the order of the original calls.

The implementation description is in the [architecture](architecture.md#confirmation-policy).

<a name="помощники"></a>

## Assistants

Helpers maintain the owner's restrictions; Plan is read-only. Their permission requests are targeted to a specific task. See [Assistants and task delegation](subagents.md).

<a name="фоновые-задачи"></a>

## Background tasks

Running and transferring a local command to the background uses the same shell permissions, deny/guards and live recheck. Plan and readonly helper do not receive process capability; `/btw` does not start background processes. Moving a command to the background keeps the current permission mode, workspace root, and network access. See [Background tasks](background-tasks.md).

Connecting prepared packages: [External extensions](extensions.md). For the author: [SDK and examples](extensions/README.md).

<a name="локальный-браузер"></a>

## Local Browser

[Browser](browser.md) uses its custom loopback origin allowlist. The project may narrow the list. Action Preview shows the target before triggering, navigating, typing, or snapping. `--allow` and Bypass apply to confirmation of action within allowed addresses. Opening a page, updating, or form action executes application code and can change the state of the test server.
