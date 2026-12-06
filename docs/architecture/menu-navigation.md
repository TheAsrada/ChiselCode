<a name="фокус-и-действия-встроенных-меню"></a>

# Built-in menu focus and actions

[Architecture](../architecture.md) · [Hot keys](../keybindings.md) · [Checks and personnel](../contributors/reports/menu-keybindings.md)

Status: accepted for CLI 0.6.49.

<a name="причина-и-решение"></a>

## Reason and solution

Local combinations varied between windows. Buttons could remain accessible only by the mouse or disappear at low heights. Built-in menus use normal area traversal and named actions; Global home and chat transitions are saved.

`MenuAction` connects stable ID, signature, availability and callback. `useMenuNavigation` stores the scope and ID of the selected action, skips disabled, handles Tab/Shift+Tab, arrows and Enter/Space. `MenuActions` shows the same operations: a row of buttons, if there is enough width, or one iterable line “Actions: …”. Focus transition, selection and resize do not trigger a callback. Repeating Enter/Space with `repeated` does not perform the action again.

<a name="области-и-вложенные-панели"></a>

## Panes and subpanels

Order - subsections, search, list or content, actions. ←/→ change the subsection on the strip; in actions, select an operation. Native input retains native editing and pasting; Space in the field remains a space. Home/End and PgUp/PgDn work in lists and views. Esc closes the subview or returns back to the current route. In Settings, exiting editing ends the autosaving of valid parameters; Canceling login waits and pending additions remains a separate scenario.

Settings controls section search and closing; before the transition completes entries via `SettingsPanelControl.flush`. Ctrl+S remains a compatible way to end the current form entry, but is not required for autosave. Skills and MCP provide `SettingsPanelControl.tab(reverse)`: inside the panel it moves focus, on the border it returns `false` to the shell. The remaining panels retain their form controllers. The sidebar strip has a separate focus; The helper tree continues to use ←/→ for branches.

<a name="владелец-и-операции"></a>

## Owner and Operations

`useUiKeyboard` saves the order of handlers and a snapshot of subscribers before dispatch; The new dialog does not receive Enter when it opens. `useOverlayInputOwner` captures the owner before processing. `DialogAction` keeps checking mouse press/release, owner and sizes. The new action model does not perform runtime operations on its own.

`terminal-keys.ts:isCtrlC` recognizes Ctrl+C from `KeyEvent.name` and Kitty's base code for one non-Latin character. ASCII layouts retain the entered key: for example, Dvorak Ctrl+J does not turn into Ctrl+C. Helper checks the key and Ctrl; additional modifiers and action remain with the owner of the input. Chat eliminates Shift, clipboard handles copying separately, modal windows save their route. The original `KeyEvent` is not modified and `SIGINT` is not synthesized: the event goes through the usual owner capture, cancellation and cleanup.

MCP check, permissions, root, revisions, atomic write, undo and cleanup use the old controllers. "Stop all..." captures task IDs before confirmation; the new task is not added to this set. Deleting history requires a separate confirmation and does not repeat the shell. Fields, slash commands, SDK extensions, custom combinations and dependencies do not change.
