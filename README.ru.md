<h1 align="center">
  <img src="docs/assets/readme-banner.png" alt="ChiselCode" width="100%" />
</h1>

<p align="center"><a href="README.md" lang="en">English</a> · <strong>Русский</strong></p>

<p align="center"><strong>ChiselCode — агент для работы с кодом в терминале.</strong></p>
<p align="center">Опишите, что хотите получить. ChiselCode может собрать прототип в пустой папке, разобраться в незнакомом репозитории и довести фичу до запуска тестов.</p>

<p align="center">
  <a href="https://github.com/TheAsrada/ChiselCode/actions/workflows/quick.yml"><img src="https://github.com/TheAsrada/ChiselCode/actions/workflows/quick.yml/badge.svg" alt="Быстрые проверки" /></a>
  <a href="https://github.com/TheAsrada/ChiselCode/releases/latest"><img src="https://img.shields.io/github/v/release/TheAsrada/ChiselCode?color=0891b2" alt="Последний релиз" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-22c55e" alt="Лицензия MIT" /></a>
</p>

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
