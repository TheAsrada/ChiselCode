<a name="навигация-меню-и-именованные-действия"></a>

# Menu Navigation and Named Actions

[Participant Materials](../README.md) · [Plan](../plans/menu-keybindings.md) · [Focus Contract](../../architecture/menu-navigation.md) · [Keys](../../keybindings.md)

Change for CLI 0.6.49 implements a menu plan based on `977c4a4cb0026d138b45b78318c2e517be996377` (0.6.48). The already implemented menu LSP has been saved. React and OpenTUI 0.5.12 were not updated.

<a name="поведение"></a>

## Behavior

Models, skills and history are accessed through the Tab: subsections, search, list, actions. Manual ID and update are available when the catalog is incomplete; skill instructions scroll. The compact line allows you to select every available operation. Settings saves Ctrl+F and Ctrl+S of the current form; F2 and local partition commands have been removed. In the sidebar, Tab reaches the section bar, ←/→ select a section. Working copies, helpers, and background use named actions; confirmations and operation controllers are preserved.

Removed combinations are not transmitted to the chat outside the open window. Global home keys, input history, tabs, diff, buffer and confirmations are saved. `/help` not returned.

<a name="настоящие-кадры-до-и-после"></a>

## Real before and after shots

“Before” is obtained from the `977c4a4` sources, “after” is from the implementation of this change. Demo data is isolated, no connection to API required. PNG are obtained from native `captureSpans`, the original TXT/JSON are nearby. Old illustrations from previous issues are saved in their reports.

| Window | Up to, 80×24 | After, 80×24 |
| --- | --- | --- |
| Models | [Frame](../../assets/menu-keybindings/before-models-80x24.png) | [Frame](../../assets/menu-keybindings/after-models-80x24.png) |
| Skills | [Frame](../../assets/menu-keybindings/before-skills-80x24.png) | [Frame](../../assets/menu-keybindings/after-skills-80x24.png) |
| History | [Frame](../../assets/menu-keybindings/before-sessions-80x24.png) | [Frame](../../assets/menu-keybindings/after-sessions-80x24.png) |
| Settings | [Frame](../../assets/menu-keybindings/before-settings-80x24.png) | [Frame](../../assets/menu-keybindings/after-settings-80x24.png) |

Compact frames 32×10: [models](../../assets/menu-keybindings/after-models-32x10.png), [skills](../../assets/menu-keybindings/after-skills-32x10.png), [history](../../assets/menu-keybindings/after-sessions-32x10.png), [Settings](../../assets/menu-keybindings/after-settings-32x10.png). [All sizes and reproduction](../../assets/menu-keybindings/README.md).

<a name="проверки"></a>

## Checks

On Windows, spot native tests were performed on models, skills, history, Settings/MCP, panels, assistants, backgrounds and working copies. The new matrix of 17 tests in `menu-keybindings.test.tsx` checks named operations at 120x40, 80x24, 60x15 and 32x10, unchecked combinations, Russian ID entry, instruction scrolling, delete confirmation and held key after resize. Production fixtures keep checks for real root, permissions, save and cleanup; the path to action changes.

In the prepared Windows working tree, `test:fast` (492 tests), typecheck, lint and build passed; CLI JS returned 0.6.49. Lint completed without errors, with 418 warnings and 58 infos. `docs:check` verified 136 pages and 1536 local links without errors. A separate run of 141 UI tests and subsequent affected tests passed; these sets intersect and do not add up. Runtime scripts for history, Settings, working copies, background and the usual TUI assistants have passed. The parent delegation check reached the existing 45s limit once; the only point repetition was completed in 44.4 s. The limit and assertions did not change.

The final results of the exact release source, six jobs Native validation and publication are saved in the [report CLI 0.6.49](release-0.6.49.md). The system clipboard is additionally tested in native CI Windows/macOS. Physical terminals and macOS Intel are not confirmed by this local renderer run.
