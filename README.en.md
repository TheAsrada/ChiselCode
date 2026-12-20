<h1 align="center">
  <img src="docs/assets/readme-banner.png" alt="ChiselCode" width="100%" />
</h1>

<p align="center"><strong>English</strong> · <a href="README.md" lang="ru">Русский</a></p>

<p align="center"><strong>ChiselCode is a coding agent for your terminal.</strong></p>
<p align="center">Describe what you want to build or change. ChiselCode can build a prototype in an empty folder, explore an unfamiliar repository, and run tests for your changes.</p>

<p align="center">
  <a href="https://github.com/TheAsrada/ChiselCode/actions/workflows/quick.yml"><img src="https://github.com/TheAsrada/ChiselCode/actions/workflows/quick.yml/badge.svg" alt="Quick CI" /></a>
  <a href="https://github.com/TheAsrada/ChiselCode/releases/latest"><img src="https://img.shields.io/github/v/release/TheAsrada/ChiselCode?color=0891b2" alt="Latest release" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-22c55e" alt="MIT license" /></a>
</p>

<p align="center">
  <a href="https://github.com/TheAsrada/ChiselCode/releases/latest"><strong>Download ChiselCode</strong></a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="docs/README.md">Documentation (Russian)</a>
</p>

<a name="быстрый-старт"></a>

## Quick start

The npm package requires Bun 1.3.0 or later on your PATH. To install Bun, run `npm install -g bun`.

```sh
npm install -g https://github.com/TheAsrada/ChiselCode/releases/download/v0.6.60/chiselcode-0.6.60.tgz
```

[Prebuilt installers](https://github.com/TheAsrada/ChiselCode/releases/latest) for Windows, macOS, and Linux run without Bun. The [installation guide](docs/installation.md) covers Bun, Linux packages, and the portable archive.

Run `chisel` in your project folder. An empty folder works for a new app, and Git is optional at startup. Choose a service and model under Connections («Подключения»). See [providers](docs/providers.md) and [connecting a local API](docs/custom-providers.md#локальный-сервер-без-ключа).

Starting with 0.6.60, the agent can [ask for clarification](docs/ask-user.md) and continue the same task after you select an option or type your own answer.

In Manual mode, ChiselCode shows the diff or command before you confirm. Press **Y** to allow the action, or **N** or **Esc** to decline it. Shell commands run with your user permissions. See [permissions](docs/permissions.md) and [security](docs/security.md).

<a name="что-поручить-chiselcode"></a>

## What you can ask ChiselCode to do

- **Build a prototype.** “Build a habit tracker. Let me mark days on a calendar and see my current streak. Store the data in the browser and run the app locally.”
- **Fix a bug.** “When I close and reopen the form, it still shows the previous input. Find the cause, fix it, and add a test that reopens the form.”
- **Automate a routine task.** “I consolidate CSV expense files every week. Write a script that totals expenses by category and check it against a sample file.”

<a name="встроенные-расширения"></a>

## Built-in extensions

- **ChatGPT.** Sign in with a device code to use a ChatGPT subscription with Codex access. Your account determines the available models and usage limits. See [ChatGPT subscriptions](docs/providers.md#подписка-chatgpt).
- **Subagents.** Delegate analysis or edits while the main agent continues. Subagents edit in separate Git worktrees. Press **F7** to see progress and diffs. See [subagents and `/agent`](docs/subagents.md).
- **Browser.** Open a local app in Chromium and inspect the interface, console, and network requests. Available on Linux x64. See the [browser guide](docs/browser.md).
- **LSP.** The agent can jump to definitions, find symbol references, and read language-server diagnostics. See [code intelligence](docs/lsp.md).
- **Background tasks and worktrees.** Keep a dev server running in the background, or try a change in a separate folder and bring back selected files. See [background tasks](docs/background-tasks.md) and [worktrees](docs/worktrees.md).

Build your own extension with the [extension SDK](docs/extensions/README.md), or [ask ChiselCode to build one](docs/ui-mods.md#создать-под-свою-задачу).

<a name="команды-в-чате"></a>

## Chat commands

| Command | What it does |
| --- | --- |
| [`/model`](docs/model-picker.md) | Selects the model and profile for the next message. Requests already sent keep their original selection. |
| [`/btw`](docs/side-questions.md) | Answers a side question in a separate window while the main task runs or waits for confirmation. |
| [`/tasks`](docs/background-tasks.md) | Shows background commands in the current conversation. Open a test log or stop a dev server. |
| [`/worktree`](docs/worktrees.md) | Opens the worktree manager to inspect diffs and bring selected files into the original project. |
| [`/resume`](docs/sessions.md) | Searches conversations across projects and opens the selected one in its original folder. |
| [`/import`](docs/migration.md) | Imports selected data from Claude Code, Codex CLI, and OpenCode, including history, skills, and MCP settings. |

Conversations, tool results, and applied diffs are stored locally in the ChiselCode data directory. Use `/resume` to reopen a conversation after restarting. See [session storage and privacy](docs/sessions.md#резервная-копия-и-приватность).

[Changelog](CHANGELOG.md) · [Report a bug](https://github.com/TheAsrada/ChiselCode/issues) · [Contributing](CONTRIBUTING.md) · [Report a vulnerability](SECURITY.md) · [MIT license](LICENSE)
