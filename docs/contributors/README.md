# Материалы для участников проекта

[Документация](../README.md) · [Разработка](../development.md) · [Карта архитектуры](../architecture.md)

Отчёты фиксируют реализацию и проверки указанного source. Их результаты не распространяются автоматически на последующие изменения. Пользовательские действия описаны в справке, текущие технические контракты — в архитектуре.

## Разработка и правила

- [Окружение и сборка](../development.md).
- [Порядок проверок и CI](testing.md).
- [Проверки отдельных возможностей](feature-checks.md).
- [Правила работы и документации](../../AGENTS.md).
- [Совместная работа с концептом Desktop](desktop-sync.md) — только при отдельном поручении по Desktop.

## Выпуски

| Выпуск | Материалы |
| --- | --- |
| [CLI 0.6.59](reports/release-0.6.59.md) | Профиль GPT‑6.2, проверки трёх ОС и контрольные суммы |
| [CLI 0.6.56](reports/release-0.6.56.md) | Менеджер рабочих копий во время запроса, проверки трёх ОС и контрольные суммы |
| [CLI 0.6.55](reports/release-0.6.55.md) | Глубина рассуждений, проверки трёх ОС и контрольные суммы |
| [CLI 0.6.54](reports/release-0.6.54.md) | Освобождение ресурсов после GNU `timeout`, проверки трёх ОС и контрольные суммы |
| [CLI 0.6.53](reports/release-0.6.53.md) | Точная диагностика run_shell, проверки трёх ОС, SDK и контрольные суммы |
| [CLI 0.6.52](reports/release-0.6.52.md) | Пакеты Arch и Fedora, каналы установки, CI и контрольные суммы |
| [CLI 0.6.51](reports/release-0.6.51.md) | Ожидание модели, подготовка LSP, подключение ChatGPT, CI и контрольные суммы |
| [CLI 0.6.50](reports/release-0.6.50.md) | Сохранение модели, выбор папки, восстановление команд, native CI и контрольные суммы |
| [CLI 0.6.49](reports/release-0.6.49.md) | Навигация меню, надёжность инструментов, полный native CI и контрольные суммы |
| [CLI 0.6.48](reports/release-0.6.48.md) | Единое меню LSP, переключатели, native CI и контрольные суммы |
| [CLI 0.6.47](reports/release-0.6.47.md) | Общий `/resume`, окно истории, Native validation и контрольные суммы |
| [CLI 0.6.46](reports/release-0.6.46.md) | Исправление `/compact`, лимиты моделей, компактная главная, CI и контрольные суммы |
| [CLI 0.6.45](reports/release-0.6.45.md) | Сжатие контекста, очистка команд, Native validation и контрольные суммы |
| [CLI 0.6.44](reports/release-0.6.44.md) | Запуск без проекта, допуск путей, контекст агента, CI и контрольные суммы |
| [CLI 0.6.43](reports/release-0.6.43.md) | Исправления установки навыков, допуск source и контрольные суммы |
| [CLI 0.6.42](reports/release-0.6.42.md) | Установка навыков, структура документации, CI и контрольные суммы |
| [CLI 0.6.41](reports/release-0.6.41.md) | Оформление, искра, чистая главная, CI и контрольные суммы |
| [CLI 0.6.40](reports/release-0.6.40.md) | Менеджер рабочих копий, исправления провайдеров и проверка поставки |
| [CLI 0.6.39](reports/release-0.6.39.md) | Допуск source и опубликованные файлы |
| [CLI 0.6.38](reports/release-0.6.38.md) | Интерактивные расширения и события агента |
| [CLI 0.6.37](reports/release-0.6.37.md) | Потоковые ответы и проверка поставки |

