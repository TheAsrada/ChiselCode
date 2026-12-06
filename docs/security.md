<a name="модель-безопасности"></a>

# Security model

[Documentation](en/README.md) · [Home](../README.md)

<a name="подтверждение-действий"></a>

## Confirmation of actions

By default, writing, editing, deleting files, launching a shell, Git commit, and creating skills require permission. Reading, searching and viewing Git status proceeds without such issue.

| Action | Checks and behavior |
| --- | --- |
| `read_file`, `list_dir`, `glob`, `grep` | Project Path and Exception Checks |
| `write_file`, `edit_file`, `delete_file`, `apply_patch` | Path checks, diff preview and resolution |
| `run_shell` | Checking the working folder, command rules and permissions |
| `git_commit` | Commit permission |
| `create_skill` | Permission; entry limited to `skills/user/` |
| `inspect_skills` | Web network rules; viewing without installation |
| `install_skill` | Library and Network Permission; tested package in `skills/user/`, without running the installer and overwriting |

Manual / Accept edits / Dont ask / Bypass, `--approval` and `--allow` set the behavior of confirmations. Compatible `--yes` and `autoApprove` select Accept edits and do not allow shell or Bypass. Bypass access is enabled only in user Settings; the selected mode and the ability to use it are checked separately. For shell, `deniedCommands` is checked first, then `allowedCommands`, then mode. All modes retain deny rules, path/revision checks and Plan restrictions. Without confirmation available, the action requiring it is not performed. [Resolution modes and priorities](permissions.md).

<a name="границы-файловых-инструментов"></a>

## File Tool Boundaries

In the current sources, ChiselCode service folders are rejected when selecting a project, `/cwd`, restoring and entering runtime. Real paths and file identity are checked, including aliases. A managed worktree root inside Home is allowed only after checking the existing registry, Git and ownership; scope holds use lease. Checkout of the ChiselCode itself and the folder without Git are acceptable.

If the parent service directory is selected, structured read, search, and instructions exclude these areas. Global settings and the library work through application services, without a dummy project. These boundaries do not isolate allowed shell, MCP/LSP, or trusted JS from user rights.

Paths are checked relative to the project root, including transitions through `..` and existing symlinks. `ignorePatterns` are taken into account. Before overwriting, the existing file must be read and SHA-256 of the current contents must match the observed revision; `edit_file` requires a single match of the fragment being replaced. Diff is built before confirmation and saved after successful change.

These checks do not mean that the entire application is running in a system sandbox. Settings, history and skills are regularly stored outside the project.

<a name="shell-работает-с-вашими-правами"></a>

## Shell works with your rights

Once allowed, `run_shell` runs the command through the system shell. Checking its working folder **does not prevent the** command itself from reading or changing files outside the project, accessing the network, or running other processes.

A conservative shell analyzer allows prefix rules only for simple commands without operators, redirects and expansions. Composite commands require separate approval; explicit `--yes` or `--allow run_shell` remains wide resolution. HostSandboxExecutor reports `sandboxed=false`. Don't think of them as isolating untrusted code. For such work, use a separate limited environment and do not enable automatic confirmation unless necessary.

<a name="ключи-история-и-внешний-api"></a>

## Keys, history and external API

Plan limits tools to read at the ToolExecutor level before preparation and confirmations. `--yes`, skill permissions and request text do not include an entry or shell in Plan. Git read disables optional index locks, fsmonitor hooks, external diff and textconv. Saving history and queries to the selected API continue to work. Build uses the usual permissions, workspace boundary and approval. [Semantics of modes](agent-modes.md).

- API keys are stored in `credentials.enc` with AES-256-GCM. The encryption key is derived from the user's local settings; This is not a system storage of secrets and does not protect against an attacker with access to your account.
- Sessions are stored in JSON and can contain messages, code, tool output, and diff.
- Content caught in the model context is sent to the selected provider or your compatible server.
- `.env` is not included in the standard list of `ignorePatterns`; add the necessary exceptions explicitly. These exceptions do not limit what shell is allowed.

Data paths and an example configuration are in the [settings reference](configuration.md).

## MCP

Instructions for the MCP skill are included in the user's message with a note about the source. ChiselCode checks the size, SHA-256 and YAML header against the server manifest. The manifest confirms the integrity of the file. To select a source, refer to the connection ID in `/mcp`.

