# Разработка расширений

[Документация](../README.md) · [Подключение пакета](../extensions.md) · [Архитектурный контракт](../architecture/external-extensions.md)

SDK v1 предназначен для готового self-contained ESM пакета. Runtime helpers предоставляет текущий host через default factory; автору не нужны renderer, внутренние `src` или соседняя копия ChiselCode.

| Задача автора | Руководство |
| --- | --- |
| Создать «Аврору», связать сервисы, добавить провайдера и обновить пакет | [Единый пакет и SDK](platform.md) |
| Собрать первый пакет и подключить его | [Быстрый старт](quickstart.md) |
| Описать manifest, пути и совместимость | [Формат пакета](package.md) |
| Упаковать ZIP и проверить установку/версии | [Пакеты и lifecycle](package-management.md) |
| Запланировать запуск инструмента | [Автоматизации](automations.md) |
| Определить tools, commands и запрос модели | [Инструменты и команды](tools-commands.md) |
| Добавить chat/UI, context, guards и собственное состояние | [Представления и lifecycle](contributions.md) |
| Заменить, скрыть или дополнить участки OpenTUI | [Композиция интерфейса и live UI](ui-composition.md) |
| Создать формы, панели, собственную графику и оформление | [Интерактивные элементы](interactive-ui.md) |
| Перехватывать запросы модели и вызовы инструментов | [События агента](agent-events.md) |
| Нарисовать анимированную сцену и снять кадры до установки | [Слои](themes.md#сцена-из-слоёв) · [Предпросмотр](testing.md#предпросмотр-без-установки) · [Пример «Зимний вечер»](../../examples/extensions/winter/README.md) |
| Добавить светлую и тёмную тему | [Палитры, проверка и lifecycle](themes.md) |
| Добавить общие поля настроек и секреты | [Параметры расширения](settings.md) |
| Проверить сборку и разобраться с отказом | [Проверки и ошибки](testing.md) |

API types: `import type { ExtensionFactory, HostSdk, ActivationContext, ToolDefinition, EffectPlan, ToolResult, Command, ModelPort, UiContribution, UiDetailsView, ServiceToken } from "chiselcode/extension-sdk"`. Полный список public exports находится в declarations этого entrypoint. Runtime exports для tooling — `API_VERSION`, `UI_SURFACES`, `BACKDROP_PRESETS`, `THEME_TOKENS` и `SDK_CAPABILITIES`; исполняемый пакет использует **injected** `sdk.defineTool` и `sdk.createServiceToken`.

Linked internal barrel `src/extensions/index.ts` остаётся интерфейсом встроенных возможностей и проверок. Он не является публичным SDK. Доверенный код работает in-process; cooperative timeouts и typed ports не изолируют произвольный JS от ОС.
