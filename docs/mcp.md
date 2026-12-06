<a name="mcp-внешние-инструменты-и-навыки"></a>

# MCP: external tools and skills

[Documentation](en/README.md) · [Permits](permissions.md) · [CLI](cli.md)

MCP connects tools from other services to the agent: search in GitHub, queries to the database, work with monitoring or browser. Tools go through normal modes, confirmations, cancellations and ChiselCode history. Set up connections in `/mcp`. Servers with Skills over MCP also add [skills to the shared library of](skills.md#skills-from-mcp).

<a name="настройки--инструменты--mcp"></a>

## Settings → Tools → MCP

In 0.6.34, connection management is built into Settings. Here you can see the servers and their states; selecting it opens tools, permissions, credentials, and diagnostics in the same area. Adding and checking the connection also remains within the settings. The command `/mcp` continues to open a separate window.

Arrows and Enter select lines, PgUp/PgDn scroll through the list; the “Check connection” action checks the new form, “Add, trust and connect” explicitly adds a verified server; Permission categories are saved automatically. Ctrl+C or “Stop Scan” cancels the current scan. Tab traverses content and actions; arrows select an operation, Enter or Space performs it. Esc returns to the previous screen MCP; closes Settings at the root, and on a narrow screen returns to the list of sections. Ctrl+F searches by Settings; entering a secret in a hidden panel does not intercept the search. When you move to another section, the incomplete connection is saved until the settings are closed. An incomplete installation form remains in memory until it is closed; an unverified connection is not established. Permission records are completed before transition and closure; If there is an error, the input is saved.

Viewing a section does not itself launch the tools. Project trust, launch confirmation, individual rules and secret storage work through the previous MCP controller. [Real shots and inspections](contributors/reports/settings-tools.md).

<a name="добавить-удалённый-сервер"></a>

## Add remote server

1. Open `/mcp` → **Add MCP** → **Insert URL**.
2. Specify a short ID, for example `github`, and the full MCP endpoint of the service. Typically this is a HTTPS address with `/mcp`; the address REST API instead of MCP will not work.
3. If the server uses a bearer token, open the token field. The input is hidden; the value will be saved separately from the configuration.
4. Press **Check connection**. ChiselCode will check initialization, negotiate the protocol, and discover tools.
5. In the preview, open **Detected tools**, see the purpose and classification. Select the rules for Read, Write, Destructive and Unknown, then **Add, Trust and Connect**.

For remote servers, Streamable HTTP is used. HTTP without TLS is allowed only on loopback (`localhost`, `127.0.0.1`, `::1`). URL with login, password or secret query parameters is rejected. Endpoint redirects are prohibited to prevent credentials from going to another address.

When the server responds “Authorization required,” you can save the connection and add a token via **Credentials**. OAuth browser login is not yet implemented: a server that only supports OAuth will need this future login method. The popup does not report a lack of authorization as a successful connection.

<a name="добавить-локальный-сервер"></a>

## Add local server

Select **Local command**, enter the separate executable file and arguments on one line. For example, the official filesystem server:

```text
npx -y @modelcontextprotocol/server-filesystem@2026.8.31 /home/me/project
```

On Windows, enclose paths with spaces in quotation marks. For a permanent connection, choose a known version of the package. ChiselCode preserves your arguments and does not change versions automatically.

If necessary, specify a working folder. In **Environment** you can add:

| Value type | When to use |
| --- | --- |
| Secret | Enter API key, password or connection string; in config it remains `secretRef` |
| Environment variable | Read an existing variable, for example `API_TOKEN`; in config it remains `envRef` |
| Normal meaning | Region, project name and other non-secret settings |

The command is launched directly, without shell operators or substitutions. Before **Check connection** the command is displayed; the test actually runs it with your rights. The working folder resolves to the real path, including symbolic links and Windows junctions; diagnostics checks the same path. The stdio server should write MCP messages to stdout, and regular messages to stderr. SDK can run a short-term protocol check process before the main process; canceling the test waits for both processes to complete.

Draft review does not save configuration or secrets. Closing the window ends the test connection. **Advanced configuration** accepts a strict server object for separate `command`/`args`, HTTP headers, secret references and timeouts.

<a name="все-проекты-или-один-проект"></a>

## All projects or one project

**For all projects,** saves the server in the user `config.json`. **This project** saves it in `.chiselrc`. A user server with the same ID has priority: the repository cannot replace its endpoint, command or permissions.

The server from a cloned project never starts automatically. Open it in `/mcp` → **Check and trust**: the window will show the exact command, working folder, environment links or remote address. The environment, HTTP headers and token sources are shown as links, without reading the secret values. **Trust and run** allows this particular configuration. This is also required for the project HTTP server, which can request your secrets.

The trust is stored in the user `mcp-trust.json`, tied to the SHA-256 configuration and project root. Changing the command, arguments, folder, environment, authorization, rules, or other settings revokes the previous trust. The repository cannot assign permissions `allow` to itself; its explicit prohibitions remain. Bypass is not a substitute for trust.

<a name="разрешения-и-plan"></a>

## Permissions and Plan

Initial master rules and `mcp add`: read - **Allow**, write, destructive and unknown operations - **Ask**. Manual configuration without rules uses **Ask** for all MCP categories.

| Category | Examples | Plan |
| --- | --- | --- |
| External reading | `github.search_code`, `github.get_issue` | Available with permission |
| External recording | `github.create_issue`, `github.comment_issue` | Blocked |
| Destructive actions | `github.merge_pull_request`, data deletion | Blocked |
| Unknown actions | Arbitrary SQL, RPC or ambiguous tool | Blocked |

The read is defined conservatively by name, description, schema, and MCP annotations. `readOnlyHint` does not make `delete`, `merge`, or arbitrary code execution safe. The ambiguous `query` is considered a potential entry. Local code execution tools are also prohibited in Plan.

In the section **Permissions** categories are specified, and in **Tools** → the selected tool is an individual rule. Any applicable **Deny** takes precedence. Then the rule is selected: tool, category, server (`permissions.default`) and finally `ask` as the default.

The confirmation shows the server, the action, the resource, and the consequences. **Always allow this tool** allows only this tool, preserving the rules of other tools. There is no button for destructive actions. Accept edits does not allow external writing; Dont ask rejects transactions that require confirmation. User-enabled Bypass bypasses such issues while maintaining explicit prohibitions, Plan, and project trust.

The local MCP process runs with user rights and is not a system sandbox. Permissions control agent calls, but cannot check the implementation of an untrusted server or prevent it from acting during startup. Connect trusted servers; For untrusted code, use a separate restricted environment.

<a name="работа-в-разговоре"></a>

## Work in conversation

The agent sees names like `github.search_code`, and the original name is passed on to the corresponding server. The MCP call is displayed compactly as **GitHub · Search issues**, without JSON-RPC packages. Progress appears in the current activity, saving the feed without intermediate notifications.

Large answers are shortened in context and saved into a regular `tool-result://` artifact. The agent reads the required lines through `read_tool_result`. Structured answers are saved along with the text; images and other binary attachments are still represented by a type description, without being loaded into context.

With a large number of tools, the catalog selects up to 32 MCP circuits based on requests, assignments and recent calls, with a total budget of 96 KiB per turn. The exact name in the query and explicit selection via `discover_mcp_tools` take precedence over pins and automatic matches; local instruments are preserved. Individual MCP circuits over 64 KiB are not imported and receive an entry in the diagnostics. `discover_mcp_tools` allows you to find and enable the tools you need. Changes to the list on the server are updated without restarting the application; an action that has changed after preparation requires a new call.

Ctrl+C cancels the current request and passes the cancellation to MCP. Other tabs and their calls continue to work. The server must respect protocol override; External actions already completed are not rolled back. Local MCP operations with possible recording are synchronized with changes in the general workspace; remote writing does not block independent local edits.

<a name="диагностика-и-сбои"></a>

## Diagnostics and failures

In `/mcp`, open the server → **Diagnostics** or **Connection log**. Configuration, executable for local command, startup, initialization, protocol, authorization, tools and connection time are checked. A single server failure leaves local tools and other connections available.

Reconnection is performed with a limit of up to three automatic attempts and an increasing delay. The tool is not called again. If the connection is broken during an external change, first check the external resource: the action may have completed. **Reconnect** starts a new explicit attempt. **Clear connection** keeps server disconnected until explicitly connected; **Disable** saves this selection for future runs.

| Status/Error | What to do |
| --- | --- |
| Need trust | Check the command or project address and issue trust in `/mcp` |
| Authorization required | Add token/environment variable; OAuth-only server is not yet supported |
| Executable file not found | Check Node/npx, absolute path, PATH and working folder |
| Protocol error | Specify MCP endpoint; remove extraneous stdout from the local server |
| Server ended | View safe stderr in diagnostics; check server dependencies |
| Tool has changed | Re-detect the tools and send a new call |
| Invalid configuration | Correct the specified field; other valid servers remain operational |

The log is limited to the current run and the last 80 entries. To protect against excessive responses, the directory is limited to 1000 tools and 4 MiB, stdio message - 10 MiB, HTTP response or SSE stream - 16 MiB. Once the limit is exceeded, use a narrower query; A large correct result within the limit is saved as an artifact. SDK does not provide stdio process exit code via public API; Diagnostics shows connection closed and available stderr. Credentials and known secret values ​​are edited before entering errors, events, results, artifacts and sessions. To transmit third-party logs, still check them for sensitive data.

## CLI

```bash
chisel mcp
chisel mcp list --json
chisel mcp add github --url https://example.com/mcp --token-ref mcp/github/token
chisel mcp add filesystem --command 'npx -y @modelcontextprotocol/server-filesystem@2026.8.31 /home/me/project' --test
chisel mcp add database --config ./database-server.json --project
chisel mcp info database --json
chisel mcp trust database --fingerprint <проверенный-sha256-из-info>
chisel mcp tools github
chisel mcp doctor
chisel mcp doctor github --json
chisel mcp logs github
chisel mcp disable github
chisel mcp enable github
chisel mcp remove github
```

`--cwd` selects the project. `list` and `info` do not run commands; `tools`, `doctor` and `logs` only connect to enabled trusted servers. CLI `add` saves the configuration; `--test` is additionally connected. `--env-ref NAME=ENV_NAME` and `--secret-ref NAME=reference` add environment links. In CI use `envRef`; a normal user enters a secret into `/mcp`.

If `add --test` reported a timeout, check for entry via `chisel mcp info <ID>`. The configuration is saved before the connection is tested. If there is an entry, run `chisel mcp doctor <ID>`. The actual result of calling the tool can be checked in the conversation history. [How to read the outcome of a request](sessions.md#check-the-outcome-of-the-request).

In JSON mode, one object is displayed. Code 0 means success, 1 means command error, 2 for `doctor` means verification failure or required trust/authorization. All commands close their connections before exiting.

<a name="конфигурация-и-текущие-границы"></a>

## Configuration and current boundaries

MCP uses version `mcp.schemaVersion: 1` inside existing config v2 or `.chiselrc`. Example with links and individual permissions: [configuration](configuration.md#mcp).

Credentials use the existing `credentials.enc` and the `CredentialStorage` abstraction; raw tokens are not written to MCP config. The file is encrypted AES-256-GCM, but does not yet replace the native OS keychain and does not protect against access under your account.

Through stdio and Streamable HTTP tools, list notifications, progress, cancel and Skills over MCP are supported. For skills, reading resources by manifest is supported. The general resource directory, MCP prompts, tasks, OAuth browser flow, elicitation and MCP Apps are not yet available. Legacy SSE-only endpoint is not supported. The framework uses the official [TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk), without a separate JSON-RPC executor.

<a name="как-сервер-публикует-навыки"></a>

## How the server publishes skills

ChiselCode detects extension `io.modelcontextprotocol/skills` along with capability `resources`. The server implements `skills/list` with pagination `nextCursor`, `skills/get` by URI and `resources/read` for each file. In each entry, pass URI of the file `SKILL.md`, the full YAML header as a JSON object, and a manifest of all files with URI, size in bytes, and SHA-256 of the form `sha256:<hex>`. Dynamic skills with `resources: "dynamic"` are skipped. The text should be in UTF-8. [Skills specification over MCP](https://modelcontextprotocol.io/extensions/skills/overview).

If the server publishes `skill://review/SKILL.md` with `name: review` and the user connected it with ID `github`, the command will be `/github:review`. The ID is taken from the local connection settings. The same names on different servers receive different prefixes. If one server advertises the same name for different URIs, the disputed name is skipped and a warning appears in the connection log.

[File structure and directory life cycle](architecture/mcp-skills.md).
