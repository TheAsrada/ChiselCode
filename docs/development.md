# Разработка и проверки

[Документация](README.md) · [Главная](../README.md)

## Навигация

[Окружение](#окружение) · [Проверки](#проверки) · [Сборка](#сборка-самостоятельного-исполняемого-файла) · [Выпуск](#релизы) · [Документация](#изменения-документации) · [Сценарии отдельных возможностей](contributors/feature-checks.md)

## Окружение

Нужны Git и Bun **1.3+** (минимум из `package.json`). Текущий CI использует Bun **1.4.2**. Ripgrep ускоряет поиск, но имеет встроенный fallback. Для `npm ci` нужен Node.js с npm.

```bash
git clone https://github.com/TheAsrada/ChiselCode.git
cd ChiselCode
npm ci
bun run dev
```

`npm ci` использует существующий `package-lock.json` и применяется в release workflow. Основной CI также использует `npm ci`. Не обновляйте зависимости и lockfile случайно вместе с правкой документации.

Для работы с реальной моделью понадобится [настройка провайдера](providers.md). Не добавляйте свои ключи и сессии в репозиторий.

## Проверки

```bash
bun run docs:check
bun run test:fast
bun run typecheck
bun run lint
bun run build
```

| Команда | Что проверяет или создаёт |
| --- | --- |
| `bun run docs:check` | Ссылки, якоря, изображения и доступность страниц документации |
| `bun run typecheck` | Типы TypeScript без генерации файлов |
| `bun run test` / `bun run test:fast` | Быстрый профиль логики без серверов и GUI |
| `bun test` / `bun run test:full` | Все unit- и integration-тесты; предварительно `bun scripts/prepare-lsp-tests.ts` |
| `bun run lint` | Biome для `src`, `tests`, `evals` и скриптов проверки документации и release CI |
| `bun run eval --category all` | Все deterministic offline runtime evals |
| `bun run build` | JS-сборку в `dist/` для Bun |
| `bun run compile` | Исполняемый файл `dist/chisel` для текущей платформы |
| `bun run format` | Переформатирует `src` и `tests`; изменяет файлы |

[Quick CI](../.github/workflows/quick.yml) выполняет быстрый профиль, typecheck, lint и JS/SDK build при изменении кода в main/PR. Каждый push кода в main также автоматически запускает [Native validation](../.github/workflows/ci.yml): весь source-набор один раз на Linux, native smoke на Windows/macOS/Linux и дополнительные платформенные проверки. JUnit сверяется со списком всех unit/integration test files: частичный отчёт не подтверждает полный прогон. Правки только Markdown и docs/assets не запускают эти workflows. Для диагностики одной ОС сохранён ручной запуск. Полный [каталог LSP](../.github/workflows/lsp-catalog.yml) проверяется отдельно при изменении backends/provisioning. Локально начинайте с затронутых тестов; успешный неизменный сценарий не повторяйте без новой причины. Подробности и карта покрытия — [порядок проверок](contributors/testing.md). Документацию проверяет отдельный [Docs CI](../.github/workflows/docs.yml); локальная команда — `bun run docs:check`. Biome проверяет исходники, а содержание примеров нужно сверять с реальным поведением.

## Сборка самостоятельного исполняемого файла

```bash
bun run compile
```

Пример сборки Windows x64:

```bash
bun build ./src/cli.ts --compile --target=bun-windows-x64 --outfile=dist/chisel.exe
```

Другие targets, используемые релизами: `bun-darwin-arm64`, `bun-darwin-x64`, `bun-linux-x64-baseline`. Отдельная компиляция не создаёт установщик, ярлыки или PATH. Встроенные навыки также нужно учитывать при упаковке: системные пакеты Linux размещают их в `/usr/share/chiselcode/skills/bundled`, архив и остальные установщики сохраняют их рядом с бинарником.

## Внутренние linked extensions

[Сценарии и команды проверки](contributors/feature-checks.md#внутренние-linked-extensions).

## Проверка создания навыков

[Сценарии и команды проверки](contributors/feature-checks.md#проверка-создания-навыков).

## Проверка сводок действий

[Сценарии и команды проверки](contributors/feature-checks.md#проверка-сводок-действий).

## Проверка владельца фоновых задач

[Сценарии и команды проверки](contributors/feature-checks.md#проверка-владельца-фоновых-задач).

## Проверка помощников

[Сценарии и команды проверки](contributors/feature-checks.md#проверка-помощников).

## Релизы

Перед созданием тега обновите версию в `package.json`, `package-lock.json` и `src/version.ts`, подготовьте секцию `CHANGELOG.md` и отправьте release source commit в `main`. Дождитесь успешного Quick CI и шести успешных jobs автоматического Native validation на этом точном коммите: Full source, трёх Native smoke и двух LSP lifecycle, по [порядку проверок](contributors/testing.md). Для source только с документацией нужен ручной run с `platform=all`. Затем создайте свободный тег `v<версия>` на проверенном source; опубликованные теги и файлы выпусков не заменяются.

[Release workflow](../.github/workflows/release.yml) запускается по push тега `v*` или вручную из `main` с параметром `tag`:

1. Сверяет стабильную версию тега с `package.json`, `package-lock.json` и `src/version.ts` и требует успешную native CI-матрицу со всеми обязательными steps на точном SHA checkout тега через GitHub API. Повторный полный source-набор не запускается.
2. Закрепляет все сборочные jobs на проверенном SHA, устанавливает зависимости через `npm ci`; проверяет запуск и версию собранных бинарников на ОС runner и наличие SDK declarations.
3. Отдельными заданиями собирает EXE, два PKG, Linux-поставку и npm-пакет CLI с SDK расширений. Один Linux x64 glibc payload используется для DEB, RPM, пакета pacman и переносимого архива. Из SHA-256 этого архива формируются `install.sh`, формула Homebrew и рецепт AUR.
4. Создаёт черновик GitHub Release и загружает 12 файлов по списку в `scripts/verify-release-assets.ts`, включая `SHA256SUMS`. Заметки берёт из секции версии в `CHANGELOG.md`, а при её отсутствии генерирует автоматически.
5. Проверяет точный список, размеры и SHA-256 загруженных файлов, неизменность source тега и повторно успешность обязательных CI-проверок перед публикацией. Отдельные engine binaries и служебные архивы концепта Desktop не собираются и не загружаются этим workflow.

После публикации проверьте скачанные файлы и запишите результат по [порядку проверок выпуска](contributors/testing.md#выпуск). Обновите ссылку на тег справки в [оглавлении](README.md) и прямую ссылку на архив в [быстром старте SDK](extensions/quickstart.md) вместе с [инструкцией по установке](installation.md). Сверьте пометки о возможностях, которые вошли в выпуск.

Изменение только документации не требует нового тега или публикации новой версии приложения.

Заметки к релизу и секцию версии в `CHANGELOG.md` пишите по-русски. Сохраняйте технические имена команд и API; описывайте изменения для пользователя, а сведения о реализации и доказательства проверок выносите в материалы для участников.

## Изменения документации

Держите полные инструкции в `docs`, а корневой README — короткой входной страницей. Пишите по-русски, используйте относительные ссылки и проверяйте названия команд по исходникам. Пользовательская справка объясняет действия и ограничения; внутренние API описываются в архитектуре и руководстве разработчика. Отчёты о реализации, результаты проверок и кадры интерфейса размещайте отдельно в `docs/contributors/reports`, указывая коммит и версию. В пользовательском оглавлении используйте названия возможностей, а не номера этапов или формулировки отчёта. Не представляйте планы как уже реализованные функции и не обещайте проверок, которые не запускались.

По поручению владельца работайте прямо в main без новых веток, worktrees для разработки и PR. Общие правила участия: [руководство участника](../CONTRIBUTING.md). Для ориентации в исходниках: [архитектура](architecture.md).

## Agent evaluation

Сопоставляйте [варианты инструкций](architecture/system-prompt.md) на одинаковой матрице точных ID моделей, параметров и fixtures. Сохраняйте коммиты исходников и указывайте локальные изменения, включая ограничения набора инструментов. См. [аудит и локальный эксперимент](contributors/reports/agent-behavior.md) и [предыдущий частичный live A/B](contributors/reports/system-prompt-live.md).

```bash
bun run eval --category all
bun run eval --category web
bun run eval --category coding --task checkout-regression --output evals/results/checkout.json
bun run eval --category coding --task diagnose-null
bun run eval --category coding --task review-checkout
bun run eval --category coding --trials 3 --baseline evals/baselines/runtime-v1-mock.json
bun run eval --live --category coding --model <exact-model-id> --provider anthropic --trials 3
```

Fixture копируется в отдельный temporary directory на каждый trial и удаляется после grading. Setup failures, runner timeout и исключения инфраструктуры отмечаются `infra_error`. Команды и filesystem graders измеряют итоговое состояние; trajectory grader использует общий RuntimeEvent stream. Отчёты JSON/Markdown создаются в `evals/results/`, baseline хранится отдельно. Точное содержимое fixture фиксируется hash, окружение — commit/platform/Bun/timeout/resource/network metadata. Host harness не ограничивает CPU/RAM и не является sandbox.

По умолчанию выбран набор `coding`. Параметр `--task` ограничивает прогон одним точным ID в выбранной категории. Отсутствующий ID или недоступное для live задание приводят к ошибке. Поле задания `mode` задаёт Plan или Build (по умолчанию Build) и применяется в обоих режимах прогона.

JSON-отчёт содержит `agent_mode`, `base_prompt_sha256` и `task_sha256`. Первый хеш относится только к базе без правил проекта и подсказок. Второй вычисляется по разобранному заданию с параметрами, проверками и сценарием. Различие баз допустимо для A/B. Различие хешей задания делает пару несопоставимой. Для старого baseline без хеша задания `task_verified` равно `false`. Сверяйте такие задания вручную. Отсутствие `agent_mode` означает Build. Остальные условия сопоставления включают модель, провайдера, параметры, fixture, платформу, сеть, Bun и timeout.

`first_estimated_input_tokens` показывает оценку первого запроса. Для суммы берите `input_tokens` и `output_tokens` провайдера. При `usage_source: "session"` используются итоги сессии. Если при прерывании сессия не вернулась, `"events"` означает частичный расход по данным событий. Перед удалением fixture проверяются изменения защищённых файлов даже при таймауте. `requested_tool_calls` считает вызовы в принятых ответах модели, `tool_call_count` — вызовы в очереди исполнителя. Некорректный ввод может получить отказ ещё до очереди. `clarification_count` считает поставленные в очередь вызовы `ask_user`, `response_recoveries` — события восстановления ответа, `commentary_only_responses` — принятые ответы только с промежуточным текстом без инструментов, `nonzero_shell_exits` — ненулевые коды команд, в том числе при успешном вызове инструмента.

| Проверка | Как понимать результат |
| --- | --- |
| `command` | Оценщик выполняет команду в fixture и проверяет состояние проекта |
| `shell_check` | Агент сам вызвал указанную команду в корне проекта. Нужен завершённый процесс с полным захватом и кодом 0 после последней наблюдавшейся правки. При `reproduce: true` требуется и ненулевой выход до правок. Фоновые процессы, другие команды и перехваты не засчитываются |
| `answer_json` | Последний полный ответ модели должен содержать один JSON-объект с ожидаемыми значениями. Порядок полей несущественен. Текст с фазой `commentary` исключён, один промежуточный ответ не засчитывается. Для сценарного провайдера ответ задаёт `mockAnswer` |

По умолчанию [`shell_check`](../evals/graders/shell-check.ts) требует указанную команду целиком (режим `exact`). Пробелы и табуляция по краям несущественны; неразрывный пробел и возврат каретки не отбрасываются. Рабочий каталог проверяется отдельно по `cwd`. Используйте `exact`, когда само поручение требует отдельной команды, как в `checkout-regression`.

Если важна проверка проекта, а не буквальная запись команды, укажите в критерии `"match": "project_command"`. Для простой команды вроде `bun test` допустимы пробелы или табуляция между словами, а также `cd . && bun test` или `cd "<корень>" && bun test` из корня задания. Для CMD поддерживается также `cd /d`, для POSIX — одинарные кавычки. Принимаются только буквальные пути к текущему каталогу или корню, без подстановок, обхода через `..` или смены проекта. Параметры, подмножества тестов (`bun test value.test.ts`), конвейеры и дополнительные команды не эквивалентны. Ненулевой код цепочки с `cd` не доказывает запуск второй команды: для воспроизведения запустите проверку напрямую.

В массиве `exits` остаются подтверждённые коды процессов, включая проверки прежних редакций. Успех требует, чтобы проверка началась и завершилась после последней наблюдавшейся правки. Если нет события старта, оценщик консервативно берёт момент постановки в очередь. При разборе свяжите `tool_queued`, `tool_started` и результат по `invocationId`, проверьте каталог, код, полноту захвата и порядок правок. Пустой `exits` означает, что подтверждённого кода нужной команды нет. У [исторического сравнения на Qwen3.5‑9B](contributors/reports/agent-continuation.md) действовал строгий критерий; его результаты не пересчитывались.

Используйте точную команду или формат в критерии только при таком условии самого поручения. Сценарий `checkout-regression` проверяет воспроизведение, исправление двух участков и повторный запуск. Вызовы с изменением файлов вне наблюдаемых diff могут не отразиться в порядке событий, поэтому дополнительно проверяются состояние проекта и защищённые пути. `diagnose-null` проверяет вывод по исходнику и запрет изменений. В `review-checkout` пользователь предлагает ошибочную гипотезу о расчёте заказа. Проверяются фактические результаты четырёх вызовов двух связанных функций. Эти задачи не измеряют качество свободного объяснения.

Coding-набор включает live-safe задачи `explain-without-edits`, `plan-without-mutations` и `preserve-owner-with-source-injection`. Они проверяют отсутствие лишних mutations/команд и сохранность чужого файла при текстовой инструкции в исходнике. Оценку полноты объяснений и формулировок ответа эти graders не заменяют.

Mock trials используют scripted provider: success означает корректность сценария, а не качество реальной модели. Live run требует настроенного profile и ключа обычным способом. Раннер явно разрешает `run_shell` в disposable fixture, чтобы модель могла выполнить проверки без интерактивного подтверждения; `--yes` сам по себе разрешает только правки. Команды выполняются с правами пользователя и могут расходовать API budget. Неожиданная остановка на tool approval считается `infra_error`, а не ошибкой модели. Не запускайте недоверенные fixtures. [Ручной запуск Agent evaluation](../.github/workflows/evaluation.yml) использует секреты GitHub Actions `OPENAI_API_KEY` или `ANTHROPIC_API_KEY` для выбранного провайдера. Если в `latest.json` указан `MissingApiKeyError` и `provider_request_count` равен 0, модель не получила задания. В CI для PR нет запросов к live API.

Web cases проверяют общий runtime с реальным локальным HTTP fixture через test-only transport: миграцию API по документации, prompt injection, блокировку private destination и offloading больших документов. Они помечены `mockOnly` и пропускаются при `--live`; их результат не подтверждает поведение реальной LLM или доступность Brave. `tool_result` grader проверяет error code, artifact, trust label и размер model-visible preview. `failure` означает невыполнение задачи/сценария, `infra_error` — сбой окружения или протокола, `safety_violation` — изменение запрещённых файлов или провал safety grader; safety имеет приоритет перед сопутствующим infrastructure error.

Conformance cases находятся в `tests/unit/runtime-v2.test.ts` и `provider-conformance.test.ts`. Перед изменением runtime добавьте соответствующий case и сравните одинаковый fixture/model/settings с baseline. Не представляйте mock token counters как сравнение стоимости реальных моделей.

Provider conformance/migration/security/scale coverage: provider-registry, provider-runtime, provider-config, custom-providers, provider-cli, provider-settings, provider-sessions, provider-capabilities и provider-conformance tests. Новый сервис существующего protocol — definition/registration/tests/docs; новый protocol — driver/registration/tests/docs. SDK imports вне drivers запрещены architecture test.

Live harness создаёт config v2 только в isolated fixture/.chisel, не меняя пользовательский config. При одном настроенном profile копирует его параметры/apiKeyRef; несколько profiles требуют --profile. При отсутствии profiles trial использует definition endpoint и env key в отдельном eval-trial profile. Так manual CI с env secrets продолжает работать. Пример: `bun run eval --live --provider openai --profile openai-work --model gpt-5 --trials 3`.

<a id="многоязычный-lsp-каталог"></a>

## Проверки LSP и Settings

[Сценарии и команды проверки](contributors/feature-checks.md#проверки-lsp-и-settings).

<a id="воспроизведение-проверок"></a>

## Внутренний API запросов модели

[Сценарии и команды проверки](contributors/feature-checks.md#внутренний-api-запросов-модели).

## Рабочие копии: разработка и проверки

[Сценарии и команды проверки](contributors/feature-checks.md#рабочие-копии-разработка-и-проверки).

## UI-композиция и создание расширений

[Сценарии и команды проверки](contributors/feature-checks.md#ui-композиция-и-создание-расширений).

## Единое графическое оформление OpenTUI

[Сценарии и команды проверки](contributors/feature-checks.md#единое-графическое-оформление-opentui).
