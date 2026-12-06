<h1 align="center">
  <img src="docs/assets/readme-banner.png" alt="ChiselCode" width="100%" />
</h1>

<p align="center">
  <a href="https://github.com/TheAsrada/ChiselCode/actions/workflows/quick.yml"><img src="https://github.com/TheAsrada/ChiselCode/actions/workflows/quick.yml/badge.svg" alt="Quick CI" /></a>
  <a href="https://github.com/TheAsrada/ChiselCode/releases/latest"><img src="https://img.shields.io/github/v/release/TheAsrada/ChiselCode?color=0891b2" alt="Latest release" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-22c55e" alt="MIT license" /></a>
</p>

<a name="russian"></a>

<details name="readme-language" lang="ru">
<summary><strong>Русский</strong></summary>

<p align="center"><strong>ChiselCode — агент для работы с кодом в терминале.</strong></p>
<p align="center">Опишите, что хотите получить. ChiselCode может собрать прототип в пустой папке, разобраться в незнакомом репозитории и довести фичу до запуска тестов.</p>

<p align="center">
  <a href="https://github.com/TheAsrada/ChiselCode/releases/latest"><strong>Скачать ChiselCode</strong></a> ·
  <a href="#быстрый-старт">Быстрый старт</a> ·
  <a href="docs/ru/README.md">Документация</a>
</p>

## Быстрый старт

Для запуска npm-пакета нужен Bun ≥ 1.3.0 в PATH. Если его нет, выполните `npm install -g bun`.

```sh
npm install -g https://github.com/TheAsrada/ChiselCode/releases/download/v0.6.59/chiselcode-0.6.59.tgz
```

