<a name="кадры-фоновых-задач"></a>

# Background task frames

[Test report](../../contributors/reports/background-tasks.md) [Help](../../background-tasks.md)

`ordinary-tui` is a real `runOpenTuiAgent` and a real local process. `state-projection` - native renderer with controlled state entries and a list load of 256 entries; This is a mapping test, not a proof of running 256 processes.

Each PNG has the same name TXT (`captureCharFrame`) and JSON (`captureSpans`). PNG is exported from these spans via `scripts/render-terminal-captures.py`.

<a name="обычный-запуск"></a>

## Normal launch

| Size | Obsidian | Graphite | Ember | Paper |
| --- | --- | --- | --- | --- |
| 160x50 | [unicode](obsidian-unicode-ordinary-tui-160x50-background-popup.png) / [ascii](obsidian-ascii-ordinary-tui-160x50-background-popup.png) | [unicode](graphite-unicode-ordinary-tui-160x50-background-popup.png) / [ascii](graphite-ascii-ordinary-tui-160x50-background-popup.png) | [unicode](ember-unicode-ordinary-tui-160x50-background-popup.png) / [ascii](ember-ascii-ordinary-tui-160x50-background-popup.png) | [unicode](paper-unicode-ordinary-tui-160x50-background-popup.png) / [ascii](paper-ascii-ordinary-tui-160x50-background-popup.png) |
| 120x40 | [unicode](obsidian-unicode-ordinary-tui-120x40-background-popup.png) / [ascii](obsidian-ascii-ordinary-tui-120x40-background-popup.png) | [unicode](graphite-unicode-ordinary-tui-120x40-background-popup.png) / [ascii](graphite-ascii-ordinary-tui-120x40-background-popup.png) | [unicode](ember-unicode-ordinary-tui-120x40-background-popup.png) / [ascii](ember-ascii-ordinary-tui-120x40-background-popup.png) | [unicode](paper-unicode-ordinary-tui-120x40-background-popup.png) / [ascii](paper-ascii-ordinary-tui-120x40-background-popup.png) |
| 80x24 | [unicode](obsidian-unicode-ordinary-tui-80x24-background-popup.png) / [ascii](obsidian-ascii-ordinary-tui-80x24-background-popup.png) | [unicode](graphite-unicode-ordinary-tui-80x24-background-popup.png) / [ascii](graphite-ascii-ordinary-tui-80x24-background-popup.png) | [unicode](ember-unicode-ordinary-tui-80x24-background-popup.png) / [ascii](ember-ascii-ordinary-tui-80x24-background-popup.png) | [unicode](paper-unicode-ordinary-tui-80x24-background-popup.png) / [ascii](paper-ascii-ordinary-tui-80x24-background-popup.png) |
| 40x12 | [unicode](obsidian-unicode-ordinary-tui-40x12-background-popup.png) / [ascii](obsidian-ascii-ordinary-tui-40x12-background-popup.png) | [unicode](graphite-unicode-ordinary-tui-40x12-background-popup.png) / [ascii](graphite-ascii-ordinary-tui-40x12-background-popup.png) | [unicode](ember-unicode-ordinary-tui-40x12-background-popup.png) / [ascii](ember-ascii-ordinary-tui-40x12-background-popup.png) | [unicode](paper-unicode-ordinary-tui-40x12-background-popup.png) / [ascii](paper-ascii-ordinary-tui-40x12-background-popup.png) |
| 24x8 | [unicode](obsidian-unicode-ordinary-tui-24x8-background-popup.png) / [ascii](obsidian-ascii-ordinary-tui-24x8-background-popup.png) | [unicode](graphite-unicode-ordinary-tui-24x8-background-popup.png) / [ascii](graphite-ascii-ordinary-tui-24x8-background-popup.png) | [unicode](ember-unicode-ordinary-tui-24x8-background-popup.png) / [ascii](ember-ascii-ordinary-tui-24x8-background-popup.png) | [unicode](paper-unicode-ordinary-tui-24x8-background-popup.png) / [ascii](paper-ascii-ordinary-tui-24x8-background-popup.png) |

<a name="логи-и-карточки"></a>

## Logs and cards

[Pause and new lines](graphite-unicode-ordinary-tui-120x40-background-follow-paused.png) · [Stopped task](paper-unicode-ordinary-tui-120x40-background-stopped.png) · [Main chat](ember-unicode-ordinary-tui-120x40-background-main.png)

[Foreground: action “Into background”](obsidian-unicode-ordinary-tui-120x40-foreground-promotion.png) · [The same card after transfer](obsidian-unicode-ordinary-tui-120x40-promoted-card.png)

<a name="состояния-и-предел-числа-строк"></a>

## States and Row Limit

| Size | Obsidian | Graphite | Ember | Paper |
| --- | --- | --- | --- | --- |
| 160x50 | [unicode](obsidian-unicode-160x50-state-projection.png) / [ascii](obsidian-ascii-160x50-state-projection.png) | [unicode](graphite-unicode-160x50-state-projection.png) / [ascii](graphite-ascii-160x50-state-projection.png) | [unicode](ember-unicode-160x50-state-projection.png) / [ascii](ember-ascii-160x50-state-projection.png) | [unicode](paper-unicode-160x50-state-projection.png) / [ascii](paper-ascii-160x50-state-projection.png) |
| 120x40 | [unicode](obsidian-unicode-120x40-state-projection.png) / [ascii](obsidian-ascii-120x40-state-projection.png) | [unicode](graphite-unicode-120x40-state-projection.png) / [ascii](graphite-ascii-120x40-state-projection.png) | [unicode](ember-unicode-120x40-state-projection.png) / [ascii](ember-ascii-120x40-state-projection.png) | [unicode](paper-unicode-120x40-state-projection.png) / [ascii](paper-ascii-120x40-state-projection.png) |
| 80x24 | [unicode](obsidian-unicode-80x24-state-projection.png) / [ascii](obsidian-ascii-80x24-state-projection.png) | [unicode](graphite-unicode-80x24-state-projection.png) / [ascii](graphite-ascii-80x24-state-projection.png) | [unicode](ember-unicode-80x24-state-projection.png) / [ascii](ember-ascii-80x24-state-projection.png) | [unicode](paper-unicode-80x24-state-projection.png) / [ascii](paper-ascii-80x24-state-projection.png) |
| 40x12 | [unicode](obsidian-unicode-40x12-state-projection.png) / [ascii](obsidian-ascii-40x12-state-projection.png) | [unicode](graphite-unicode-40x12-state-projection.png) / [ascii](graphite-ascii-40x12-state-projection.png) | [unicode](ember-unicode-40x12-state-projection.png) / [ascii](ember-ascii-40x12-state-projection.png) | [unicode](paper-unicode-40x12-state-projection.png) / [ascii](paper-ascii-40x12-state-projection.png) |
| 24x8 | [unicode](obsidian-unicode-24x8-state-projection.png) / [ascii](obsidian-ascii-24x8-state-projection.png) | [unicode](graphite-unicode-24x8-state-projection.png) / [ascii](graphite-ascii-24x8-state-projection.png) | [unicode](ember-unicode-24x8-state-projection.png) / [ascii](ember-ascii-24x8-state-projection.png) | [unicode](paper-unicode-24x8-state-projection.png) / [ascii](paper-ascii-24x8-state-projection.png) |
