# Быстрые и полные проверки

[Материалы для участников](README.md) · [Разработка](../development.md)

Изменения выполняются прямо в main с сохранением посторонних изменений, без новых веток, development worktrees и PR. Выбирайте проверки по изменённому поведению; число запусков само по себе не определяет качество.

## Обычные изменения

Для документации запустите `bun run docs:check`. Отдельный [Docs CI](../../.github/workflows/docs.yml) выполняет проверку и её unit tests при изменении Markdown, изображений или самого скрипта. Установка npm-зависимостей, сеть, серверы и native renderer этому job не нужны. Проверяются локальные ссылки, якоря, изображения и путь к каждой Markdown-странице от корневого README. Внешние URL и фактический смысл инструкций требуют отдельной проверки.

```bash
bun run test:fast
bun run typecheck
bun run lint
bun run build
```

`bun run test` и `npm test` используют тот же быстрый профиль. Его явный список находится в [scripts/test-fast.ts](../../scripts/test-fast.ts): permissions/SSRF, конфигурация, каталог LSP, provider contracts, compaction/tool pairs, extension lifecycle и UI state без renderer. Здесь нет запуска серверов, дочерних приложений, настоящего Git или GUI. Допустимы короткие проверки с изолированными временными файлами. Не добавляйте в профиль сетевые скачивания и ожидания процессов.

[Quick CI](../../.github/workflows/quick.yml) выполняет этот профиль, typecheck, lint, JS/SDK build и проверку запуска CLI на Linux при изменении кода в main/PR. Изменения только Markdown и docs/assets его не запускают; проверяйте текст, ссылки и примеры отдельно. Новый push отменяет устаревший run. Даже при миллисекундных тестах подготовка runner, зависимости, lint и build занимают дополнительное время.

Каждый push кода в main дополнительно автоматически запускает полный Native validation. Quick CI даёт ранний результат; завершение работы с кодом и допуск к релизу требуют успешной полной матрицы на том же source. PR сохраняет быстрый профиль, а Markdown/docs assets проверяет Docs CI.

У нативной проверки Windows общий лимит 20 минут. Время включает проверку обновления и загрузку собранных бинарников. У Linux и macOS лимит 15 минут.

При изменении поведения дополнительно выполните подходящий узкий тест. Например, `bun test tests/unit/background-process.test.ts` проверяет настоящий process ownership, а `bun test tests/integration/subagents-runtime.test.ts` — дочерний runtime. Не подменяйте их успешным быстрым профилем и не повторяйте весь набор после каждой небольшой правки.

Для остановки через Ctrl+C используйте `bun test tests/unit/opentui-spike.test.tsx tests/unit/opentui-tab-approvals.test.tsx tests/unit/opentui-clipboard.test.tsx tests/integration/tui-interrupt.test.ts`. Проверяются обычный байт Ctrl+C и Kitty-последовательность русской раскладки, владелец подтверждения, независимость вкладок, отмена чтения clipboard и отсутствие отмены при вставке текста или Ctrl+Shift+C. Integration-fixture использует настоящий OpenTUI, локальный HTTP-провайдер с незавершённым SSE, runtime и хранилище: остановка сохраняет статус, очищает очередь и допускает следующий запрос. `CHISEL_INTERRUPT_CAPTURES=<каталог>` сохраняет текст и native spans для `python scripts/render-terminal-captures.py <каталог>`. Эти файлы входят в Linux source-набор и platform subset Windows/macOS; в быстрый профиль они не входят. Headless-ввод не заменяет проверку физического терминала или Linux PTY.

Для восстановления процессов используйте `bun test tests/unit/background-process.test.ts tests/unit/background-owner.test.ts tests/unit/background-recovery.test.ts tests/integration/background-runtime.test.ts`. Полный integration-файл запускает настоящий crash foreground/background, отсутствие и восстановление квитанции, сохранение вывода и запрет replay. Unit-файл проверяет native cleanup, миграцию v1 claims, чужую/повреждённую квитанцию и консервативное сравнение загрузок; перезагрузка компьютера этими тестами не выполняется. Он включён в platform subset Windows/macOS, но не в быстрый профиль.

На Linux тот же integration-файл запускает через обычный `run_shell` минимальный `npm test` с Node.js. Тест ждёт выхода потомка в отдельной сессии. После кода 0 и подтверждения очистки вторая сессия запускает следующую команду. Вариант с живым потомком после выхода команды проверяет `BACKGROUND_RECOVERY_REQUIRED` для следующего `run_shell` и обоих координаторов, а также отказ чужой сессии в управлении задачей. Тот же файл проверяет чтение после `timeout 3 sleep 0.4; printf done` и остановку группы по дедлайну ChiselCode. Вложенность ресурса `/` проверяется на искусственном плане доступа в `workspace-coordinator.test.ts`.

