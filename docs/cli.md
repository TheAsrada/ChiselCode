# CLI и автоматизация

[Документация](README.md) · [Главная](../README.md)

## Основные команды

```bash
chisel
chisel --launcher
chisel setup
chisel setup --provider openai
chisel doctor
chisel update
chisel update --json
chisel --help
chisel --version
```

`chisel update` показывает файл и способ обновления для установленной копии. `chisel update --json` выводит один объект с результатом проверки GitHub. [Установка и обновление](installation.md#обновление).

Без задачи открывается интерактивный режим, которому нужен терминал. С задачей в аргументах выполняется один запрос:

```bash
chisel --cwd ./my-project "Объясни структуру проекта"
chisel --cwd ./my-project --resume <session-id> "Продолжи анализ"
```

Флаг `--resume` ищет ID в текущем проекте или `--cwd`. Для выбора между проектами откройте `/resume` в интерактивном режиме: [поиск и восстановление сессий](sessions.md).

### Запустить MCP-навык

```bash
chisel --mode plan "/github:review PR 42"
```

Здесь `github` — ID настроенного сервера, а `review` — имя опубликованного навыка. Кавычки сохраняют команду и аргументы как одну задачу. [Подключение и просмотр навыков](skills.md#навыки-из-mcp).

## Флаги запроса

Для локальных пакетов расширений: `chisel extensions inspect/install/update/enable/disable/versions/rollback/remove/status/recover`. Эти команды не запускают внешний JS или модель. Установка по умолчанию выключена без доверия; [точные flags, ZIP и restart](extensions.md) описаны отдельно. Tarball приложения/SDK не является ZIP пакетом расширения.

Для внешних инструментов доступны `chisel mcp list`, `add`, `remove`, `info`, `tools`, `enable`, `disable`, `doctor`, `logs` и `trust`. `chisel mcp` показывает список без запуска команд. Общие `--cwd` и `--json` поддерживаются. `mcp doctor` возвращает 0 при успешных проверках, 2 при ошибке сервера, необходимом доверии или авторизации; ошибка команды возвращает 1. Примеры и настройка без TUI: [MCP → CLI](mcp.md#cli).

| Флаг | Назначение |
| --- | --- |
| `--cwd <path>` | Корень проекта; по умолчанию текущая папка терминала |
| `--launcher` | В текущих исходниках открыть главную без проекта; явный допустимый `--cwd` имеет приоритет |
| `--profile <profile-id>` | Конкретный аккаунт/profile |
| `--provider <provider>` | Compatibility выбор provider ID из `chisel providers list`; нужен единственный profile |
| `--model <model>` | ID модели выбранного сервиса |
| `--mode <build\|plan>` | Режим агента; новая сессия начинает в Build, resume без флага восстанавливает сохранённый режим |
| `--base-url <url>` | Адрес совместимого API |
| `--resume <session-id>` | Полный ID или однозначный префикс сессии текущего проекта |
| `--allow <tools>` | Разрешить перечисленные через запятую инструменты без вопроса |
| `--approval <режим>` | `default`, `acceptEdits`, `dontAsk` или `bypassPermissions`, независимо от Plan/Build; resume восстанавливает сохранённый выбор |
| `--yes` | Выбрать Accept edits; явный `--approval` имеет приоритет |
| `--json` | Вывести итог запроса одним JSON-объектом |
| `--pause` / `--no-pause` | Ждать / не ждать Enter при обычном выходе; перезапуск для обновления пропускает паузу |

Одноразовый запуск использует обработчик без интерактивного подтверждения. В Manual и Accept edits действие, требующее разрешения, возвращает `approval_required`; в Dont ask оно отклоняется без ожидания подтверждения. Для изменения используйте интерактивный режим или заранее разрешите необходимые инструменты.

```bash
chisel --cwd ./my-project --allow edit_file "Исправь опечатку в README.md"
```

`--allow edit_file` не разрешает `write_file`, `run_shell` или другие инструменты. Для MCP используется полное имя, например `--allow github.comment_issue`; это не разрешение всему серверу. Явные MCP denies и Plan имеют приоритет. Отдельного CLI-флага для разрешения одной конкретной shell-команды нет: это настраивается в `.chiselrc`. Проверяйте [семантику правил](configuration.md) перед автоматизацией.

В Plan изменяющие инструменты и shell недоступны независимо от `--yes` и `--allow`. Результат — план в разговоре; для реализации продолжите ту же сессию в Build:

```bash
chisel --mode plan --cwd ./my-project "Изучи обработку ошибок и составь план исправления"
chisel --mode build --cwd ./my-project --resume <session-id> "Выполни предложенный план"
```

## JSON и коды завершения

Для задачи или `--resume` нужен допустимый проект. Явный неверный `--cwd` не заменяется другой папкой; служебный invocation cwd и `--launcher` без явного проекта не запускают модель. Ошибка допуска в `--json` возвращает `status: "failed"` и объект `error` с `code` (`WORKSPACE_REQUIRED`, `WORKSPACE_PRIVATE`, `WORKSPACE_UNAVAILABLE` или `WORKSPACE_CHANGED`) и `message`; процесс завершается с кодом 1. Глобальные `setup`, `doctor`, `providers list`, `update` и настройки MCP не требуют проектного root. Для stdio MCP без проекта укажите абсолютный `transport.cwd`.

`--approval acceptEdits` разрешает правки проекта, а shell и Git-запись проверяются отдельно. Старый `auto` — алиас Accept edits, `ask` и `manual` — алиасы `default`. Bypass доступен после включения в пользовательских Settings. Приоритет: `--approval` → `--yes` → сохранённый выбор → `.chiselrc.autoApprove` → Manual. Явные `--allow` и `allowedCommands` сохраняются; `deniedCommands` и ограничения Plan действуют во всех режимах. Подробнее: [разрешения](permissions.md).

```bash
chisel --cwd ./my-project --json "Объясни структуру проекта" > result.json
```

| Поле результата | Содержание |
| --- | --- |
| `status` | `completed`, `approval_required`, `failed`, `cancelled` |
| `text` | Итоговый текст |
| `sessionId` | ID сохранённой сессии |
| `mode` | `build` или `plan` для выполненного запроса |
| `approvalMode` | `default`, `acceptEdits`, `dontAsk` или `bypassPermissions` для выполненного запроса |
| `totalTokens` | Счётчики `inputTokens`, `outputTokens` и необязательные счётчики кэша |
| `totalCost` | Optional известная estimated стоимость; отсутствует при unknown pricing |
| `costEstimate` | source=provider/estimated/unknown, optional usd; не заменяет billing |
| `error` | Сообщение ошибки, если есть |
| `pendingApproval` | Инструмент и предпросмотр, если нужно разрешение |

Необязательные поля могут отсутствовать. JSON здесь — итоговый объект, не поток JSONL. Ошибки до запуска агентного цикла (например, конфигурация или отсутствие ключа) могут выводиться обычным текстом в stderr: проверяйте код завершения до разбора stdout.

| Код | Для результата агентного запроса |
| --- | --- |
| `0` | Завершено |
| `1` | Ошибка |
| `2` | Нужно подтверждение |
| `130` | Отменено |

Код выхода отдельной команды `run_shell` доступен модели в её результате. В текстовом режиме сводка ненулевого выхода и доступный вывод команды печатаются в stderr обычным текстом. Например, после команды с кодом 1 агент может объяснить результат, завершив запрос со статусом `completed` и кодом CLI 0. [Причины завершения команды](background-tasks.md#причина-завершения-обычной-команды).

У служебных команд свои результаты: `doctor` возвращает `2`, если ключ не настроен; `update --json` — `1` при ошибке проверки обновления, иначе `0`. Его JSON содержит `current` и необязательные `latest`, `latestUrl`, `updateAvailable`, `error`.

## Ключи в автоматизации

Передавайте ключ через секреты среды CI в [переменную своего провайдера](providers.md). Не включайте его в репозиторий, вывод команд или JSON-артефакты. Учитывайте, что сессии сохраняются локально и могут содержать исходный код.

Низкоуровневые команды `chisel auth set <name> <secret>` и `chisel auth get <name>` сохраняют ключ и проверяют его наличие. `get` не печатает значение; `set` передаёт секрет в аргументах и может оставить его в истории shell. Для обычной настройки используйте `chisel setup`.

## Пользовательский provider catalog

`chisel providers path` создаёт Home layout и печатает абсолютный путь. `chisel providers list` показывает IDs, sources, drivers и diagnostics. `chisel providers validate` проверяет manifests offline; exit 0 — нет errors, 1 — есть errors. Warnings, например remote HTTP, не делают validate failed. Catalog строится при запуске; после изменения manifests перезапустите приложение.

## Provider profiles

```bash
chisel setup --provider openai --profile openai-work
chisel --profile openai-work "Объясни проект"
chisel --provider openai --model gpt-5 "Объясни проект"
chisel --profile openai-work --resume <session-id> "Продолжи"
```

`--profile` выбирает точный профиль. Старый `--provider` выбирает единственный настроенный профиль сервиса; при отсутствии профиля сообщает, что подключение не настроено, при нескольких требует `--profile`. Вместе флаги должны указывать на один сервис. Приоритет модели: `--model` → `profile.defaultModel` → `definition.defaults.model`; если модель не задана, требуется её выбрать. Продолжение сессии без переопределений сохраняет её профиль и модель; явные `--profile`/`--provider` могут их заменить. `setup --profile` создаёт или редактирует точный профиль. В `/settings` → «Подключения» создание выполняется через «Добавить подключение», параметры сохраняются автоматически, а «Использовать подключение» отдельно выбирает профиль для беседы. [Управление подключениями](providers.md#управление-подключениями). `doctor` проверяет локальные метаданные и ссылки на ключи, не вызывает API.

## Web: статус, настройка и проверка

```sh
chisel web status
chisel web configure --search-provider auto
chisel web configure --search-provider parallel
chisel web configure --search-provider exa
chisel web configure --key-env BRAVE_SEARCH_API_KEY
chisel web configure --key-ref web/brave-search
chisel web configure --allow-domain react.dev docs.rs --deny-domain '*.internal.example.com'
chisel web configure --search allow --fetch allow
chisel web test --url https://react.dev/reference/react/useActionState
chisel --allow web_fetch web test --url https://react.dev/reference/react/useActionState
chisel --allow web_search,web_fetch web test --search 'React Server Actions official documentation'
chisel --json web status
chisel web configure --search ask --fetch ask
chisel web configure --disable
```

`web status` не делает сетевого запроса. `web test` использует обычные tools и PermissionPolicy: с дефолтным Allow публичный Web доступен без `--allow`; при явно выбранном Ask без grant возвращается `approval_required`, exit 2. Dont Ask разрешает Allow и отклоняет Ask без диалога. Успех — 0, controlled error — 1, Ctrl+C — 130. `--allow` разрешает только явно названные tools, не отключает SSRF, user/project deny и отключение Web. JSON включает структурированные result/source metadata; не содержит raw HTML или credential values.

`web configure` пишет только user config. `--search-provider auto|exa|parallel|brave` выбирает режим поиска. По умолчанию Auto использует Exa → Parallel без ключа; при наличии ключа Brave он идёт первым. Следующий разрешённый сервис вызывается только при недоступности/квоте текущего. Явные Exa/Parallel не требуют ключа и не переключаются на другой backend. Для optional Brave API-ключ не передаётся аргументом CLI: используйте environment/secret reference или скрытое поле `/settings` → Web. `--key-env`/`--key-ref` выбирают Brave, если другой сервис не указан явно. `web status --json` показывает предпочтение режима, первичный backend, кандидатов Auto, необходимость ключа и безопасные признаки proxy/CA/mTLS. Headless `chisel --json "Найди документацию и объясни ошибку"` использует те же дефолтные Allow и приоритетные deny, без отдельного разрешения интернету. Для подтверждений включите Ask через Settings или `web configure`; уже сохранённый Ask продолжает действовать. [Руководство Web](web.md) · [Корпоративная сеть](network.md).

## Побочные вопросы и рабочие копии

Slash-команды встроенных возможностей также доступны обычному CLI:

```bash
chisel --cwd ./my-project --resume <session-id> "/btw Объясни принятое решение"
chisel --cwd ./my-project "/worktree list"
chisel --cwd ./my-project "/worktree diff <ID>"
```

`/btw` получает отдельный текстовый ответ без инструментов и плавающего окна; выбранная модель и сохранённая история фиксируются при отправке. [Поведение и ограничения](side-questions.md#разовый-запрос-в-cli).

Управление рабочими копиями не требует модели. `/worktree open <ID>` выводит проверенный путь для `chisel --cwd <путь> "задача"`. Создание, применение и удаление используют обычные разрешения: в запуске без интерактивного подтверждения может вернуться `approval_required`. Явное `--allow` для конкретного инструмента работает по общим правилам; Plan остаётся только для просмотра. [Полный сценарий](worktrees.md).

## Фоновые задачи

`/tasks list`, `status <ID>`, `output <ID> [cursor] [limit]`, `wait <ID>… [--timeout ms]`, `stop <ID>` управляют сохранёнными локальными командами без запроса модели. `/tasks start <command>` проходит обычные shell permissions; `retry <ID>` создаёт новый запуск с проверкой разрешений. `recover <ID>` использует сохранённое подтверждение завершения либо доказанную смену запуска ОС на том же компьютере. Отсутствие PID и возраст записи такого права не дают. `stop-all --confirm` явно останавливает захваченный список текущего владельца. Headless batch drain ограничен deadline, service останавливается при выходе; failed/unresolved outcomes дают ненулевой код main, включая чтение разговора с такими результатами. JSON содержит accepted IDs, outcomes и cleanup; см. [Фоновые задачи](background-tasks.md).
