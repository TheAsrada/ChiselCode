<a name="боковая-панель-opentui"></a>

# OpenTUI Sidebar

[Contents](../en/README.md) · [Interactive mode](../interactive.md#sidebar) · [Helpers](../subagents.md)

The panel combines the application menu, conversation context and assistant tree. Section selection, focus and temporary opening belong to the current `TuiController`; the arrival of new assistant events keeps the tab explicitly selected. The context and menu scrolling is stored separately for each conversation and is reset when changing a session or project.

Starting with 0.6.36, the panel is automatically placed every time you enter a conversation, without changing focus. Local closing does not carry over to other screens and is not written in config. The old `ui.sidebarMode` is discarded when reading/saving; The theme and other settings are saved. On a narrow terminal, the automatic mode leaves the chat visible: drawer/fullscreen are opened only explicitly.

The design is based on a permanent tab bar, highlighting of the selected section, independent scrolling, and clear focus. The model and context have separate blocks; Helper states use theme colors, and the permission request is additionally marked `!N`. For an unknown window, there is no percentage. The panel uses a single OpenTUI graphic design.

Primary sources studied:

- [OpenTUI TabSelect](https://opentui.com/docs/components/tab-select/) - permanent options, highlighting selection, switching with arrows or brackets.
- [OpenTUI interaction](https://opentui.com/docs/core-concepts/interaction/) - one native focus, explicit routing of keyboard and mouse events.
- [OpenTUI ScrollBox](https://opentui.com/docs/components/scrollbox/) - separate viewport, keyboard, wheel and display of the selected line.
- [Example TabSelect](https://github.com/anomalyco/opentui/blob/main/packages/examples/src/tab-select-demo.ts) - Navigation next to individual content.
- [OpenCode Context Panel](https://github.com/anomalyco/opencode/blob/dev/packages/tui/src/feature-plugins/sidebar/context.tsx) - Compact model and context metrics.

The implementation has been tested with OpenTUI 0.5.12 installed. The strip is assembled from native `box`/`text`: this allows you to distribute three sections in 40 columns and coordinate them with the owner of the application input. `ContextSidebar` uses native scroll focus; menu and tree handle keys explicitly. The general stripe preserves the width of the chat and does not subscribe each block to resize the terminal.

`SidebarMenu` calls existing window and command handlers; permissions and tool execution remain at runtime. The menu includes native search and opens the item via Enter/Space, mouse or existing commands. Input owner prevents the draft from being sent or the same Enter being passed to a new dialog. Search saves text input of numbers and parentheses. [Local Focus and Action Contract](../architecture/menu-navigation.md). Sidebar does not launch helpers when opening the tree. Closing the panel saves the draft.

Interactive checks: mouse and keyboard tabs, opening settings from menus, dialog input isolation, draft saving and dedicated assistant when streaming, independent scrolling, right overlay and full narrow screen, four themes. Fixture `tests/fixtures/tui-subagents.ts` additionally opens menus and settings via `runOpenTuiAgent` with real delegation, tools, Git and saved sessions; the same script is included in the checks of the installed package and compiled assembly.

For playback frames:

```sh
CHISEL_SIDEBAR_CAPTURES=/tmp/chisel-sidebar bun test tests/unit/opentui-sidebar.test.tsx
CHISEL_CAPTURE_DIR=/tmp/chisel-runtime bun tests/fixtures/tui-subagents.ts
```

`.txt` files contain real frame symbols, `.json` - native spans with colors and attributes. A normal run of CLI does not use these variables.

Global status buttons have been removed from Prompt StatusLine. `status` contributions retain the previous owner/revision/action and are shown in F9; the same list is available through the menu. F8 resolves the existing owned `/tasks` navigation entry and sends its action through the former `ExtensionUiBinding`, without model/tool ​​execution and draft clearing. F7 saves the tree selection; the F7/F8/F9 hint on the main page is plain text.

Archived [menu frames before the Enter](../assets/sidebar/README.md) behavior update are saved for comparison. Current [frames of clean home, chat and narrow screen](../assets/clean-navigation/README.md) and [test results](../contributors/reports/clean-navigation.md) refer to current sources after 0.6.35.

The control is described in [interactive mode](../interactive.md#sidebar).
