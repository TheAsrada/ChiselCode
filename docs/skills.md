<a name="навыки"></a>

# Skills

[Documentation](en/README.md) · [Home](../README.md)

The rules for selecting skills are common to all models. The agent loads a skill that is explicitly requested or that is appropriate for the current task; in the absence of a suitable one, it works without it. Helpers can also search and read available skills. Settings and changes are made in the main conversation. In Plan, installation instructions are not passed to the model; viewing the source and reading an already available skill are preserved within the permissions.

A skill is a folder with `SKILL.md` (Agent Skills format): YAML header with `name`/`description` and markdown instructions. The agent receives a short list of names and descriptions and downloads instructions for the task via `load_skill({name})`. If the required skill is not in the list, `search_skills` searches the entire local library available to the agent by names and descriptions. The `/имя` command calls the skill manually if enabled:

```markdown
---
name: explain-api
description: Объясни API проекта, когда пользователь просит описать его контракты.
---

Объясни API по коду проекта. Учти запрос пользователя:

$ARGUMENTS
```

Local skills are stored in ChiselCode Home: built-in - in `skills/bundled/`, custom - in `skills/user/`. On Windows, the ChiselCode Home is `%LOCALAPPDATA%\ChiselCode`; on macOS/Linux - `$XDG_DATA_HOME/chiselcode` or `~/.local/share/chiselcode`. When updating, the application replaces only the built-in skills and does not affect `skills/user/`. Project catalogs are no longer sources of skills. Old custom skills are safely copied to `skills/user/` when first detected; the original files are preserved. Built-in skill names are reserved: a conflicting custom skill is ignored with diagnostics.

