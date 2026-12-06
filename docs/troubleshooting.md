<a name="решение-проблем"></a>

# Problem Solving

[Documentation](en/README.md) · [Home](../README.md)

First execute `chisel --version` and `chisel doctor`. If the application starts, check the model and connection in `/settings`, and the project folder at the bottom of the main one.

| Symptom | What to check |
| --- | --- |
| `chisel` not found | Open a new terminal after installation; check PATH and path from [installation](installation.md) |
| The window closes when double clicked | Run `chisel` from PowerShell/Terminal to see the message |
| API key not found | Complete `chisel setup`; check the selected service |
| 401/invalid key | Recreate or replace the key; an environment variable may override a saved one |
| 404 / HTML instead of API | Check the type of compatible API and basic URL: [providers](providers.md) |
| Model not found | Check the ID with the service console or `/model` |
| Local model is not responding | Start the server, check the port, address and loaded model |
| `rg` not found | The search continues to work through the built-in mechanism. To speed up, install ripgrep and check `rg --version` |
| Git tool not working | Check `git --version` and the presence of the repository in the selected folder |
| Change failed | Check confirmation refusal, rules `.chiselrc` and `approval_required` in one-time mode |
| UI extension is missing from the conversation | Check trust, activation status and [display diagnostics](#the-ui-extension-was-installed-but-did-not-appear) |
| File outside the project / ignored path | Check out `/cwd`, symlinks and `ignorePatterns`; don't disable checks for the sake of the wrong path |
| `INVALID_TOOL_INPUT` to `cwd` to `run_shell` | Specify an existing directory within the project or selected working copy. To run the command from root, omit the `cwd` field. |
| Session not found | Select the project's source folder; ID prefix requires a one-to-one match |
| Can't select text with mouse | Try Shift on selection in terminal or `CHISEL_NO_ALT_SCREEN=1` mode with native history |
| Text is not inserted | In 0.6.13+ Ctrl+V, Ctrl+Shift+V, Shift+Insert and right click on the field work. If the terminal itself processes the combination, it passes the usual insert. In SSH, use the terminal's insert menu or its Ctrl+Shift+V; ChiselCode does not read the remote machine's buffer |
| The photo is attached, but it is not visible | Terminal without Kitty Graphics or Sixel shows name and dimensions. To insert into SSH, specify the path to the file on the remote machine. If a model rejects the attachment, choose a photo-enabled model. [Attachments](interactive.md#photos-in-messages) |
| Selection is not copied | Select the chat text with the mouse or use Ctrl+Shift+C / Ctrl+Insert. Ctrl+C stops the request. If the terminal does not support OSC52, hold Shift while selecting and copy using the terminal |
| Inconvenient scrolling | Press End to return to input; try `CHISEL_ALT_SCREEN=0` |
| Squares with question marks instead of icons | Select a monospace font in the terminal that supports Unicode and message language. Starting with 0.6.34, only OpenTUI graphics are used; switch ASCII removed |
| The update is not installed automatically | Auto-installation is designed for the installed Windows version; on other platforms, follow the instructions for your channel |
| Update check failed | Check access to GitHub; download the package manually from Releases |

<a name="проверка-подключения"></a>

## Checking the connection

`doctor` checks local settings. To perform a network check, open `/settings` → “Check”. Even the available list of models does not guarantee that the selected model supports all the required operations: try a short query.

<a name="долгое-ожидание-ответа-модели"></a>

## Long wait for model response

“Requesting a model” appears before the start of the stream, “Waiting to continue” - after sending the results of the tools. If there are no meaningful events for 60 seconds, the current sources abort this attempt and apply the [retry policy](providers.md#repeating-a-request-to-the-model). If `Retry-After` exceeds the remaining request time, ChiselCode immediately reports that the total time limit has expired. For permanent failure, the history stores the cause, and diagnostics include the service code and HTTP status when available. For `quota_exhausted`, check the limit of the selected account. For `authentication`, check the key or log in to your subscription profile again.

To analyze the delay, write down what status remained on the screen and whether there was already a result from the tool. The total time in history cannot determine how long it took to prepare the context, wait for the model, repeats, or tools. If `run_shell` returned `TOOL_TIMEOUT`, check the command limit and its partial output. If the timeout was reported by the program itself, also check the shell's exit code. [Diagnostics of command completion](background-tasks.md#reason-for-ending-a-normal-command).

<a name="ctrlc-не-останавливает-запрос"></a>

## Ctrl+C doesn't stop the request

Return to the chat and press Ctrl+C without Shift. In the view windows for assistants, background tasks and statuses, the combination does not cancel the main work; use the named action "Stop" for the selected task or close the window via Esc. In chat, stopping refers to the current tab and its queue; the remaining tabs continue to work. To exit the application, send `/exit`.

In Linux terminals with the Kitty protocol, the Russian layout could transmit `с` and the base code `c`, which the previous handler did not take into account. The fix was included in [CLI 0.6.52](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.52). If the installed release does not yet contain the fix, switch to the English layout and repeat Ctrl+C. This also helps if the terminal doesn't report the underlying key code.

If the combination still does not work, check its purpose in the terminal settings. In the report, indicate `chisel --version`, terminal, layout, presence of SSH/tmux and stage of work: waiting for a model, command or confirmation. Ctrl+Shift+C is for copying and does not stop the request.

<a name="тайм-аут-подготовки-lsp"></a>

## Preparation timeout LSP

If analysis tools are not available, check **Settings → Tools → Code Analysis → All Projects**. On a clean start, LSP is turned off. After switching on, check the setting of **This project**.

During the first analysis for a number of languages, ChiselCode downloads the pinned backend or SDK. If provisioning timed out, check the connection and run the diagnostic again. Prepared and checked files are reused. If the process has already been started and ended with an error, open “Code Analysis · LSP” using F9, check the server status and select restart. [Settings and catalog composition](lsp.md#auto-servers).

<a name="ошибка-chunkchoices0-или-некорректное-событие-провайдера"></a>

## Error `chunk.choices[0]` or incorrect provider event

On 0.6.36 and legacy clients, an OpenAI-compatible gateway event with `usage` without `choices` could fail the request with error `undefined is not an object (evaluating 'chunk.choices[0]')`. The final package without `delta` caused a similar crash. The fix was included in [CLI 0.6.37](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.37); update the client. [Issue checks](contributors/reports/release-0.6.37.md). There is no need to delete history or settings.

In the corrected driver, the service usage is accepted, and the corrupted event produces `transport` with the name API and a field. If the error persists, check the profile driver and endpoint: `openai-chat` expects Chat Completions, `anthropic-messages` expects Messages API. The ChatGPT subscription uses a separate Responses driver. Successful `/models` does not check the generation format. When reporting an error, please include the provider, model, client version, and safe diagnostic text; There is no need to send keys and request contents. [Why the failure occurred and how the flow is checked](architecture/provider-streams.md).

<a name="http-400-с-data-done-или-поток-без-finish_reason"></a>

## HTTP 400 with `data: [DONE]` or thread without `finish_reason`

HTTP 400 with body only `data: [DONE]` means that the gateway rejected the request and did not provide a reason. The SSE marker in the body of the HTTP error does not confirm successful generation. CLI 0.6.40 has a separate explanation for this case; the code remains `bad_request`. Check Chat Completions endpoint and tool support for the selected model. Successful short response or `/models` does not check for continued history with tool calls. If the failure repeats, transfer the request time, model, HTTP status and request ID from its log to the service support, without keys and project contents.

`Provider stream ended without a finish marker` - another situation: the HTTP thread ended without `finish_reason`. The client repeats the aborted request within the total limit. If attempts are exhausted, it stores error `transport`. A completed response is required to make calls. Already completed tools of previous answers remain in history; repeating “continue” uses their results. It does not fix a broken endpoint or permanent gateway failure. [Protocol boundary and parsing](architecture/provider-streams.md).

<a name="git-показывает-соседние-папки-или-отказывает-с-scopeall"></a>

## Git shows adjacent folders or fails with `scope=all`

Starting with 0.6.49, reads of `git_status`/`git_diff` in a regular folder without Git return no repository and `details.git.reason: not_repository`. This is not a pure Git diff or a working copy error. File tools and shell continue to operate according to their permissions. Real Git errors, including the corrupted `.git`, are not converted to this state; `git_commit` without repository returns `GIT_NOT_REPOSITORY` without executing `git init`.

In CLI 0.6.40 `git_status` and `git_diff` are limited to the open project folder, including the project inside the parent repository. `git_diff` with `scope=all` works before the first commit: it reads staged and unstaged changes separately, without adding files to the index. See new untracked files via `git_status` and `read_file`; the absence of patch does not mean that the file was not created. Previously, accessing a missing `HEAD` could result in `WORKTREE_GIT_ERROR`.

<a name="зависает-перезапуск-после-update"></a>

## Restart hangs after `/update`

Clients prior to 0.6.35 could be stuck waiting for Enter after closing the interface while the installer tried to replace the busy EXE. Restarting it manually returned the previous version. The fix was included in [0.6.35](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.35); It does not change the code of an already running old client.

Close the frozen window and other instances of ChiselCode. Download the new Windows EXE from [Releases](https://github.com/TheAsrada/ChiselCode/releases/latest) and run the installer manually once. After installation, check `chisel --version` in a new terminal. Settings and history are saved; There is no need to delete the user folder.

In the patched client, the unsuccessful installation appears in `/update` with the reason. The default log is `%LOCALAPPDATA%\ChiselCode\update.log`; when installed in another folder, it lies next to `chisel.exe`. A busy file error requires you to close the remaining instances and repeat the installation. [How to replace and restart](architecture/self-update.md).

<a name="linux-запускает-прежнюю-версию-после-обновления"></a>

## Linux runs legacy version after upgrade

Execute `type -a chisel` and `chisel --version`. If PATH contains multiple copies, the shell runs the first one. After changing PATH, open a new terminal. `chisel update` shows the channel of the running copy when a new version is available.

When installing via `curl`, error SHA-256 leaves a valid link and files from the previous release. Download a fresh `install.sh` from the latest release and repeat the installation. If the script detected someone else's `~/.local/bin/chisel`, update it in the original way. [Installation and removal methods](installation.md).

<a name="ошибки-команд-на-windows"></a>

## Command errors on Windows

`run_shell` works in CMD. `;` is included in the command arguments; for sequential start use `&` or `&&`. Calling `python -m pytest ... | tail -30` may fail with a missing `tail` error, so run the test without pipeline and read the saved output. For error CMD, the tooltip also takes into account the command itself, even if the diagnostic text is unreadable. [Run commands and read output](background-tasks.md#launch-and-put-into-background).

When timeout, see summary `run_shell` and saved partial output. Measured wait, specified limit and cleanup are different values. Don't increase the limit if the command is waiting for interactive input. `Exit code: null` with an observed signal does not mean exit 1. When reporting an incomplete capture, artifact contains only the accessible part of the log; with normal transfer of long output - the full captured log. [Reason for termination](background-tasks.md#reason-for-ending-a-normal-command).


Setting up CMD/Python on UTF-8 and basic shell hints are available with [0.6.23](../CHANGELOG.md#0623---2026-10-12). If you have an earlier release, update ChiselCode. For a program that uses its own encoding, enable UTF-8 with its parameters; changing the font does not restore already incorrectly decoded bytes.

Traceback, `AttributeError`, `AssertionError` and `FAILED` after successfully launching Python mean the project verification failed. ChiselCode passes the file, the string, the condition to be tested, and the actual exit code; parsing the application and its tests requires the source code of this project.

<a name="ошибки-инструментов-в-начале-задачи"></a>

## Tool errors at the beginning of a task

Typical local work does not require GitHub or a managed working copy. Current source instructions direct the agent to the project files first; remote search, installation of skills and worktree are needed according to the task or project rules. For shell in an open folder, `targetWorktreeId` and `retryOf` should be omitted. The Git/worktree bug does not by itself prohibit reads, writes, and shells; Plan and permission restrictions are checked separately.

If `.git` is not in the open folder and its ancestors, the current sources do not declare the local Git/worktree tools model and the coding assistant with a Git copy. The hidden call from the old story is not executed. Normal work with files and shell remains available; Git doesn't need to be initialized to be read or edited. After explicitly requesting `git init`, the directory is updated on the next request. Nested projects within an existing repository retain Git functionality.

Added unambiguous argument representation error casting to 0.6.49: the optional `null` is omitted, and strings and booleans are checked against the schema. This does not fix a fictitious UUID, an invalid command, a missing file, or an unsupported tool. `INVALID_TOOL_INPUT` indicates the fields to be corrected; `REPEATED_CALL_DETECTED` stops the repetition of identical failures after the opportunity to correct the call. Changes already made and history are saved. It is not necessary to delete `.git`, the project or sessions for such a recovery.

`TOOL_FAILURE_LIMIT` means eight consecutive steps in which all tools returned errors, even if their names were different. A successful tool resets this counter. This is a failure loop limit, not a confirmation of task completion.

If `read_file` returned `EISDIR`, the path leads to a directory. To view its contents, use `list_dir`, then point to the specific file in `read_file`.

If there is an error, look at the name of the tool, its arguments and the first failure in the “Agent Actions”. Pass the CLI version, provider/model, and safe text of the first failure: further messages may be the result of one bad target or command. [Correction details and actual tests](contributors/reports/tool-cycle-reliability.md).

<a name="владелец-фоновых-задач-изменился"></a>

## "Owner of background tasks has changed"

In the previous implementation, conversation recovery and the next request could consider a different Windows register or a link to the same directory to be a project change. In the current sources, the path is checked against the general identity of the directory, and simultaneous connections of the same session are performed sequentially. The fix was included in [CLI 0.6.32](../CHANGELOG.md#0632---2026-10-16).

If there is a real conflict in open conversations, close the previous tab of this session and open it through `/resume`. Changing the spelling of the path to the same folder should not require stopping processes. Information about saved tasks and unconfirmed completion can be found in the [background tasks guide](background-tasks.md#history-and-restoration).

<a name="mcp-не-подключается"></a>

## MCP does not connect

Open `/mcp` → server → **Diagnostics**, or execute `chisel mcp doctor <ID> --json`. The scan only runs enabled trusted servers. In `chisel mcp logs <ID>` the secure log of the current attempt is visible; it is not stored between individual runs of CLI.

"Need trust" means the command or address came from `.chiselrc`: check it in `/mcp` and issue trust. Changing the configuration requires a new confirmation. “Authorization required” requires a token or an available env/secret reference; Browser OAuth is not yet implemented. For local server, check executable, PATH, cwd and stdout/stderr partition; for the remote one - exactly MCP endpoint, not REST URL and not the outdated SSE-only endpoint.

After several failures, automatic reconnection stops. Correct the reason and select **Reconnect**. After an external change error, check the service before retrying: the previous operation may have failed. An invalid MCP field does not disable local tools; `doctor` shows the problem field name without the secret value. [Detailed instructions](mcp.md#diagnostics-and-failures).

<a name="mcp-навык-не-появляется-или-не-загружается"></a>

### MCP skill does not appear or load

Check in `/mcp` that the server is turned on, trusted and connected. For the command, use the connection ID followed by a colon and the skill name. Update the catalog in `/skills`. If the manifest fails, update the directory and retry the call after checking the files on the server. If the skill is still missing, check the `io.modelcontextprotocol/skills` advertisement and connection log. [Publication contract](mcp.md#how-the-server-publishes-skills).

<a name="локальный-навык-не-виден-или-не-читает-справочник"></a>

## Local skill is not visible or does not read the reference book

If the skill is missing in `/skills`, check the path to `SKILL.md` in diagnostics and the syntax of the YAML header. Call flags accept `true` and `false`. Once corrected, select Update Catalog. If the skill is visible in the library but not in the command tooltips, check `user-invocable`.

To read the manual skill reference, send the command itself `/имя` with the task. `load_skill` accepts a relative path within this skill. Links, directory traversal and files over 64 KiB are rejected. [Skills Guide](skills.md).

<a name="ui-расширение-установилось-но-не-появилось"></a>

## The UI extension was installed but did not appear

Open **Settings → Extensions** and select the package. If it is disabled and trust has not yet been issued, select **Trust and enable** and check the contents. In the current sources, the “Now” line shows the result. If the download or registration fails, correct the package with the same ID, select **Update from file** and confirm the trust in the new SHA-256. If the card says "Working", open the conversation and check to see if there is a display error notification. [Diagnostics loading, registration and display](extensions/testing.md#activation-error-in-opentui).

<a name="ошибка-расшифровки-ключей"></a>

## Key decryption error

If `Unable to decrypt ChiselCode credentials` appears after profile transfer, close the application and search for `credentials.enc` in the [path table](configuration.md). Save a backup copy of it in a secure place, then rename the file and go through `chisel setup` again. You will need to re-enter the keys; do not attach this file to issue.

<a name="поиск-и-корпоративная-сеть"></a>

## Search and corporate network

Exa and Parallel search is available without a separate API key. By default, Auto moves to the next allowed service if there is unavailability or quota; cancel, deny and general limits do not cause such a transition. If Brave without a key is selected, switch `/settings` → Web → Search Service to Auto or execute `chisel web configure --search-provider auto`. Error `WEB_RATE_LIMITED` requires repeating later or using your search tariff; unknown pages can be opened via fetch regardless of the backend.

Check `chisel web status --json`, then `chisel web test --url https://react.dev/reference/`: with default Allow approval is not required. The saved Ask remains active; switch it to Allow in Settings or via `chisel web configure --search allow --fetch allow` if confirmation is not needed. `WEB_NETWORK_DENIED` also requires checking user/project deny and disabling Web; `--allow` and Bypass do not override prohibitions. For a corporate network, configure a proxy, additional CA and mTLS in the environment: [instructions](network.md). TLS check is not disabled, the proxy does not open the private network via the Web. Do not include proxy passwords, PEM or private keys in the issue.

For an individual page HTTP 401/403/451 means its server has failed; Brave key and Exa/Parallel switch do not provide access to this page. Find another open source and distinguish verified text from a search snippet. HTTP 200 also does not guarantee the availability of data: JavaScript is not executed. CLI 0.6.39 shows warning `limited_static_content` if only headers or links are received. [Parsing of `web_fetch` and boundaries of correction](contributors/reports/web-fetch-diagnostics.md).

<a name="неизвестное-окно-контекста"></a>

## Unknown context window

“Window size unknown” means that there is no known API or directory limit for the selected connection. The `/models` list itself can successfully return an ID without a window size; this does not confirm the generation error. For example, some gateways list DeepSeek V4.1 Flash/1017 without limits. In current sources, these exact IDs are in the directory, and the panel labels the source "directory".

Check the exact ID and limits in your gateway documentation. Proprietary suffixes like `-high` or `-free` may indicate a different deployment; ChiselCode does not remove them in order to substitute the limit of a similar model. If the limit is known, set it in `.chiselrc` of the selected project, saving the remaining settings:

```json
{
  "context": { "contextWindow": 128000 }
}
```

Here `128000` is an example, replace it with a confirmed limit. The setting is applied on the next request. It limits the working budget and does not increase the known model window. [Other context parameters](configuration.md#core-runtime-v2-options).

<a name="проект-остаётся-занят-после-прерванной-команды"></a>

## The project remains busy after the interrupted command

`BACKGROUND_RECOVERY_REQUIRED` means that the termination of the command processes requires verification. This is also possible with exit code 0. For `run_shell`, the command code is listed in `details.shell.exitCode` and the clear status is listed in `details.shell.cleanupConfirmed`. The error may indicate a task ID from another conversation, even if the `/tasks` list is empty. If the team's working folder was `/` or the root of the drive, the lock affects nested projects.

Open the conversation in which the command was launched and repeat the existing action **Restore Cleanup** in its details or `/tasks recover ID`. Confirmed completion allows you to continue working without running the command again. This also applies to the regular `run_shell`, which was not transferred to the background.

If the confirmation is lost, please verify first, then restart your computer and open ChiselCode immediately after logging in. Do not delete history, logs and locks manually: the absence of one process does not confirm the completion of its descendants. [Recovery conditions](background-tasks.md#history-and-restoration).

<a name="как-оформить-баг"></a>

## How to file a bug

Open the [error message form](https://github.com/TheAsrada/ChiselCode/issues/new/choose) and provide:

1. ChiselCode version, OS, architecture and terminal.
2. Start mode, provider and model (keyless).
3. Minimum reproduction steps, expected and actual results.
4. Anonymized error message; for UI problems - window size and screenshot.

Check logs and images for secrets. Send vulnerabilities via [to a separate channel](../SECURITY.md).

<a name="profiles-и-custom-providers"></a>

## Profiles and custom providers

Provider unavailable: check `chisel providers list/validate` and restore manifest; history/config remains readable. Multiple profiles: specify --profile. Invalid config: source file not reset, path shown in error; Before manual correction, save a backup. `config.v1.backup.json` is created during the first save v2, but credentials.enc is not migrated. Details - [migration notes](provider-migration.md).

<a name="действие-меню-не-выполняется-по-прежнему-сочетанию"></a>

## The menu action is not performed using the previous combination

Local menu shortcuts have been replaced with named actions. Press Tab to the desired area, use the arrows to select an operation and confirm with Enter or Space. In a narrow window, scroll through the line “Actions: …”. In Settings, settings are saved automatically; If an error occurs, the input remains in the form for correction and repetition. Global chat transitions have been saved. [Current control table](keybindings.md#settings-models-skills-and-sessions).

<a name="подписка-chatgpt"></a>

## ChatGPT Subscription

If only the current model is visible in `/model`, check the message below the list. Once you log back in or the network is restored, select Refresh Directory. If the assistant has an error `Unknown driver "chatgpt-responses"` in CLI 0.6.54, update CLI to 0.6.55 or later. The version of the installed copy shows `chisel --version`. [Model selection](model-picker.md) · [Helpers](subagents.md).

If the code does not appear, check that `auth.openai.com` is available and code login is enabled in ChatGPT security settings. Receive a new code through “Account” in “Connections”; Esc cancels the previous wait.

After a token refresh error, open the affected profile and select Account or Login again. After logging in, select a model; the settings will be saved automatically. To change the conversation account separately, select “Use connection.” `OPENAI_API_KEY` is related to API and does not correct subscription login. If the limit is reached, wait until the specified reset time. “Limits are not available” means there is no latest service data; do not delete all credentials to update the panel. [Subscription and profiles](providers.md#chatgpt-subscription).

<a name="не-открывается-браузер"></a>

## Browser won't open

- If the panel says Chromium is needed, run `/browser install` in Build. If the error occurs again, check access to `registry.npmjs.org` and `storage.googleapis.com`, cache space and the presence of `unzip`.
- If Chromium is downloaded but launch fails, check the system libraries, `bwrap`, Python 3 and allowing unprivileged user namespaces. [Startup requirements](installation.md#browser-for-frontend-qa).
- If access is denied, check origin against `browser.origins` in the user file and against project restrictions. If `/browser` has disappeared, check the **Browser** card in the extension settings.
- If the cleanup status is unconfirmed, exit ChiselCode and check that its browser processes have completed before running again. Open tabs are recreated.