История остальных версий находится в [CHANGELOG](../../CHANGELOG.md) и [GitHub Releases](https://github.com/TheAsrada/ChiselCode/releases).

## Реализация

### Интерфейс и работа в чате

| Область | Отчёт |
| --- | --- |
| Навигация и клавиши меню | [Именованные действия, размеры и кадры](reports/menu-keybindings.md) |
| Выбор папки `/cwd` | [Одноколоночное окно: настоящие кадры и воспроизведение](../assets/folder-picker/README.md) |
| Общий дизайн и исследование OpenCode | [Оформление интерфейса](reports/interface-design.md) |
| Искра и состояния запроса | [Анимация активности](reports/request-activity.md) |
| Паузы ответа и ошибки запуска HTML LSP | [Разбор сессии и кадр OpenTUI](reports/provider-wait-and-lsp.md) |
| Команды на главной | [Главная без служебной ленты](reports/home-commands.md) |
| Главная и автоматическая панель | [Навигация](reports/clean-navigation.md) |
| Главная без проекта, допуск и контекст агента | [Реализация запуска и проверки](reports/project-startup.md) |
| Графика OpenTUI | [Удаление ASCII и проверки оформления](reports/opentui-graphics.md) |
| Действия агента и навыки | [Сводки инструментов](reports/tool-actions.md) · [Первичная проверка создания навыков](reports/skill-creator.md) |
| Статусы возможностей | [UI contributions](reports/ui-contributions.md) |
| Настройки MCP и навыков | [Встраивание в Settings](reports/settings-tools.md) |
| Анализ кода и серверы | [Единое меню LSP, кадры и проверки](reports/lsp-menu.md) |

### Расширения

| Область | Отчёт |
| --- | --- |
| Внешние пакеты и SDK | [Загрузка и доверие](reports/external-extension-loader.md) |
| Установка и версии | [Транзакции пакетов](reports/extension-packages.md) |
| Каталог и карточки | [Интерфейс управления](reports/extensions-cards.md) |
| Настройки | [Поля и сохранение](reports/extension-settings.md) |
| Темы | [Подключение палитр](reports/extension-themes.md) |
| Композиция интерфейса | [Создание и live UI](reports/ui-composition.md) |
| Интерактивные элементы и middleware | [Формы, панели и события](reports/extension-widgets.md) |

### Runtime и инструменты

| Область | Отчёт |
| --- | --- |
| Помощники | [Реализация и проверки](reports/subagents.md) |
| Фоновые задачи | [Владение процессами](reports/background-tasks.md) |
| Побочные вопросы | [Запросы модели](reports/model-requests.md) |
| Рабочие копии | [Сервис Git](reports/worktrees.md) · [Графический менеджер](reports/worktree-manager-0.6.40.md) |
| Web Search | [Поисковые сервисы](reports/web-search.md) |
| Скачивание и контекст помощников | [Интернет и дочерние задачи](reports/internet-subagents.md) |
| Обновление Windows | [Замена EXE и перезапуск](reports/windows-update.md) |

## Диагностика и исследования

- [ChiselCode и Codex CLI на Omarchy, 26 ноября 2026](../benchmarks/chiselcode-vs-codex-omarchy-20261126T134028Z/README.md) — парный замер GPT-6.2 Sol High, тесты и журналы.
- [ChiselCode и Codex в Codex Cloud: предварительная проверка GPT-6.2 Sol](../benchmarks/chiselcode-vs-codex-2026-11-17.md).
- [Продолжение работы после комментария, проверка исправлений и сравнение на Qwen3.5‑9B](reports/agent-continuation.md).
- [Аудит поведения агента, инженерные источники и сравнение на локальной модели](reports/agent-behavior.md).
- [Live A/B общего системного промпта: результаты и ограничения квоты](reports/system-prompt-live.md).

- [Аудит восстановления ChiselCode с локальной Qwen: семь сбоев, итог и ограничения](reports/qwen-resilience-audit.md).
- [Восстановление внутреннего помощника: Astra Ultra, 28 квитанций и семь отказов](reports/astra-child-resilience-audit.md).
- [Локальный адаптер для внешнего worker: запуск и протокол](../../dev/astra-relay/README.md) — только ветка `dev/astra-relay`, не компонент релиза.
- [Устойчивость цикла инструментов: аргументы, повторы и завершение](reports/tool-cycle-reliability.md).
- [Отказы провайдера и клиентские ошибки](reports/provider-client-diagnostics.md).
- [Сессия с рабочими копиями](reports/worktree-session-review.md).
- [Сохранённые разговоры и снятие квот помощников](reports/conversation-diagnostics.md).
- [Отказы и результаты Web Fetch](reports/web-fetch-diagnostics.md).
- [CI и измерение времени](reports/ci-efficiency.md).
- [Полнота CI и обязательные проверки перед публикацией](reports/release-ci-completeness.md).
- [История перехода на профили провайдеров](reports/provider-migration.md).

## Планы

- [Системный промпт: аудит и план переработки](plans/system-prompt.md) — исторический план первого этапа. [Реализованный контракт](../architecture/system-prompt.md) описывает текущие исходники.
- [Упрощение горячих клавиш в меню](plans/menu-keybindings.md) — исходный план; [отчёт реализации](reports/menu-keybindings.md) содержит изменения навигации, кадры и проверки текущих исходников.
- [Единое меню LSP и управление серверами](plans/lsp-menu.md) — исходные требования; [принятое решение](../architecture/lsp-menu.md) и [проверки реализации](reports/lsp-menu.md) описывают текущие исходники.
- [Контекст агента и Markdown](plans/agent-environment.md) — исходный план identity запроса, снимка OpenTUI и переносов в таблицах; реализация выпущена в [CLI 0.6.44](reports/release-0.6.44.md).
- [Запуск, выбор проекта и контекст приложения](plans/project-startup.md) — исходный план разделения ChiselCode Home и рабочей папки; [принятое решение](../architecture/project-startup.md) описывает реализацию, выпущенную в CLI 0.6.44.
- [Исходный план менеджера рабочих копий](plans/worktree-manager.md); состояние реализации — в отчётах выше.

Планы и исследования сохраняют контекст принятия решений. Наличие плана не означает публикацию возможности.

## Связанные справочники

- [Совместимость OpenTUI](../opentui-compatibility.md) · [Терминальная матрица](../opentui-terminal-matrix.md).
- [Дизайн боковой панели](../design/sidebar.md).
- [Просмотр изменений файлов](../file-edit-ux.md).
