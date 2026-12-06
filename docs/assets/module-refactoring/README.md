<a name="opentui-после-рефакторинга-модулей"></a>

# OpenTUI after module refactoring

[Documentation](../../en/README.md) [Module boundaries](../../architecture/module-boundaries.md)

Footage received November 10, 2026 on Linux from real OpenTUI 0.5.12 via `testRender`/`captureSpans`. PNG were exported by a standard script from the original JSON; TXT saves cell text. This is a headless renderer, not snapshots of physical terminals.

| Scenario | Frame |
| --- | --- |
| Home production application | [120×36](obsidian-home-120x36.png) |
| Completed conversation | [120×36](obsidian-chat-120x36.png) |
| Editing a profile after an error and delayed recording | [120×40](connections-120x40.png) · [80×24](connections-80x24.png) · [40×16](connections-40x16.png) · [24×8](connections-24x8.png) |

For built-in menus, all 16 `captureSpans` JSON before/after highlighting UI modules were separately compared: models, skills, history and Settings on four sizes. The text, colors, attributes and sizes matched. Autosave fixture tested saving new input and cursor on delay, resize, write error, closing and reopening. Production design fixture checked home, chat, Unicode, resize, search and lack of model calls from the menu.

Playing from the repository root:

```bash
CHISEL_AUTOSAVE_CAPTURES=/tmp/chisel-captures bun test tests/unit/settings-autosave-runtime.test.tsx
CHISEL_DESIGN_CAPTURES=/tmp/chisel-captures bun tests/fixtures/tui-ui-design.ts
python scripts/render-terminal-captures.py /tmp/chisel-captures
bun tests/fixtures/menu-captures.tsx /tmp/chisel-menus before
```

To compare the menu, run the last command before and after the change with different directories and the same argument `before`, then compare JSON. Fixture only uses isolated sample data.
