<a name="выбор-папки-настоящий-opentui"></a>

# Folder selection: real OpenTUI

[Documentation](../../en/README.md) · [Select project](../../getting-started.md#2-select-a-project) · [Starter](../../architecture/project-startup.md)

The frames are obtained by native OpenTUI 0.5.12 on React. Demo paths are specified by fixture; PNG are built from the actual `captureSpans`, without redrawing the interface. The changes have been published in [CLI 0.6.50](../../contributors/reports/release-0.6.50.md).

The window contains the path, folders and individual actions. The selection of a line is visible by the background and marker `>`; the main button is filled with accent. On a small screen, the line “Actions: …” retains access to all operations through the arrows. There are no recent projects, dates, repeat paths or right panel.

<a name="светлая-тема"></a>

## Light theme

![Paper, real OpenTUI 80×24](paper-80x24.png)

<a name="тёмная-тема"></a>

## Dark theme

![Obsidian, real OpenTUI 80×24](obsidian-80x24.png)

<a name="размеры-и-исходные-кадры"></a>

## Dimensions and source frames

When you enter a partial path, the list shows matches without Enter:

![Incomplete path, real OpenTUI 80×24](paper-filter-80x24.png)

| Size | Paper | Obsidian |
| --- | --- | --- |
| 120×40 | [PNG](paper-120x40.png) · [TXT](paper-120x40.txt) · [JSON](paper-120x40.json) | [PNG](obsidian-120x40.png) · [TXT](obsidian-120x40.txt) · [JSON](obsidian-120x40.json) |
| 80×24 | [PNG](paper-80x24.png) · [TXT](paper-80x24.txt) · [JSON](paper-80x24.json) | [PNG](obsidian-80x24.png) · [TXT](obsidian-80x24.txt) · [JSON](obsidian-80x24.json) |
| 60×15 | [PNG](paper-60x15.png) · [TXT](paper-60x15.txt) · [JSON](paper-60x15.json) | [PNG](obsidian-60x15.png) · [TXT](obsidian-60x15.txt) · [JSON](obsidian-60x15.json) |
| 32×10 | [PNG](paper-32x10.png) · [TXT](paper-32x10.txt) · [JSON](paper-32x10.json) | [PNG](obsidian-32x10.png) · [TXT](obsidian-32x10.txt) · [JSON](obsidian-32x10.json) |

<a name="воспроизвести"></a>

## Play

In PowerShell from the root of the repository:

```powershell
$env:CHISEL_PROJECT_CAPTURES = "docs/assets/folder-picker"
bun test tests/unit/opentui-projects.test.tsx
python scripts/render-terminal-captures.py docs/assets/folder-picker
Remove-Item Env:CHISEL_PROJECT_CAPTURES
```

The exporter needs Pillow. Component checks use a real renderer and managed navigation responses: dimensions, input, focus, late responses, rare matches, cancel, and anti-reopen. `project-navigation.test.ts` separately reads the real filesystem, and `project-startup.test.ts` launches the application, restarts it and sends the real request to the local HTTP provider. [Check procedure](../../contributors/testing.md).
