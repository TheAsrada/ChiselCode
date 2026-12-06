# Главная без служебных кнопок

[Реализация и проверки](../../contributors/reports/clean-navigation.md) · [Панель сеанса](../../design/sidebar.md)

Это кадры настоящего OpenTUI 0.5.12. PNG экспортированы из `captureSpans` скриптом `scripts/render-terminal-captures.py`; одноимённые JSON сохраняют native spans, TXT — `captureCharFrame` с исходным заполнением строк.

| Сценарий | Obsidian | Paper |
| --- | --- | --- |
| Главная без технических кнопок | [PNG](../../../assets/clean-navigation/obsidian-home.png) | [PNG](../../../assets/clean-navigation/paper-home.png) |
| Автоматическая панель чата | [PNG](../../../assets/clean-navigation/obsidian-chat.png) | [PNG](../../../assets/clean-navigation/paper-chat.png) |
| Состояния сервисов по F9 | [PNG](../../../assets/clean-navigation/obsidian-services.png) | [PNG](../../../assets/clean-navigation/paper-services.png) |
| Узкий чат, 80×24 | [PNG](../../../assets/clean-navigation/obsidian-narrow.png) | [PNG](../../../assets/clean-navigation/paper-narrow.png) |

Главная и F9 сняты через обычный `runOpenTuiAgent` в `tests/fixtures/tui-ui-contributions.ts` с реестром встроенных возможностей. Кадры чата и узкого окна сняты native renderer в `tests/unit/opentui-sidebar.test.tsx`; тест переключает настоящие `TuiWorkspace`/`TuiController`, проверяет фокус и черновик. Это fixture-данные; внешняя модель для снимков не вызывалась.
