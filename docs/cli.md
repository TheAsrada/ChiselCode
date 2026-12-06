<a name="cli-и-автоматизация"></a>

# CLI and automation

[Documentation](en/README.md) · [Home](../README.md)

<a name="основные-команды"></a>

## Basic commands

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

`chisel update` shows the file and update method for the installed copy. `chisel update --json` outputs one object with the result of a GitHub check. [Installation and update](installation.md#update).

Without a task, the interactive mode opens, which requires a terminal. One request is executed with the task in the arguments:

```bash
chisel --cwd ./my-project "Объясни структуру проекта"
chisel --cwd ./my-project --resume <session-id> "Продолжи анализ"
```

The `--resume` flag looks for an ID in the current project or `--cwd`. To select between projects, open `/resume` interactively: [search and restore sessions](sessions.md).

<a name="запустить-mcp-навык"></a>

### Launch MCP-skill

```bash
chisel --mode plan "/github:review PR 42"
```

Here `github` is the ID of the configured server, and `review` is the name of the published skill. Quotes keep the command and arguments as a single task. [Connect and view skills](skills.md#skills-from-mcp).

<a name="флаги-запроса"></a>

## Request Flags

For local extension packs: `chisel extensions inspect/install/update/enable/disable/versions/rollback/remove/status/recover`. These commands do not run external JS or model. The default installation is disabled without trust; [exact flags, ZIP and restart](extensions.md) are described separately. Application Tarball/SDK is not a ZIP expansion pack.

For external tools, `chisel mcp list`, `add`, `remove`, `info`, `tools`, `enable`, `disable`, `doctor`, `logs` and `trust` are available. `chisel mcp` shows the list without running commands. Common `--cwd` and `--json` are supported. `mcp doctor` returns 0 on successful checks, 2 on server error, trust or authorization required; command error returns 1. Examples and configuration without TUI: [MCP → CLI](mcp.md#cli).

| Flag | Purpose |
| --- | --- |
| `--cwd <path>` | Project Root; by default the current terminal folder |
| `--launcher` | In current sources, open the main one without the project; explicit valid `--cwd` takes precedence |
| `--profile <profile-id>` | Specific account/profile |
| `--provider <provider>` | Compatibility select provider ID from `chisel providers list`; need only one profile |
| `--model <model>` | Model ID of the selected service |
| `--mode <build\|plan>` | Agent mode; a new session starts in Build, resume without a flag restores the saved mode |
| `--base-url <url>` | Address of compatible API |
| `--resume <session-id>` | Full ID or unique session prefix of the current project |
| `--allow <tools>` | Allow comma-separated tools without asking |
| `--approval <режим>` | `default`, `acceptEdits`, `dontAsk` or `bypassPermissions`, regardless of Plan/Build; resume restores a saved selection |
| `--yes` | Select Accept edits; explicit `--approval` takes precedence |
| `--json` | Output the result of the request with one JSON object |
| `--pause` / `--no-pause` | Wait/don't wait for Enter when exiting normally; restart for update skips pause |

A one-time run uses a handler without interactive confirmation. In Manual and Accept edits, the action that requires permission returns `approval_required`; in Dont ask it is rejected without waiting for confirmation. To change, use interactive mode or enable the necessary tools in advance.

```bash
chisel --cwd ./my-project --allow edit_file "Исправь опечатку в README.md"
```

`--allow edit_file` does not allow `write_file`, `run_shell` or other tools. For MCP the full name is used, for example `--allow github.comment_issue`; This is not a permission for the entire server. Explicit MCP denies and Plan take precedence. There is no separate CLI flag to allow one specific shell command: this is configured in `.chiselrc`. Check [semantics of](configuration.md) rules before automation.

In Plan, modification tools and shell are not available regardless of `--yes` and `--allow`. The result is a plan in conversation; To implement, continue the same session in Build:

```bash
chisel --mode plan --cwd ./my-project "Изучи обработку ошибок и составь план исправления"
chisel --mode build --cwd ./my-project --resume <session-id> "Выполни предложенный план"
```

<a name="json-и-коды-завершения"></a>

## JSON and completion codes

The task or `--resume` requires a valid project. The obviously invalid `--cwd` is not replaced by another folder; service invocation cwd and `--launcher` without an explicit project do not launch the model. Tolerance error in `--json` returns `status: "failed"` and object `error` with `code` (`WORKSPACE_REQUIRED`, `WORKSPACE_PRIVATE`, `WORKSPACE_UNAVAILABLE` or `WORKSPACE_CHANGED`) and `message`; the process exits with code 1. Global `setup`, `doctor`, `providers list`, `update` and MCP settings do not require project root. For stdio MCP without a project, specify absolute `transport.cwd`.

`--approval acceptEdits` allows changes to the project, and the shell and Git record are checked separately. Old `auto` - alias Accept edits, `ask` and `manual` - aliases `default`. Bypass is available after enabling in user Settings. Priority: `--approval` → `--yes` → saved selection → `.chiselrc.autoApprove` → Manual. Explicit `--allow` and `allowedCommands` are retained; `deniedCommands` and Plan restrictions apply in all modes. More details: [permission](permissions.md).

```bash
chisel --cwd ./my-project --json "Объясни структуру проекта" > result.json
```

| Result field | Contents |
| --- | --- |
| `status` | `completed`, `approval_required`, `failed`, `cancelled` |
| `text` | Final text |
| `sessionId` | Saved session ID |
| `mode` | `build` or `plan` for completed request |
| `approvalMode` | `default`, `acceptEdits`, `dontAsk` or `bypassPermissions` for completed request |
| `totalTokens` | Counters `inputTokens`, `outputTokens` and optional cache counters |
| `totalCost` | Optional known estimated cost; missing for unknown pricing |
| `costEstimate` | source=provider/estimated/unknown, optional usd; does not replace billing |
| `error` | Error message, if any |
| `pendingApproval` | Tool and preview if permission needed |

Optional fields may be missing. JSON here is the final object, not the stream JSONL. Errors before the agent loop starts (for example, configuration or missing key) can be output in plain text to stderr: check the exit code before parsing stdout.

| Code | For the result of an agent request |
| --- | --- |
| `0` | Completed |
| `1` | Error |
| `2` | Need confirmation |
| `130` | Canceled |

Service commands have their own results: `doctor` returns `2` if the key is not configured; `update --json` - `1` if update check failed, otherwise `0`. Its JSON contains `current` and optional `latest`, `latestUrl`, `updateAvailable`, `error`.

<a name="ключи-в-автоматизации"></a>

## Keys to automation

Pass the key through the CI environment secrets to your provider's [variable](providers.md). Do not include it in the repository, command output, or JSON artifacts. Please note that sessions are saved locally and may contain source code.

The low-level commands `chisel auth set <name> <secret>` and `chisel auth get <name>` store the key and check for its presence. `get` does not print value; `set` passes the secret as arguments and may leave it in the shell history. For normal setup, use `chisel setup`.

<a name="пользовательский-provider-catalog"></a>

## Custom provider catalog

`chisel providers path` creates Home layout and prints the absolute path. `chisel providers list` shows IDs, sources, drivers and diagnostics. `chisel providers validate` checks manifests offline; exit 0 - no errors, 1 - there are errors. Warnings, for example remote HTTP, do not validate failed. The Catalog is built at startup; after changing manifests, restart the application.

## Provider profiles

```bash
chisel setup --provider openai --profile openai-work
chisel --profile openai-work "Объясни проект"
chisel --provider openai --model gpt-5 "Объясни проект"
chisel --profile openai-work --resume <session-id> "Продолжи"
```

`--profile` selects the exact profile. The old `--provider` selects the only configured service profile; if there is no profile, it reports that the connection is not configured; if there are several, it requires `--profile`. Together the flags must point to the same service. Model priority: `--model` → `profile.defaultModel` → `definition.defaults.model`; if the model is not specified, you need to select it. Continuing a session without overriding preserves its profile and model; explicit `--profile`/`--provider` can replace them. `setup --profile` creates or edits a precise profile. In `/settings` → “Connections” creation is performed through “Add connection”, the parameters are saved automatically, and “Use connection” separately selects a profile for the conversation. [Connection management](providers.md#manage-connections). `doctor` checks local metadata and key references, does not call API.

<a name="web-статус-настройка-и-проверка"></a>

## Web: status, configuration and verification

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

`web status` does not make a network request. `web test` uses the usual tools and PermissionPolicy: with the default Allow, the public Web is accessible without `--allow`; if Ask is explicitly selected without grant, `approval_required` is returned, exit 2. Dont Ask allows Allow and rejects Ask without dialogue. Success - 0, controlled error - 1, Ctrl+C - 130. `--allow` allows only explicitly named tools, does not disable SSRF, user/project deny and disable Web. JSON includes structured result/source metadata; does not contain raw HTML or credential values.

`web configure` writes only user config. `--search-provider auto|exa|parallel|brave` selects search mode. By default, Auto uses Exa → Parallel without a key; if there is a Brave key, it comes first. The next allowed service is called only when the current one is unavailable/out of quota. Explicit Exa/Parallel do not require a key and do not switch to another backend. For optional Brave, the API key is not passed by the CLI argument: use environment/secret reference or the hidden field `/settings` → Web. `--key-env`/`--key-ref` choose Brave unless another service is explicitly specified. `web status --json` shows mode preference, primary backend, Auto candidates, key requirement and proxy/CA/mTLS security features. Headless `chisel --json "Найди документацию и объясни ошибку"` uses the same default Allow and priority Deny, without separate permission to the Internet. For confirmations, enable Ask via Settings or `web configure`; the already saved Ask continues to operate. [Manual Web](web.md) · [Corporate network](network.md).

<a name="побочные-вопросы-и-рабочие-копии"></a>

## Side questions and working copies

Built-in Slash commands are also available to the regular CLI:

```bash
chisel --cwd ./my-project --resume <session-id> "/btw Объясни принятое решение"
chisel --cwd ./my-project "/worktree list"
chisel --cwd ./my-project "/worktree diff <ID>"
```

`/btw` receives a separate text response without tools and a floating window; the selected model and saved history are recorded upon sending. [Behaviour and restrictions](side-questions.md#one-time-request-in-cli).

Working copy management does not require a model. `/worktree open <ID>` outputs the verified path for `chisel --cwd <путь> "задача"`. Creating, applying, and deleting use normal permissions: when launched without interactive confirmation, `approval_required` may return. Explicit `--allow` for a specific tool works according to general rules; Plan remains for viewing only. [Full script](worktrees.md).

<a name="фоновые-задачи"></a>

## Background tasks

`/tasks list`, `status <ID>`, `output <ID> [cursor] [limit]`, `wait <ID>… [--timeout ms]`, `stop <ID>` control saved local commands without asking for a model. `/tasks start <command>` passes normal shell permissions; `retry <ID>` creates a new launch with permissions checked. `recover <ID>` uses a saved completion confirmation or a proven OS startup change on the same computer. The absence of PID and the age of the record do not give such a right. `stop-all --confirm` explicitly stops the current owner's captured list. Headless batch drain is limited by deadline, service stops when exiting; failed/unresolved outcomes give a non-zero main code, including reading a conversation with such results. JSON contains accepted IDs, outcomes and cleanup; see [Background tasks](background-tasks.md).
