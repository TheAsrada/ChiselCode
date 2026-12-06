<a name="mcp-и-навыки-внутри-settings"></a>

# MCP and skills inside Settings

[Documentation](../en/README.md) · [Architecture](../architecture.md) · [HR and inspections](../contributors/reports/settings-tools.md)

Status: accepted, 0.6.34.

<a name="причина-и-решение"></a>

## Reason and solution

Previously, selecting MCP or skills in Settings would open a second modal on top of the settings. The user lost the connection between the section and its controls, although other tools were already displayed inside Settings. Dimensions, directory, search and navigation of the common shell are preserved. The placement of the contents of the two sections changes.

`OpenTuiMcp` and `OpenTuiSkills` support inline placement through `OpenTuiToolPane`. The panel uses the size of the content area without any additional backdrop, border or modal padding. When `/mcp` or `/skills` is called, the same component uses `OpenTuiDialog`. The MCP controller, skill directory, rules, trust, cancellation and data storage are common to both opening methods.

<a name="жизненный-цикл-и-ввод"></a>

## Lifecycle and input

Settings loads MCP the first time you visit the section. Visited panels remain mounted: the transition retains its shape, current screen, search and selection. The general `SettingsPanelControl` is located in a separate module; `flush` ends autosave before jumping; `back` controls indoor navigation.

`active` allows events to be processed only for the selected panel without confirmation over it; `focused` further limits the keyboard and native inputs to the content area. Ctrl+F, Tab and Escape are coordinated by Settings. In active content LSP Ctrl+F is passed to local server search; When focused in navigation it looks for sections. The remaining built-in panels retain the same route. MCP reports incomplete form, changed permission categories, and operation in progress through `onDirty`. Closing pending `flush`; The error saves the form and reason without the unsaved changes dialog. Ctrl+C and the first Escape during the MCP test transmit the cancellation to the controller.

In Skills and MCP, the local `tab(reverse)` traverses the panel areas and returns `false` at the border so that Settings passes focus to the next area. The skill bar switches ←/→; actions use the general model `MenuAction`. Task selection, creation, and modification are performed after Settings is closed. The delayed transition is executed only after the records have completed successfully. The pin is applied immediately and is not considered an unsaved form.

<a name="владелец-и-границы"></a>

## Owner and boundaries

When you open Settings, the application grabs the workspace root, conversation controller and its generation. MCP is created for the original root; skill actions check the original generation. Before preparing the message, the owner is checked again, then the catalog or source of the skill is read. An outdated choice shows an error and does not write to another conversation. A reading error after closing settings is also displayed in the chat.

View does not call the model and does not execute MCP tools. Connecting, diagnosing and adding a MCP server are performed using explicit actions. Secrets remain in the same secure storage; fields only show a mask and do not receive input when the panel is hidden. Incomplete installation forms MCP are valid until Settings is closed; installing, trusting, and running remain explicit actions. The remaining parameters are saved automatically.

<a name="атомарная-запись-на-windows"></a>

## Atomic write on Windows

The native script detected `EPERM` when replacing config, which was simultaneously read by the check. The general `replaceAtomicFile` in `utils/atomic-file.ts` repeats only the rename of the same temporary file in Windows `EPERM/EACCES/EBUSY`, with the same session storage limit of 2 seconds and checking the owner before each attempt. The old file is not deleted. Saving config and MCP use this helper; `replaceSessionFile` remains a compatible name for session callers. Serialization of updates, revision and trust do not change. Permanent blocking returns an error rather than success.

<a name="адаптация-размеров"></a>

## Adaptation of sizes

The panel calculates rows from the available area, taking into account title, status, actions and notification. On a narrow screen, the library displays a list; instructions, description, and source are available through the Instructions action. The small size does not recreate the native input and saves the cursor. tiny-dialog uses an opaque background so that the characters of the chat behind it do not interfere with reading; the renderables structure remains stable during resize.

Public SDK and engine protocol do not change. Extensions, Web, LSP, background tasks and assistants already had built-in panels and retain their placement.

<a name="единое-меню-lsp"></a>

## Single menu LSP

In the current sources, LSP uses the same `OpenTuiLspSettings` when entering through the panel, F9 and Settings. Internal `lspUiTarget` queries the shell for route `tools.lsp`; separate generic view `analysis` has been removed. Switches are saved in narrow patches immediately, a valid manual form is saved automatically. The draft remains when searching, returning to the list, switching sections and resizing. [Semantics and recording contract](lsp-menu.md), [checks and personnel](../contributors/reports/lsp-menu.md).

The common [focus and named action contract](menu-navigation.md) defines compact string, Enter/Space handling, and saving input owner.

[Auto-save and connection queue](settings-autosave.md) describes the current recording contract.