The server header does not issue permissions through `allowed-tools`, and commands and scripts from the file are not run when read. After accessing the MCP skill, running local code, Git write operations, and delegation in the same conversation require explicit confirmation, including in Bypass and with `--yes`. Existing Plan prohibitions and restrictions apply before confirmation. [Skills from MCP](skills.md#skills-from-mcp).

MCP tools separate external read, write and destructive actions. Plan allows only conservatively classified readings; MCP annotations are hints, not proof of security. Unknown tool and arbitrary SQL/RPC require confirmation and are not available in Plan. Confirmation and “Always Allow” are tool specific; explicit prohibitions are checked again before execution.

Project stdio and HTTP configurations require explicit trust before they connect. That trust is tied to the command fingerprint, arguments, endpoint, environment, and other settings. Bypass and repository `allow` do not indicate such trust. The local MCP process is launched without a shell with user rights; This is trusted code, not OS sandbox. Its potential entries are synchronized with local workspace changes in the ChiselCode process.

MCP config contains `secretRef`/`envRef`, and the entered tokens use the existing encrypted CredentialStorage. Link resolution is at the transport boundary. Known secrets and sensitive fields are edited down to events, errors, transcripts, checkpoints and artifacts. HTTP redirects are not allowed. Sampling/elicitation requests are not executed automatically; unsupported `input_required` returns an error rather than a bogus success.

If there is a network failure, the connection may reconnect, but the changing call is not played. If the result of a change is unknown, it is marked `executionUnknown` and requires an external resource to be checked before retrying. Ctrl+C requests cancellation. the server may have already completed the side effect. [Adjustment, trust and boundaries MCP](mcp.md).

<a name="сообщить-об-уязвимости"></a>

## Report a vulnerability

Follow [SECURITY.md](../SECURITY.md). Do not publish keys, private code, or vulnerability details in a regular issue.

## Custom Providers

Manifest is data, not executable code. Discovery does not read credentials, does not create SDK clients, does not access the network, and does not import JS. Secret fields are prohibited; use env var names and profile.apiKeyRef. Only immediate child directories with regular provider.json up to 256 KiB are read; package/manifest symlinks and junctions are rejected. Namespaced ID is not used as filesystem path. Duplicate IDs disable all conflicting packages; custom does not replace built-ins. Remote HTTP can open keys and prompts; localhost HTTP is allowed for local models. Executable custom drivers are not yet supported; in the future, such a driver will require a separate trust design and will be trusted user code, even in the child process.

<a name="публичный-web"></a>

## Public Web

`web_search` and `web_fetch` - `external_read` with separate network policy. By default, searching and opening all secure public domains is allowed without approval, including Plan, headless and Dont Ask. Missing permissions fields receive Allow; saved explicit Ask/Deny are not changed. User/project deny, Web disable and operation denial take precedence over Allow, domain/session grants, `--allow` and Bypass; policy is checked again before connecting, redirecting and using the cache. If Ask is explicitly selected, Accept edits does not issue a grant, Dont Ask rejects the request, headless returns approval_required. Permission "per session" refers to the search for either the exact hostname and is stored only in memory; the saved history does not restore it.

SSRF protection operates separately from permissions. Even Bypass does not allow localhost, private/reserved IPv4/IPv6, link-local, metadata, `.local`, credentials in URL, non-standard protocols or ports. All DNS answers are verified; The socket opens to a verified IP with the original TLS identity. Redirect is checked again; moving to another domain requires valid permission. There is no option to disable SSRF or access to localhost in the native Web. Shell and MCP have their credentials; Web policy is not an OS firewall.

The search sends the selected Exa/Parallel/Brave the query text and domain filters; fetch sends URL to the page owner. Exa and Parallel work without a separate key, have limits and do not receive the ChiselCode session identifier/model name. Auto can send one request to the next service if the previous service is unavailable or has reached a quota. all possible endpoints are listed before approval. Capability limits the search to these addresses, excludes user/project deny, and rechecks the policy before connecting. Ban, SSRF, cancel and general limits do not allow failover. Even Bypass/Allow does not extend the search capability to arbitrary addresses. Cookies, login credentials and project context are not automatically transferred to fetch. URLs and search queries can contain task data. Keep sensitive code out of queries. Optional API Brave key is taken from the CredentialStore or environment reference and edited to transcript/events/artifacts.

The corporate network is configured only by the user through the environment. Proxy authorization is not transmitted to the target site. Additional CAs retain chain/hostname verification, mTLS identity is limited to explicitly specified addresses, and proxy and origin certificates are separated. In Web proxy, CONNECT receives a verified public IP; DNS/redirect/SSRF protection also works through a proxy. [Settings and restrictions](network.md).

Web pages and snippets are untrusted data. The short label is saved in tool result and in all ranges of the web artifact; model instructions prohibit executing embedded commands or revealing secrets. This reduces the risk of prompt injection, but does not prove the model is error-free; normal approvals and workspace policy remain mandatory. [Settings and restrictions](web.md).