Для меню LSP сначала выполните `bun scripts/prepare-lsp-tests.ts`, затем `bun test tests/unit/lsp-config.test.ts tests/unit/lsp-service.test.ts tests/unit/lsp-transport.test.ts tests/integration/lsp-runtime.test.ts tests/integration/lsp-multilingual.test.ts tests/integration/lsp-tui.test.ts tests/integration/ui-tools-runtime.test.ts`. Это настоящие серверы и renderer, поэтому файлы не добавляются в fast. `CHISEL_TEST_LSP_CAPTURES=<каталог>` сохраняет текст и native spans для `python scripts/render-terminal-captures.py <каталог>`. Подробные assertions и границы — в [проверках возможностей](feature-checks.md#проверки-lsp-и-settings). Изменения только меню не требуют полного внешнего каталога; изменения подготовки backend проверяются отдельно через `LSP catalog`.

Для `/compact` используйте `bun test tests/integration/manual-compact.test.ts`: настоящий OpenTUI и локальный HTTP-провайдер проверяют восстановление checkpoint, обычное сообщение перед сжатием, повторную команду и продолжение. API возвращает DeepSeek V4.1 Flash/1017 без лимитов; fixture проверяет fallback каталога в runtime и панели. `CHISEL_COMPACT_CAPTURES=<каталог>` сохраняет текст и `captureSpans` JSON успешного сжатия для `scripts/render-terminal-captures.py`. Unit-проверки `context-limits.test.ts`, `context-sidebar.test.tsx` и `auto-compaction.test.ts` покрывают лимиты, неизвестное окно, отмену, protocol units и неизменность полной истории.

Для установки навыков используйте `bun test tests/unit/skill-source.test.ts tests/integration/skill-install-runtime.test.ts`. Второй файл поднимает локальный сервер и поэтому не входит в fast; он также добавлен в platform subset. `bun tests/fixtures/skill-install-cli.ts bun dist/cli.js` и вариант с compiled binary проверяют поставку через обычные HTTPS и настроенный proxy, без изменения production transport и пользовательской библиотеки. В CI эти smoke входят в существующие installed/compiled steps. Тот же fixture воспроизводит нулевой `revision` из модельного вызова, проверяет отказ до сети и исправление аргументов через SDK; после этого устанавливает стандартную упаковку при наличии plugin-копии. Отдельные source cases сохраняют проверки HTTP 422, `Retry-After`, ограниченного чтения JSON ошибки, конфликтов и отмены.

Для Windows updater доступен ручной workflow `Windows update regression`: полные `self-update`, `update-controller`, `opentui-update` и `bun tests/fixtures/windows-update.ts` с настоящим NSIS. Сценарий проверяет замену EXE после выхода OpenTUI, отдельную консоль, блокировку файла и восстановление причины ошибки. `bun tests/fixtures/windows-launcher.ts` создаёт настоящие `.lnk` в изолированной папке, сверяет TargetPath/Arguments/WorkingDirectory и исполняет их, а также общий finish-page handler. Оба fixture входят в Windows job Native validation; Linux/macOS эти Windows-сценарии не исполняют.

Native validation, Windows update regression и Release используют общий `scripts/prepare-nsis.ps1`. Если компилятор отсутствует, скрипт скачивает пакет NSIS закреплённой версии и сверяет SHA-256 установщика перед запуском.

Допуск проекта проверяют `project-admission.test.ts` и `runtime-environment.test.ts` в fast; защищённые черновики — `terminal-drafts.test.ts` вне fast. `bun test tests/integration/project-startup.test.ts` запускает настоящее приложение OpenTUI с локальным HTTP-провайдером: главная без scope, кнопка `/cwd` в нижней строке, отмена выбора с сохранением черновика, readonly архив, отказ служебного root, выбор папки без Git и отдельная отправка сохранённого текста. Эти файлы также входят в platform subset Windows/macOS. Installed manifest smoke проверяет структурированный отказ `--launcher --json` до inference. Compiled `project-startup.ts` с `CHISEL_STARTUP_PACKAGED=1` проверяет загрузку UI и путь от выбора проекта до запроса; архив и частные отказы повторно не исполняются. Для кадров задайте `CHISEL_STARTUP_CAPTURES`, `CHISEL_STARTUP_WIDTH` и `CHISEL_STARTUP_HEIGHT`; `CHISEL_STARTUP_RECENT=1` добавляет запись в реестр; окно выбора остаётся без недавних проектов. Source-сценарий также проверяет сохранение модели до первого разговора, перезапуск, приоритет `--model` и отсутствие выполненной `/cwd` в черновике. Затем запустите `python scripts/render-terminal-captures.py <каталог>` с установленным Pillow.

Папки проверяют `bun test tests/unit/project-navigation.test.ts tests/unit/opentui-projects.test.tsx`: настоящие каталоги, частичные пути, порции чтения и cleanup, native размеры 120×40–32×10, ввод, фокус и устаревшие ответы. Эти два файла и `model-preference.test.ts` входят в существующий platform subset Windows/macOS. Сохранение выбора с атомарным config patch входит в fast; renderer и filesystem-навигация остаются вне него. [Кадры и воспроизведение](../assets/folder-picker/README.md).

Для общего `/resume` используйте `bun test tests/unit/session-history.test.ts tests/unit/opentui-sessions.test.tsx tests/integration/session-resume.test.ts`. Production fixture проходит путь от главной без root к настоящему запросу в исходном проекте, переход между проектами, переименование/удаление и readonly fallback недоступной папки. `CHISEL_RESUME_CAPTURES=<каталог>` сохраняет native кадры 120×40, 80×24, 60×15 и 32×10 для того же экспортера PNG. Source-сценарий входит в Linux full run и платформенный subset Windows/macOS; installed/compiled загрузка UI остаётся в существующих smoke.

`subagents-context.ts` ожидает большой сценарий до 40 с внутри общего test deadline 45 с. Один вызов production `control.wait` ограничен 30 с и может вернуть ещё работающего помощника: fixture продолжает опрос до terminal state или остатка собственного deadline. Это не отмена помощника и не ограничение времени его работы. Сценарий сохраняет 104 настоящих чтения, 27 генераций, model compaction и проверки полного artifact. `subagents-runtime.ts` записывает terminal state, exit code, cleanup и хвост вывода фоновых команд для диагностики Windows.

`bun test tests/integration/chatgpt-runtime.test.ts` проверяет дочерний runtime подписки, результат и расход в хранилище, отсутствие входа, отмену при закрытии владельца и выбор модели в настоящем OpenTUI. HTTPS и SSE обслуживает локальный fixture с тестовым профилем. `bun tests/fixtures/chatgpt-subagent-cli.ts <бинарник>` запускает короткий compiled smoke, который проверяет драйвер подписки, `--model` и сохранённый результат `read_file`. Для проверки установленного npm-пакета передайте `bun <путь-к-установленному-dist/cli.js>` вместо бинарника.

В HTTP-фикстурах основного хода Chat Completions последнее wire-сообщение с ролью `user` — это наблюдение текущего запроса, а не ввод пользователя. Для проверки OpenTUI и Desktop используйте `observedChatHistory`: он проверяет формат наблюдений рабочей области и интерфейса и отделяет только последнюю запись. Проверяйте роль, содержимое и при необходимости `tool_call_id` сообщения перед ней. Не удаляйте сообщения по подстроке во всей истории: пользователь или инструмент может прислать текст с такими же тегами.

## Полный прогон

```bash
bun scripts/prepare-lsp-tests.ts
bun run test:full
```

`bun test` без фильтров также запускает весь набор. [Native validation](../../.github/workflows/ci.yml) запускается автоматически после каждого push кода в main; доступен и ручной запуск. Обязательны шесть jobs:

| Job | Покрытие |
| --- | --- |
| `Full source (ubuntu-latest)` | Все unit/integration tests один раз, проверка полноты JUnit, документация, typecheck/lint, deterministic evals, отдельные source UI-fixtures настроек расширений и external SDK; настоящие OpenTUI captures и JUnit в artifacts. |
| `Native smoke (<os>)` на Linux/macOS/Windows | Installed CLI: запуск, manifest tool, download и external SDK. Compiled CLI: download, TS/Python LSP, subagents, worktree, background tasks, external loader и package management. Native OpenTUI загрузка и рендеринг. Linux дополнительно проверяет пакеты и `install.sh`. |
| `LSP lifecycle (<os>)` на macOS/Windows | Полные затронутые LSP-файлы: config, service, transport, runtime, TS/Python/Lua, production-меню и UI tool permissions. Эти tests уже входят в Linux full run. Короткие installed/compiled smoke меню проверяют упаковку отдельно от полного сценария. |
| Дополнительно внутри macOS/Windows smoke | Реальные paths, atomic storage, locks, shell, background ownership, child storage/policy и native clipboard; эти source tests уже входят в Linux full run. |

Source job вызывает `bun test` напрямую, без изменяемого alias быстрого профиля. [Проверка отчёта](../../scripts/verify-full-tests.ts) сверяет JUnit с текущими test/spec files в `tests/unit` и `tests/integration`: отсутствие файла, ошибки, пустой/обрезанный отчёт или целиком пропущенный файл блокируют job. Единственное исключение для целиком пропущенного файла — native clipboard на headless Linux; настоящий `host-clipboard.test.tsx` выполняется на Windows/macOS. Условные cases внутри других файлов сохраняют свои платформенные skips. Этот контроль подтверждает состав прогона, а качество assertions требует ревью самих тестов.

Все jobs независимы. LSP config/transport перенесены из платформенного subset в отдельные `LSP lifecycle`: их assertions сохранены в тех же файлах и дополнены отменой подготовки, initialize/request, наследованием и общим меню. Installed/compiled LSP smoke проходит только три входа, `ui_tool`/approval/checkpoints и ленивое выключение/включение; ручные формы и весь source-сценарий в поставках не повторяются. Полный source-набор больше не повторяется на каждой ОС. Сложные business cases и OpenTUI просмотр помощников/worktrees остаются в полном source-наборе; поставки проверяют запуск и интеграцию без копирования всего сценария для каждого формата.

Для диагностики одной ОС `gh workflow run ci.yml --ref main -f platform=windows-latest` выполняет её полный native job без повторения Linux source и других ОС. Доступны также `ubuntu-latest` и `macos-latest`. Если требуется ручной полный run, используйте значение по умолчанию `all`: точечный run с пропущенным source не удовлетворяет проверке обязательных jobs.

### Выбор основной ОС и границы покрытия

Linux выбран базовой средой ради скорости и расхода ресурсов CI. Общий набор выполняется один раз, а проверки поставки и выбранные платформенные сценарии распределены между тремя ОС. Это организационный выбор; фактическую длительность каждого прогона измеряйте отдельно, учитывая runner, cache и очередь.

Полный результат Linux относится к Linux. Smoke на Windows/macOS проверяют перечисленные выше сценарии и могут пропустить ошибку за их пределами. Поэтому такая схема даёт более узкое покрытие платформ, чем полный набор на трёх ОС.

При изменении путей, shell, процессов/cleanup, файловых блокировок, native TUI или запуска LSP выполните затронутые тестовые файлы целиком на соответствующей ОС. При исправлении воспроизведённой Windows-ошибки проверка должна пройти на Windows; для macOS действует тот же порядок. Например, изменение остановки Windows-процессов проверяется на Windows командами `bun test tests/unit/background-process.test.ts tests/unit/shell-runtime.test.ts`. Для узкого исправления достаточно соответствующих файлов: весь набор на остальных ОС повторять не требуется. В отчёте отдельно укажите результат Linux, выполненные native smoke и дополнительные проверки конкретной ОС. Если нужная ОС недоступна, явно отметьте непроверенный сценарий.

Кэшируется только npm download cache по ОС и lockfile. Пользовательские данные, credentials, сессии и node_modules не кешируются. Production deadlines и защитные leases не сокращаются ради теста.

Для встроенных разделов MCP/навыков source-сценарий `settings-tools-runtime.test.ts` входит в полный набор Linux и в затронутые UI-файлы Windows/macOS. Compiled smoke отдельно проверяет загрузку нативного UI, встроенный и серверный навыки в общей библиотеке, настоящий MCP handshake и возврат черновика; полный сценарий форм, фокуса, ошибок и размеров в compiled не дублируется.

`skills.test.ts` покрывает YAML-флаги, обход большой библиотеки и байтовый бюджет промпта. `skill-catalog-runtime.test.ts` в полном Linux source run выбирает ручной навык из библиотеки OpenTUI, читает его файл через штатный executor и проверяет отказы для чужого навыка, выхода за каталог и следующего запроса. Сценарий также находит и загружает навык за пределами начального списка.

`mcp-transports.test.ts` проверяет каталог навыков с пагинацией, ленивое чтение ресурсов, сверку манифеста и потерю соединения. `mcp-cli.test.ts` отправляет команду `/github:review` через CLI и получает справочный файл через штатный `load_skill`. Сценарий Settings дополнительно проверяет просмотр и отправку команды из настоящего OpenTUI.


Интерактивные расширения проверяет `extension-widgets-runtime.test.ts` в полном source-наборе: внешний reviewed пакет, поля/выбор, Markdown/code/image/canvas, обычное подтверждение перед записью, перенос панели и ошибка callback. Compiled smoke с `CHISEL_WIDGET_SMOKE=1` проверяет загрузку новых компонентов и media в поставке; запись, ошибки и resize в нём не повторяются. На Windows/macOS отдельно выполняется полный файл `opentui-extension-interaction.test.tsx` с фокусом и переключением бесед. Installed/compiled external SDK smoke проверяет новые declarations и цепочки model/tool hooks, включая coding-помощника.

Для точечной диагностики ярлыков `gh workflow run windows-update.yml --ref main -f scenario=launcher` запускает тот же `windows-launcher.ts` без повторения updater. По умолчанию `scenario=all` сохраняет обе проверки; обязательный Native validation также выполняет обе. Harness сначала проверяет существование настоящего `.lnk`, передаёт Unicode-путь в дочерний PowerShell как UTF-8/base64 и сверяет восстановленный путь, затем читает COM-поля через Unicode `IPersistFile`/`IShellLinkW` и исполняет ярлык через ShellExecute. `SLGP_RAWPATH` получает сохранённый target без автоматической перепривязки к профилю проверяющего пользователя; контракт описан в [документации Microsoft](https://learn.microsoft.com/en-us/windows/win32/api/shobjidl_core/nf-shobjidl_core-ishelllinkw-getpath). Ограничения путей и assertions не обходятся.

Для фото в чате выполните `bun test tests/integration/tui-photos.test.ts`. Сценарий запускает OpenTUI и локальный совместимый API, сверяет байты вложений в запросе, перезапускает приложение и проверяет отказ текстовой модели. Кадры выпускаются из того же сценария с `CHISEL_PHOTO_CAPTURES=<каталог> bun tests/fixtures/tui-photos.ts`. Для светлой темы добавьте `CHISEL_PHOTO_THEME=paper`. Пиксельный вывод и системный буфер проверяются по [матрице терминалов](../opentui-terminal-matrix.md#фото-в-чате).

## Цикл инструментов

`bun test tests/integration/web-runtime.test.ts tests/integration/subagents-runtime.test.ts` проверяет Web и сохранение результатов в полном source-профиле Linux. Локальный HTTP fixture проверяет Unicode и Punycode в фильтрах, ошибочный URI артефакта, лимит PDF и получение JSON после тайм-аута. Readonly-помощник сохраняет отказ чтения артефакта и последующие успешные вызовы. Родитель забирает итог через `result`, а повторная загрузка сверяет связь с исходным поручением и ревизией.

Регрессия A/B/C в `tests/unit/runtime-v2.test.ts` использует настоящий scheduler и executor: C завершается до паузы на B, A/C попадают в checkpoint по исходным ID, повторная пауза не добавляет результатов, resume исполняет только B и отправляет провайдеру A/B/C. `bun test tests/unit/runtime-v2.test.ts tests/unit/shell-runtime.test.ts tests/unit/workspace-coordinator.test.ts` также проверяет отмену, approvals и общую Git-блокировку. В shell-тесте два независимых проекта запускают реальные `run_shell` с взаимным барьером старта, собственными Unicode cwd, stdout/stderr и exit codes 7/3; следующие shell-вызовы каждого пакета проверяют последовательность. Эти процессы остаются вне fast; shell-файл входит в существующий native subset Windows/macOS и полный Linux source-набор.

`bun test tests/unit/git-capability.test.ts tests/integration/extension-tools-cli.test.ts` проверяет скрытие Git/worktree-схем в настоящем non-Git CLI и доступность при marker в родительской папке. Unit-файл входит в fast без запуска Git. `tests/fixtures/background-runtime.ts` дополнительно проверяет отказ прямого скрытого вызова и обновление того же каталога после настоящего `git init`; `manifest-cli` сохраняет проверку non-Git schemas в source/installed/compiled smoke.

`bun test tests/unit/tool-input.test.ts tests/unit/provider-tool-recovery.test.ts tests/unit/runtime-v2.test.ts tests/unit/agent-mode.test.ts tests/unit/shell-runtime.test.ts tests/integration/worktrees-runtime.test.ts tests/integration/background-runtime.test.ts` проверяет приведение аргументов, ограничение повторных отказов, продолжение после исправленного вызова, пустой итог после инструмента, реальные shell/Git, approvals и cleanup. `tool-input` входит в fast без процессов; остальные файлы сохраняют реальные сценарии отдельно. `provider-tool-recovery` и `tool-input` добавлены к platform subset Windows/macOS; полный Linux source-набор уже включает их. [Воспроизведение и результаты](reports/tool-cycle-reliability.md).

`bun test tests/unit/shell-runtime.test.ts tests/unit/background-process.test.ts` проверяет точность диагностики `run_shell`. Общий harness запускает реальные процессы через fallback и штатный foreground: exit 0/7, POSIX SIGTERM с `exitCode=null`, тайм-аут с частичным выводом, отмену, сбой close захвата при exit 0, лимит вывода и длинный UTF-8 лог. Файл shell-runtime целиком входит в существующий Windows/macOS subset: Windows проверяет штатный CMD, цепочки `&`, Unicode и оба пути. Дополнительно проверяются текст сообщения модели после offload, совместимость сохранённой сессии и hooks. Эти процессы остаются вне fast.

Оба пути `run_shell` проверяют отсутствующий `cwd`, файл вместо каталога, удаление каталога при подтверждении и отказ реального spawn после последней проверки. Тесты сверяют причину ошибки, отсутствие запуска и успешный следующий вызов в той же сессии. Сценарий в `background-runtime.test.ts` также проверяет удаление каталога у команды в очереди и состояние `start_failed` после её выхода из очереди.

`bun test tests/integration/scratch-workspace.test.ts` выполняет реальные Python и JavaScript из Scratch Workspace через штатный ToolExecutor. Из родительской папки ChiselCode Home он проверяет отказы в разрешениях, создание и запуск `hello.py`, вывод `hello world` и запрет чтения этого файла через `read_file`. В отдельном проекте сценарий проверяет отсутствие проектных файлов, повторное использование, ссылки и пути, отмену, тайм-аут, сохранение блокировки при переводе в фон, параллельную сессию, аварийный выход владельца и очистку по сроку. Файл входит в полный Linux source-набор и в существующий platform subset Windows/macOS.

## LSP и расширенные проверки поставки

Для диагностики процессов Windows используйте `gh workflow run windows-update.yml --ref main -f scenario=processes`: выполняются полные файлы `background-process.test.ts` и `subagents-runtime.test.ts`, без повторения NSIS. В проверке наследованного вывода лимит команды остаётся 10 с, cleanup — до 10 с; внешняя граница теста 25 с позволяет дождаться реального исхода и teardown. Test дополнительно отклоняет `outcome.reason`, поэтому `timed_out` не превращается в успех; при задержке сохраняются фактическая фаза cleanup, детали и вывод. Прежние 15 с могли оборвать саму проверку до завершения предусмотренного cleanup.

Полный [LSP catalog](../../.github/workflows/lsp-catalog.yml) запускается вручную при изменении backends, каталога или provisioning. В input `languages` можно указать только затронутые fixture names, например `python lua`. По умолчанию проверяются все перечисленные backends на трёх ОС; опция `sourcekit` дополнительно проверяет SourceKit на macOS. Ruby SDK устанавливается только при выборе `ruby`. Обычная правка и каждый несвязанный релиз не требуют скачивания и запуска всего каталога. Native smoke сохраняет настоящие TS/Python diagnostics, tool execution и persistence.

При изменении OpenTUI bundling/SDK отдельно запустите `bun tests/fixtures/command-packaging.ts` на затронутых ОС. Он сохраняет installed/compiled UI assertions для commands, LSP, side queries, worktrees, subagents, background tasks, UI contributions и themes. При изменении публичного engine protocol используйте `bun tests/fixtures/desktop-server.ts` с compiled engine. Эти расширенные harness не входят в каждый обычный CI или несвязанный релиз. Это проверки публичной границы ядра, без работы над приложением Desktop.

Команда `bun test tests/unit/extension-authoring.test.ts` проверяет разрешения, установку выключенного расширения без доверия и подготовку обновления без замены установленного пакета. На Windows второй тест отводит 20 секунд на весь сценарий с блокировками реестра и атомарной записью файлов. На остальных ОС действует стандартный лимит Bun.

`bun test tests/integration/extension-creator-runtime.test.ts` проверяет создание UI-пакетов через настоящий `create_extension`, запуск только после доверия в Settings и отключение в том же OpenTUI. Сценарий `winter` проверяет два предпросмотра, правку, контроль digest, доверие и изменение размера окна. [Проверка кадров и установки](../extensions/testing.md). Сценарий `composer` дополнительно проверяет скруглённую рамку и подсказку, узкий терминал, редактирование Unicode у курсора, отправку текста и сохранение черновика после отключения. Для кадров задайте `CHISEL_CAPTURE_DIR` при запуске `bun tests/fixtures/tui-extension-creator.ts composer`. Native validation запускает тот же сценарий в compiled harness на трёх ОС.

Сценарий `diagnostics` загружает пример из поставляемого `extension-creator` через `load_skill`. Он проверяет ошибки регистрации, отказ для поля параметров `select`, обновление того же ID с точным доверием, применение `enum`, автоматический откат и штатный ввод. Он также устанавливает стандартный пакет без `kind`, включает его, отменяет и применяет проверенное обновление, проверяет откат и очистку, затем выбирает общую палитру и запускает команду пакета в той же беседе. Для кадров выполните `CHISEL_CAPTURE_DIR=/tmp/chisel-activation bun tests/fixtures/tui-extension-creator.ts diagnostics`, затем `python scripts/render-terminal-captures.py /tmp/chisel-activation`. Native validation запускает сценарий из исходников на Linux и в собранном OpenTUI на Windows.

## Что убрано и что сохранено

- Нет повторных Windows runtime-fixtures перед теми же source tests и нет полного source-набора в Release.
- В installed/compiled smoke больше не повторяются все девять CLI-fixtures и все UI-сценарии в обоих форматах. Для каждого формата остаются запуск и настоящая runtime-интеграция; общий runtime полностью проверяется в source.
- Crash-тесты пакетов действительно завершают отдельный процесс. После его выхода давность только его изолированного lock задаётся через `utimes`: две проверки atomic commit boundary больше не ждут по 30 секунд. Само stale recovery не подменяется; production lock не меняется.
- Проверки Plan/readonly, SSRF/redirects, 429/deadline, cancellation/cleanup, atomic writes/conflicts, CAS/trust, migrations, compaction и истории остаются в исходных test files. Полные файлы и расширенные fixtures доступны отдельно; быстрый профиль не объявляется полным покрытием.

Сценарий `extension-commands-tui.test.ts` проверяет отдельное окно результата, отсутствие карточки ручной команды в чате и её результата в `chatPresentations`, разрешения и открытие Browser во время другой команды. Он также проверяет отмену настоящего picker при задержанной активации, освобождение scope, отмену очереди и поздний callback своей вкладки. Совместное ожидание активации и сохранение чужого запроса при отмене покрывает `extensions-lifecycle.test.ts`. Гонку A → B и deadline с cleanup покрывает `project-admission.test.ts`.

Сценарий `lsp-tui.test.ts` проверяет код диагностики TypeScript и состояние сервера в окне результата, затем редактирование с подтверждением. Сценарий восстановления фоновой задачи из `background-runtime.test.ts` открывает её в списке задач, проверяет чистую ленту и продолжает разговор через псевдоним пути.

`tui-external-extensions.ts` дожидается результата уже подтверждённого действия при отключении внешнего пакета. Он проверяет вывод в подробностях расширения или в окне результата после закрытия подробностей, затем возврат к сохранённому черновику.

## Навигация меню

Для Ctrl+B запустите `bun test tests/unit/opentui-sidebar.test.tsx tests/unit/sidebar-layout.test.ts`. OpenTUI обрабатывает байты обычного терминала и последовательности Kitty, включая русскую раскладку, автоповтор и несколько нажатий за один кадр. Проверка охватывает главную, чат, поиск в меню, приоритет настроек и возврат к черновику с прежней позицией курсора. Для кадров задайте `CHISEL_SIDEBAR_CAPTURES` и обработайте каталог через `python scripts/render-terminal-captures.py <каталог>`.

`bun test tests/unit/menu-keybindings.test.tsx` проверяет настоящий renderer на 120×40, 80×24, 60×15 и 32×10: действия моделей/навыков/истории, снятые сочетания, native input, прокрутку, подтверждение удаления и повтор клавиши. Файл не входит в быстрый профиль. Существующие `opentui-models`, `opentui-skills`, `opentui-sessions`, `opentui-settings`, `opentui-mcp`, `opentui-sidebar`, `opentui-subagents`, `opentui-background` и `opentui-worktrees` сохраняют сценарии фокуса, мыши, resize и отмены. Production fixtures истории, Settings, помощников, фона и рабочих копий используют обычную навигацию и прежние runtime assertions. [Кадры и результаты](reports/menu-keybindings.md).

## Выпуск

Перед созданием тега дождитесь шести успешных jobs автоматического Native validation на точном release source. Если выбран коммит только с документацией или требуется повторная полная диагностика, запустите `gh workflow run ci.yml --ref main` с `platform=all`. Зелёный Quick CI другого или того же source не заменяет Native validation.

В [Release workflow](../../.github/workflows/release.yml) `scripts/verify-release-ci.ts` получает SHA checkout тега и проверяет GitHub Actions API с правом `actions: read`. Принимается последний автоматический `push` или ручной run `ci.yml` из main на этом SHA. Проверяются все шесть jobs и обязательные steps внутри них, включая подтверждение полного JUnit и `Linux packages and curl installation lifecycle`. Linux проверяет операции в контейнерах Arch, Fedora и Ubuntu, включая переход с опубликованного DEB, запуск из PATH, навыки, удаление и сохранение данных. Контейнер Ubuntu использует сеть runner для получения зависимостей APT. Ошибка обновления индекса завершает проверку. Для `install.sh` проверяются обновление и сохранение предыдущего бинарника после повреждённой загрузки. Отсутствие run/steps, другой source/branch/workflow, pending/failure/skipped, неоднозначные jobs/steps или ошибка API блокируют выпуск. Новый pending/failed run не позволяет использовать старый зелёный. Частичный rerun допускает сохранённые успешные jobs того же source через `filter=latest`.

Release закрепляет checkout всех сборок и публикации на проверенном SHA, собирает шесть установщиков, переносимый Linux x64 glibc архив, `install.sh`, рецепты Homebrew/AUR и прежний CLI/SDK архив. Стабильная версия тега должна совпадать с package, lockfile и `src/version.ts`. Перед публикацией черновика проверяются точные 12 имён, размеры и SHA-256 через GitHub API, включая файл `SHA256SUMS`. Непосредственно перед публикацией он снова сверяет source тега и CI: новый неуспешный run или изменение тега оставляют выпуск неопубликованным. Полный source-набор повторно не выполняется. macOS x64 на arm64 runner проверяется сборкой, запуск на Intel этим не подтверждён. После публикации скачайте файлы, выполните `sha256sum -c SHA256SUMS` и сверьте размер и digest из API для всех assets, включая сам `SHA256SUMS`. Проверьте запуск скачанного payload и запишите ссылки, SHA и границы проверки в отчёте. Публикация npm registry, Homebrew tap и AUR требует отдельной настройки канала. [Разбор полноты CI и проверки допуска](reports/release-ci-completeness.md).

## Ошибки и измерение

Сохраняйте логи и устанавливайте причину сбоя. Один повтор неуспешного job при временном отказе допустим с честной записью attempt и исходной причины; повторяющийся отказ требует исправления. Не скрывайте assertions через skip/retry и не повышайте таймауты ради зелёного статуса. UI должен ждать фактическую готовность ввода с конечным deadline и восстановлением фокуса.

Native LSP catalog probe повторяет только начальную подготовку при retryable HTTP 502/503/504: cleanup, одна секунда, одна новая попытка. Assertions, activation, protocol, unsafe targets, cancellation и 429 не получают этот retry. Постоянный отказ остаётся ошибкой. Обычные core policy/integrity и Retry-After не обходятся.

Измеряйте тесты, setup, jobs, очередь и суммарные runner minutes отдельно. Результат конкретного source и непроверенные платформы фиксируйте в [отчётах](README.md), без обещания миллисекунд для настоящего GUI/сервера.

## Первый интерактивный запуск

`bun test tests/integration/first-run.test.ts` запускает настоящий OpenTUI и локальный API. Проверка включает resize, заставку, reduced motion, возврат к выбору сервиса, возобновление подключения, показ и скрытие ключа клавиатурой и мышью, быстрый ввод с Enter, ручной ID модели и отправку первой задачи после активации. Сценарий выбора папки из ярлыка и возврат черновика проверяет `project-startup.test.ts`.

Для кадров выполните `CHISEL_FIRST_RUN_CAPTURES=/tmp/chisel-first-run bun tests/fixtures/tui-first-run.ts`, затем `python scripts/render-terminal-captures.py /tmp/chisel-first-run`. В кадрах используется тестовый ключ.

## Автосохранение Settings

`bun test tests/unit/settings-autosave.test.ts tests/unit/provider-settings.test.ts tests/unit/settings-autosave-runtime.test.tsx` проверяет очередь, ошибки/повтор, защищённые ключи, пустую установку и настоящий OpenTUI с файловым хранилищем. Нативный сценарий включает клавиатуру, мышь, resize, быстрый ввод во время записи, закрытие и повторное открытие. Эти файлы входят в Linux full source; Windows/macOS выполняют их в существующем platform subset без повторения в installed/compiled smoke. Профиль fast включает только очередь и сервис профилей. [Кадры и воспроизведение](../assets/settings-autosave/README.md).

## Браузер для frontend QA

Запустите `bun test tests/unit/browser-contract.test.ts tests/unit/browser-images.test.ts tests/integration/browser-egress.test.ts`. Проверки адаптеров используют контролируемый транспорт SDK. Для проверки распознавания нужен отдельный разрешённый профиль. Покажите модели снимок с новой случайной меткой, которой нет в тексте, и сверьте ответ. Зафиксируйте профиль без ключа, модель и результат. Получение запроса сервером не подтверждает распознавание.

Живые сценарии требуют [Linux x64 с sandbox](../installation.md#браузер-для-frontend-qa) и изолированных каталогов. Из корня проекта после установки зависимостей выполните в одной оболочке

```bash
fixture=$(mktemp -d)
export XDG_DATA_HOME="$fixture/data" XDG_CONFIG_HOME="$fixture/config"
export CHISEL_BROWSER_CAPTURES="$fixture/frames"
mkdir -p "$fixture/project"
bun src/cli.ts --cwd "$fixture/project" --mode build --allow ext:builtin.browser:install '/browser install'
bun tests/fixtures/browser-runtime.ts
bun tests/fixtures/browser-workflow.ts
bun tests/fixtures/browser-opentui.ts
python scripts/render-terminal-captures.py "$CHISEL_BROWSER_CAPTURES"
```

- `browser-runtime.ts` проверяет настоящий Chromium через ToolExecutor, вкладки и владельцев, отмену, сбой, адреса, WebSocket, недоверенный сертификат, отзыв доступа, форму и исправление CSS. Сверьте [десктоп](../assets/browser/desktop-page.png) и [телефон до и после](../browser.md#разобрать-результаты-проверки).
- `browser-workflow.ts` запускает службу через `run_shell`, получает предложение адреса, подтверждает доступ на границе панели, проверяет форму и передачу настоящего PNG в порт результата. Останавливает сервер, редактирует исходник, запускает сервер снова и проверяет исправление.
- `browser-opentui.ts` работает с настоящим renderer OpenTUI и тестовым вводом. Проверяет разрешения, настройки, ручной ввод по событиям страницы, паузу, фокус, изменение размеров, выбор протокола и сохранение кадров. Проверьте также вывод в физическом терминале с Kitty Graphics и Sixel. Кадры тестового renderer используют мозаику.

[146 × 42](../assets/browser/wide.png) · [120 × 40](../assets/browser/120x40.png) · [100 × 30](../assets/browser/100x30.png) · [80 × 24](../assets/browser/80x24.png) · [72 × 34](../assets/browser/narrow.png) · [60 × 20](../assets/browser/60x20.png) · [40 × 12](../assets/browser/40x12.png)

Для проверки публичного профиля в отключённом от сети пространстве имён Linux нужны `unshare` и `ip`. Выполните в той же оболочке

```bash
unshare --user --map-current-user --net --keep-caps sh -c 'ip link set lo up && ip addr add 93.184.216.34/32 dev lo && bun tests/fixtures/browser-public.ts'
```

Адрес существует только внутри временного пространства имён. Fixture измеряет запросы к разрешённому серверу и отдельному запрещённому loopback. Он не подтверждает подключение к интернету.

После сборки проверьте `/browser open <разрешённый URL>` на сервере со счётчиком из установленного npm-пакета и compiled CLI с тем же кэшем. Сверьте заголовок, обращения к серверу и завершение процессов. Не добавляйте скачивание или живые браузерные сценарии в fast.