[Готовые установщики](https://github.com/TheAsrada/ChiselCode/releases/latest) для Windows, macOS и Linux работают без Bun. [Установка через Bun, Linux-пакеты и переносимый архив](docs/ru/installation.md).

Запустите `chisel` в папке проекта. Для нового приложения подойдёт пустая папка, Git для старта не нужен. В «Подключениях» выберите сервис и модель. [Провайдеры](docs/ru/providers.md) · [Локальный API](docs/ru/custom-providers.md#локальный-сервер-без-ключа).

В режиме Manual перед подтверждением виден diff или текст команды. **Y** разрешает действие, **N** или **Esc** отклоняет. Shell работает с правами вашего пользователя. [Разрешения и доступ](docs/ru/permissions.md) · [Безопасность](docs/ru/security.md).

## Что поручить ChiselCode

- **Собрать прототип.** «Сделай трекер привычек. Хочу отмечать дни в календаре и видеть, сколько дней подряд держусь. Храни данные в браузере и запусти приложение локально».
- **Починить баг.** «Если закрыть форму и открыть снова, в ней остаётся старый ввод. Найди причину, исправь и добавь тест на повторное открытие».
- **Убрать ручную работу.** «Я каждую неделю свожу CSV с расходами. Напиши скрипт, который группирует суммы по категориям, и проверь его на тестовом файле».

## Встроенные расширения

В ChiselCode уже есть расширения для работы с кодом, проверки интерфейса и подключения моделей.

- **ChatGPT.** Подключите свою подписку с доступом к Codex по коду входа. Модели и лимиты берутся из аккаунта, ключ OpenAI API не нужен. [Подписка ChatGPT](docs/ru/providers.md#подписка-chatgpt).
- **Субагенты.** Делегируйте анализ кода или правки, пока основной агент продолжает задачу. Субагент вносит правки в отдельной Git-копии, а по **F7** можно посмотреть ход работы и diff. [Субагенты и команда `/agent`](docs/ru/subagents.md).
- **Браузер.** Откройте локальное приложение в Chromium, проверьте интерфейс, консоль и сетевые запросы. Доступно на Linux x64. [Браузер для проверки интерфейса](docs/ru/browser.md).
- **LSP.** Агент может перейти к определению, найти ссылки на символ и прочитать диагностику языкового сервера. [Анализ кода](docs/ru/lsp.md).
- **Фоновые задачи и Git-копии.** Оставьте dev-сервер работать в фоне или проверьте идею в отдельной папке и перенесите выбранные файлы. [Фоновые задачи](docs/ru/background-tasks.md) · [Рабочие копии](docs/ru/worktrees.md).

Создайте расширение под свою задачу или опишите, что вам нужно, и попросите ChiselCode его написать. [SDK расширений](docs/ru/extensions/README.md) · [Создание расширения с агентом](docs/ru/ui-mods.md#создать-под-свою-задачу).

## Команды в чате

| Команда | Что делает |
| --- | --- |
| [`/model`](docs/ru/model-picker.md) | Выбирает модель и профиль для следующего сообщения. Уже отправленные запросы используют прежний выбор. |
| [`/btw`](docs/ru/side-questions.md) | Отвечает в отдельном окне, пока основная задача выполняется или ждёт подтверждения. |
| [`/tasks`](docs/ru/background-tasks.md) | Показывает фоновые команды в текущем разговоре. Например, можно открыть лог тестов или остановить сервер разработки. |
| [`/worktree`](docs/ru/worktrees.md) | Открывает менеджер Git-копий. Можно посмотреть diff и перенести только выбранные файлы в исходный проект. |
| [`/resume`](docs/ru/sessions.md) | Ищет разговоры по всем проектам и открывает выбранную беседу в её исходной папке. |
| [`/import`](docs/ru/migration.md) | Импортирует выбранные данные из Claude Code, Codex CLI и OpenCode, включая историю, навыки и настройки MCP. |

Переписка, результаты инструментов и применённые diff хранятся локально, в каталоге данных ChiselCode. После перезапуска их можно открыть через `/resume`. [Хранение сессий](docs/ru/sessions.md#резервная-копия-и-приватность).

[История изменений](docs/ru/CHANGELOG.md) · [Сообщить об ошибке](https://github.com/TheAsrada/ChiselCode/issues) · [Участие в проекте](docs/ru/CONTRIBUTING.md) · [Сообщить об уязвимости](docs/ru/SECURITY.md) · [Лицензия MIT](LICENSE)

</details>

<details name="readme-language" lang="en" open>
<summary><strong>English</strong></summary>

<p align="center"><strong>ChiselCode is a coding agent for your terminal.</strong></p>
<p align="center">Describe what you want to build or change. ChiselCode can build a prototype in an empty folder, explore an unfamiliar repository, and run tests for your changes.</p>

<p align="center">
  <a href="https://github.com/TheAsrada/ChiselCode/releases/latest"><strong>Download ChiselCode</strong></a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="docs/README.md">Documentation</a>
</p>

## Quick start

The npm package requires Bun 1.3.0 or later on your PATH. To install Bun, run `npm install -g bun`.

```sh
npm install -g https://github.com/TheAsrada/ChiselCode/releases/download/v0.6.59/chiselcode-0.6.59.tgz
```

[Prebuilt installers](https://github.com/TheAsrada/ChiselCode/releases/latest) for Windows, macOS, and Linux run without Bun. The [installation guide](docs/installation.md) covers Bun, Linux packages, and the portable archive.

Run `chisel` in your project folder. An empty folder works for a new app, and Git is optional at startup. Choose a service and model under Connections («Подключения»). See [providers](docs/providers.md) and [connecting a local API](docs/custom-providers.md#local-server-without-a-key).

In Manual mode, ChiselCode shows the diff or command before you confirm. Press **Y** to allow the action, or **N** or **Esc** to decline it. Shell commands run with your user permissions. See [permissions](docs/permissions.md) and [security](docs/security.md).

## What you can ask ChiselCode to do

- **Build a prototype.** “Build a habit tracker. Let me mark days on a calendar and see my current streak. Store the data in the browser and run the app locally.”
- **Fix a bug.** “When I close and reopen the form, it still shows the previous input. Find the cause, fix it, and add a test that reopens the form.”
- **Automate a routine task.** “I consolidate CSV expense files every week. Write a script that totals expenses by category and check it against a sample file.”

## Built-in extensions

- **ChatGPT.** Sign in with a device code to use a ChatGPT subscription with Codex access. Your account determines the available models and usage limits. See [ChatGPT subscriptions](docs/providers.md#chatgpt-subscription).
- **Subagents.** Delegate analysis or edits while the main agent continues. Subagents edit in separate Git worktrees. Press **F7** to see progress and diffs. See [subagents and `/agent`](docs/subagents.md).
- **Browser.** Open a local app in Chromium and inspect the interface, console, and network requests. Available on Linux x64. See the [browser guide](docs/browser.md).
- **LSP.** The agent can jump to definitions, find symbol references, and read language-server diagnostics. See [code intelligence](docs/lsp.md).
- **Background tasks and worktrees.** Keep a dev server running in the background, or try a change in a separate folder and bring back selected files. See [background tasks](docs/background-tasks.md) and [worktrees](docs/worktrees.md).

Build your own extension with the [extension SDK](docs/extensions/README.md), or [ask ChiselCode to build one](docs/ui-mods.md#create-for-your-task).

## Chat commands

| Command | What it does |
| --- | --- |
| [`/model`](docs/model-picker.md) | Selects the model and profile for the next message. Requests already sent keep their original selection. |
| [`/btw`](docs/side-questions.md) | Answers a side question in a separate window while the main task runs or waits for confirmation. |
| [`/tasks`](docs/background-tasks.md) | Shows background commands in the current conversation. Open a test log or stop a dev server. |
| [`/worktree`](docs/worktrees.md) | Opens the worktree manager to inspect diffs and bring selected files into the original project. |
| [`/resume`](docs/sessions.md) | Searches conversations across projects and opens the selected one in its original folder. |
| [`/import`](docs/migration.md) | Imports selected data from Claude Code, Codex CLI, and OpenCode, including history, skills, and MCP settings. |

Conversations, tool results, and applied diffs are stored locally in the ChiselCode data directory. Use `/resume` to reopen a conversation after restarting. See [session storage and privacy](docs/sessions.md#backup-and-privacy).

[Changelog](CHANGELOG.md) · [Report a bug](https://github.com/TheAsrada/ChiselCode/issues) · [Contributing](CONTRIBUTING.md) · [Report a vulnerability](SECURITY.md) · [MIT license](LICENSE)

</details>