Built-in commands (`/settings`, etc.) cannot be overridden. `user-invocable: false` separately disables the `/имя` call, but leaves automatic loading by the agent; `disable-model-invocation: true` separately hides the skill from the agent, but leaves a manual command. From 0.6.33 onwards, the built-in `/skill-creator`, `/code-review` and `/extension-creator` are available manually and according to the appropriate task. The latter creates ready-made disabled [interface extensions](ui-mods.md) through `create_extension`. To create it, just ask the agent to create a skill or send `/skill-creator <задача>`. Changes to built-in skills are listed in the [story 0.6.33](../CHANGELOG.md#0633---2026-10-16).

The instructions for the `skill-creator` itself are written in English. He must create new skills in the user’s language: `description`, text of instructions, examples and explanations. Explicitly specifying another language takes precedence; When changing an existing skill, its language is retained unless a translation is requested. Folder names remain Latin slug, YAML fields, commands and API are not translated.

[Real OpenTUI frame: automatic loading and `/skill-creator`](assets/skill-creator/skill-creator.png).

`/skill-creator` creates and modifies user skills through `create_skill`, which itself limits entries to the `skills/user/` directory and does not accept absolute paths. In CLI 0.6.42 the agent reads text files inside the skill through `load_skill({name, path})`; reading is limited to UTF-8 files up to 64 KiB and does not execute scripts. The regular `read_file` is still limited by the project.

In OpenTUI, if you send `/имя` for a local skill with `disable-model-invocation: true`, the agent can read that skill's file through `load_skill({name, path})` in the current request. For example, after `/explain-api опиши контракт` it can request `load_skill({name: "explain-api", path: "references/guide.md"})`. For the next request, send the command again.

Library operations use the boundaries of a specific skill and do not open ChiselCode Home as a project. `load_skill` keeps checks for relative paths, symlink, file type and size; creation and update go through a common editing engine with atomic recording and conflict checking. The prohibition on access of project file tools to service data does not carry over to these operations.

<a name="библиотека-skills"></a>

## Library `/skills`

The chat shows the loading of `load_skill` in a separate line **“Skills”**: names in reading order, success or error. The disclosure shows the description and source of the snapshot; the full text of instructions remains in the tool's history, and reading is not marked as application. These calls are not included in the [“Agent Action” counters](agent-actions.md#skills).

The library shows all correct local skills and connected MCP skills. To make an explicit selection, open `/skills` or press Ctrl+S; the current draft of the task will be saved: the popup shows the search, list and details of the selected skill. A small terminal uses a compact list. `Enter` appends `/имя` to the message and returns focus to the editor, saving the draft task. Send a message to use the skill once. The choice itself does not trigger or reinforce anything. Skills with `user-invocable: false` are viewable, but not manually callable.

- `↑/↓`, `PageUp/PageDown` — select a skill; title and description are included in the search, text insertion is supported.
- “Instructions” in actions - open full text; `Esc` — return to the list or close the window. You can select with the mouse and close the window by clicking outside it.
- “Create” - prepare creation via `/skill-creator`; "Change" - prepare a change to the user skill with its current `SKILL.md`, including call settings. Changes are made after sending a message and the usual confirmation of the entry.
- Tab brings focus to the subsection strip; ←/→ select “Library / Pin”. Here `Enter` pins or unpins instructions for each next message in the current open tab (`*` is pinned). This is an additional mode for permanent rules. The pin is not restored after closing the tab or restarting the application; previously sent instructions remain in history.

<a name="поиск-навыков-агентом"></a>

## Agent skill search

The initial block `<available_skills>` occupies up to 8 KiB after shielding. Built-in skills come first. If there are other entries, the block prompts to call `search_skills`. The search returns up to 12 results with short descriptions and, if there is a continuation, `nextOffset` for the next page. The fields `query` and `offset` can be omitted to get the beginning of the directory.

Search and automatic download take into account `disable-model-invocation`. The value `user-invocable: false` controls manual calling only. [Catalog contract](architecture/skill-catalog.md).

<a name="навыки-из-mcp"></a>

## Skills from MCP

1. Connect a trusted server with support [Skills over MCP](mcp.md#how-the-server-publishes-skills). For the example below, give the server ID `github`. The server must publish skill `review`.
2. Open `/skills` or press Ctrl+S. Find `github:review` in the general catalog. The details indicate the source MCP, and the Instructions action opens the verified text from the server.
3. Press Enter on the skill to add the command to the draft. You can also dial it directly, for example `/github:review PR 42`. Dispatch applies the instructions to the current task, and the argument `PR 42` is substituted into `$ARGUMENTS` or appended to the end of the instructions.

Entering `/` also starts a command search for available MCP servers in the selected project. When changing the catalog, select "Update Catalog" in `/skills`. Disabled, disconnected and untrusted servers do not offer skills. The skill with `user-invocable: false` remains available for viewing.

MCP skill is used by explicit command. Agent auto-selection, pinning, and editing are local library related. During a call, the agent can read a text help file via `load_skill({name: "github:review", path: "references/checklist.md"})`. ChiselCode checks the file against the manifest and requests it from the same server. [Trust and permissions](security.md#mcp).

<a name="настройки--инструменты--навыки"></a>

## Settings → Tools → Skills

In 0.6.34 the library is built into the settings. The search, list, description and source of the selected skill are in the same section. On the narrow screen, details are available through the Instructions action. There is no separate window on top of Settings; `/skills` and Ctrl+S from the chat save the usual popup.

Tab/Shift+Tab bypass subsections, search, list and actions inside Settings. ←/→ change the library and assignment on the strip; in actions - select an operation. "Update Catalog" rereads skills. Enter or Space performs the selected action. On the small screen, all operations are available in the “Actions: …” line. Esc closes instructions first; the next Esc closes Settings on a wide screen or returns to sections on a narrow screen. The pin is applied immediately to the conversation from which you opened the settings, without sending a message. Selecting a skill for a task, creating and editing first completes the autosave of the remaining forms, then closes Settings and prepares a draft. A write error saves the input and blocks the transition until a successful retry.

[Library frames and fixings](contributors/reports/settings-tools.md#opentui-frames).

<a name="добавить-пользовательский-навык"></a>

## Add a custom skill

<a name="установить-по-ссылке-или-команде"></a>

### Install via link or command

In [CLI 0.6.42](contributors/reports/release-0.6.42.md) you can ask the agent to install the skill directly in the conversation:

```text
Установи навык: npx skills add https://github.com/msmps/opentui-skill --skill opentui
```

The agent passes the string to the built-in `install_skill` as a description of the source. ChiselCode does not run `npx`, npm packages, skill scripts, or installing skill dependencies. Public GitHub repositories are supported (`owner/repo`, HTTPS link, `tree` to a folder, `blob`/raw to `SKILL.md`) and direct HTTPS links to a separate `SKILL.md`. The entire selected skill is downloaded for GitHub: instructions, help files, scripts and assets; a separate link to Markdown saves only `SKILL.md` itself.

If there are several skills, `inspect_skills` shows the paths and source commit. The agent selects the user-specified skill; if the choice is unclear, clarifies it. The missing name is not replaced with a similar one. In 0.6.42, the same names in different folders require the full path. Starting with 0.6.43, normal selection by name prioritizes the standard `skills/<имя>` over plugin packaging; full path selects a specific option. If there is no standard option and there are several matches, the agent receives only suitable commit paths and refines the choice. The installation directory is always `skills/user/` in ChiselCode Home, including with `-g`; `--agent` only accepts `chiselcode`. Arbitrary shell commands, archives, local folders, other Git hosting sites, private repositories, and unknown parameters are not currently supported. For a branch with a slash, use `owner/repo`, the full skill path in `skill`, and the commit SHA in `revision`.

Starting with 0.6.43, the optional `revision` is skipped or passed as `null` until the user specifies a specific SHA or `inspect_skills` returns it. The client defines the commit itself and returns the real `revision` as a result. The 40-zero stub is rejected before contacting GitHub with a prompt to fix the field. The agent must correct the arguments; Changing the link form or tool with the same incorrect SHA does not help. If the user has explicitly pinned a version, the client does not replace it with another one.

Installation is available in Build and requires normal edit library permission; Accept edits does not issue it on its own. Web bans continue to apply. GitHub uploads via `api.github.com` without automatic use of credentials. The failure is not avoided by running another installer. If GitHub returned 403/429, consider the service limitation rather than repeat the installation without changing the conditions. Starting from 0.6.43, the error has been supplemented with a short reason from JSON GitHub API; for the unsuitable `revision`, a field is specified that needs to be corrected.

After success, the skill is immediately available in `/skills`. Search and reading for the model take into account the call parameters from the installed `SKILL.md`. If the library is already open, select Update Catalog. The installation does not lock the skill into the conversation or trigger its instructions. At the next suitable task, the agent will load them itself; It reads help files via `load_skill({name, path: "references/guide.md"})`. Binaries are saved, but this tool only reads UTF-8-text up to 64 KiB.

The existing skill is retained. Reinstalling an identical package confirms its presence; a modified package or local edits cause a conflict. There is no automatic update or rewrite. The GitHub package is linked to the commit and verified blob SHA; the source, commit and SHA-256 of the package are written to the service `.chisel-source.json`. The library name is taken from `SKILL.md`, so it may differ from the folder in the repository. Reserved names, links, unsafe paths, nested skills, and case conflicts are rejected. Limits: 128 files, 1 MiB per file, 8 MiB per package and 64 KiB for `SKILL.md`; stricter user network limits are also maintained.

<a name="создать-вручную"></a>

### Create manually

1. Create a folder `skills/user/explain-api/` inside ChiselCode Home.
2. Save the example above in `SKILL.md` of this folder.
3. Open `/skills` and check that the skill is detected; In an already open library, select “Update Catalog.”
4. Call `/explain-api опиши публичные endpoints` or select a skill in the `/skills` library and complete the task.

To create through the assistant, use `/skill-creator`. Please check the instructions provided before saving. The skill adds instructions, but does not cancel tool confirmation and path checks.

| Field YAML | Purpose |
| --- | --- |
| `name` | Skill and manual command name |
| `description` | When should an agent use a skill? |
| `user-invocable: false` | Disable manual call |
| `disable-model-invocation: true` | Disable automatic agent selection |

YAML header supports comments, quotes and multi-line descriptions. For `user-invocable` and `disable-model-invocation`, use `true` or `false`. Existing values ​​in quotes are also read. If there is a syntax error, duplicate keys, or an incorrect field value, ChiselCode skips the file and displays diagnostics with its path. Correct `SKILL.md` and update the catalog.

See also: [data location](configuration.md), [security](security.md).
