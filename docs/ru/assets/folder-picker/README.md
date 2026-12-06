# Выбор папки: настоящий OpenTUI

[Документация](../../README.md) · [Выбрать проект](../../getting-started.md#2-выберите-проект) · [Устройство запуска](../../architecture/project-startup.md)

Кадры получены нативным OpenTUI 0.5.12 на React. Демонстрационные пути заданы fixture; PNG построены из фактических `captureSpans`, без перерисовки интерфейса. Изменения опубликованы в [CLI 0.6.50](../../contributors/reports/release-0.6.50.md).

Окно содержит путь, папки и отдельные действия. Выделение строки видно по фону и маркеру `>`; основная кнопка залита акцентом. На малом экране строка «Действия: …» сохраняет доступ ко всем операциям через стрелки. Недавних проектов, дат, повторных путей и правой панели нет.

## Светлая тема

![Paper, настоящий OpenTUI 80×24](../../../assets/folder-picker/paper-80x24.png)

## Тёмная тема

![Obsidian, настоящий OpenTUI 80×24](../../../assets/folder-picker/obsidian-80x24.png)

## Размеры и исходные кадры

При вводе неполного пути список показывает совпадения без Enter:

![Неполный путь, настоящий OpenTUI 80×24](../../../assets/folder-picker/paper-filter-80x24.png)

| Размер | Paper | Obsidian |
| --- | --- | --- |
| 120×40 | [PNG](../../../assets/folder-picker/paper-120x40.png) · [TXT](../../../assets/folder-picker/paper-120x40.txt) · [JSON](../../../assets/folder-picker/paper-120x40.json) | [PNG](../../../assets/folder-picker/obsidian-120x40.png) · [TXT](../../../assets/folder-picker/obsidian-120x40.txt) · [JSON](../../../assets/folder-picker/obsidian-120x40.json) |
| 80×24 | [PNG](../../../assets/folder-picker/paper-80x24.png) · [TXT](../../../assets/folder-picker/paper-80x24.txt) · [JSON](../../../assets/folder-picker/paper-80x24.json) | [PNG](../../../assets/folder-picker/obsidian-80x24.png) · [TXT](../../../assets/folder-picker/obsidian-80x24.txt) · [JSON](../../../assets/folder-picker/obsidian-80x24.json) |
| 60×15 | [PNG](../../../assets/folder-picker/paper-60x15.png) · [TXT](../../../assets/folder-picker/paper-60x15.txt) · [JSON](../../../assets/folder-picker/paper-60x15.json) | [PNG](../../../assets/folder-picker/obsidian-60x15.png) · [TXT](../../../assets/folder-picker/obsidian-60x15.txt) · [JSON](../../../assets/folder-picker/obsidian-60x15.json) |
| 32×10 | [PNG](../../../assets/folder-picker/paper-32x10.png) · [TXT](../../../assets/folder-picker/paper-32x10.txt) · [JSON](../../../assets/folder-picker/paper-32x10.json) | [PNG](../../../assets/folder-picker/obsidian-32x10.png) · [TXT](../../../assets/folder-picker/obsidian-32x10.txt) · [JSON](../../../assets/folder-picker/obsidian-32x10.json) |

## Воспроизвести

В PowerShell из корня репозитория:

```powershell
$env:CHISEL_PROJECT_CAPTURES = "docs/assets/folder-picker"
bun test tests/unit/opentui-projects.test.tsx
python scripts/render-terminal-captures.py docs/assets/folder-picker
Remove-Item Env:CHISEL_PROJECT_CAPTURES
```

Для экспортера нужен Pillow. Компонентные проверки используют настоящий renderer и управляемые ответы навигации: размеры, ввод, фокус, запоздалые ответы, редкие совпадения, отмену и защиту от повторного открытия. `project-navigation.test.ts` отдельно читает настоящий filesystem, а `project-startup.test.ts` запускает приложение, перезапускает его и отправляет реальный запрос локальному HTTP-провайдеру. [Порядок проверок](../../contributors/testing.md).
