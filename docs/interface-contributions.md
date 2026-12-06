<a name="статусы-и-панели-возможностей"></a>

# Statuses and feature panels

[Documentation](en/README.md) [Interactive mode](interactive.md)

The statuses of code analysis, background tasks and helpers are in the general navigation system. Viewing details saves the draft and chat position and does not send a model request or trigger a review automatically.

<a name="где-искать"></a>

## Where to look

| Place | What does it show |
| --- | --- |
| F9 or Menu → Service status | List of code analysis statuses, background tasks, helpers and extensions |
| Panel → Context | Model, Flow, Project and Git, then Code Review and additional sections |
| Panel → Menu | "Background Tasks" and "Agents" in the conversation group; code analysis in the project group |

The code analysis status and menu item appears when [LSP is enabled for project](lsp.md#enable-analysis).

In the current source after CLI 0.6.40, the arrow keys select a menu item, **Enter** or **Space** opens it, `/` starts a search, and **Esc** returns to chat. Search accepts digits and brackets as text. Pressing Enter from the menu preserves the draft. Space and Enter retain their editor behavior. F7 opens subagents, F8 opens background tasks, and F9 opens service status. Ctrl+B, F4, F6, and Shift+Tab retain their shortcuts. On a wide home screen, model selection, history, and settings are available next to the input. Open service status through F9 or the menu.

<a name="читать-подробности"></a>

## Read details

The status of the code analysis leads to the [server directory and LSP](lsp.md#select-a-server-and-view-diagnostics) diagnostics. In extension views, `/` opens search, Next Page loads next page, Tab switches actions.

Background tasks open in their own window with their owners, saved logs and stopping the selected process. "Agents" leads to an existing assistant tree. Closing the window keeps them running. Background task and assistant data is specific to the current conversation; code analysis is common for conversations of one project.

On a small terminal, the statuses remain in the F9 list, and the details window takes up the available surface. Menu items remain available. Dynamic data refresh does not open windows or switch panels.

<a name="доступность"></a>

## Availability

The general interface mechanism is available starting from [**0.6.24**](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.24). Release published October 12, 2026; Windows, macOS and Linux installers are available on his page. Check installed version: `chisel --version`.

The app comes with built-in features. The prepared external package is connected through a separate [workflow verification and trust](extensions.md); The loader's availability is indicated in its help. Installation, update, removal and selection of the active version are available in Settings → Extensions. The system does not add long-term memory or search through it.

Related topics: [Background tasks](background-tasks.md), [Helpers](subagents.md), [Customizing code analysis](lsp.md), [Permissions](permissions.md).

[Return to documentation](en/README.md)

The design of all statuses and panels uses the selected common palette. [Built-in themes and extension themes](themes.md).

<a name="собственное-оформление"></a>

## Own design

Starting with 0.6.33, extensions can change named areas of OpenTUI: add panels, wrap, replace and hide regular elements. Secure confirmations are saved. [Creation of a UI mod and inclusion of](ui-mods.md), [author's contract](extensions/ui-composition.md). Alt+U opens the actions of its buttons from the keyboard.

<a name="лимиты-подписки-chatgpt"></a>

## ChatGPT subscription limits

When you select a connected ChatGPT profile, the “Context” tab shows the remaining limits and reset time. The block adds a standard subscription extension; when you switch to the API profile, it is hidden. Unknown or outdated data is clearly marked. [Connecting and disconnecting an account](providers.md#chatgpt-subscription).
