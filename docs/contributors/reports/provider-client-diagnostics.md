<a name="разбор-отказов-провайдера-и-ошибок-инструментов"></a>

# Analysis of provider failures and tool errors

[Materials for participants](../README.md) · [Providers](../../providers.md) · [Stream answers](../../architecture/provider-streams.md) · [Problem solving](../../troubleshooting.md)

Analysis dated October 24, 2026. The original version of ChiselCode is `cf7b612` (`main`, CLI 0.6.39). At the time of this review, the corrections were considered unpublished sources. They later entered [CLI 0.6.40](release-0.6.40.md); The local results below are stored as historical checks until release.

<a name="что-было-предоставлено"></a>

## What was provided

All three JSONs were examined: the complete conversation `f43cbef8-7c31-4bd4-a427-7c768063d22e.json`, the project metadata `project.json`, and the index `index.json`. The complete conversation contains 23 messages, 15 tool call records, four resulting request time records, and the saved edit `index.html`. Of the 15 tools, 11 completed successfully, four with an error. The index contains another diagnostic conversation from October 21, but its messages and results are not in the attachments: it is impossible to restore its progress using the title.

The full conversation profile used `openai-compatible`, model `gpt-6-luna` and gateway `freecodex.fun/v1`. Also attached are screenshots of client errors and two entries in the provider's log with zero counters. Raw HTTP requests, SSE and server failure details are missing. User files, absolute paths and the full text of the conversation are not copied to the repository. Tasks within an attached conversation are treated as evidence of past execution.

<a name="что-произошло"></a>

## What happened

The time below is October 23, 2026, Asia/Yekaterinburg (UTC+5), recalculated from labels JSON.

| Stage | Certificate | Conclusion |
| --- | --- | --- |
| Start, 16:35 | File tools only see the utility HTML; there are no manifestos | The folder doesn't actually contain the application. This is not the provider's fault; the agent could create a project from scratch after the user's instructions |
| Checking the parent folder | `list_dir` receives `Path is outside the project root` | Correct failure on the wrong path of the model; there is no need to expand access for this |
| Starting the command, 16:35:39 | The model transmits simultaneously zero `targetWorktreeId` and `retryOf`; returns `WORKTREE_RECOVERY_REQUIRED` | The call contains a fictitious working copy ID. The log does not prove registry corruption or the need to restore the project |
| Response after the first order | Result `completed`, 47.7 s; agent asks to open source | The response completed technically successfully, but the agent stopped prematurely instead of creating an empty project. The user then explicitly instructed to build from scratch |
| Git check, 16:36:21 | `git_status` returns neighboring directories of the form `../…` | Confirmed context leak outside open folder boundaries via Git tool |
| Second user move | `transport`, 91.3 s: `Provider stream ended without a finish marker` | The driver did not receive `finish_reason`. Without a raw SSE, it is impossible to determine whether there was a network break, a gateway error, or an incorrect terminal format. An unacknowledged response should not run tools |
| Next move, 16:39:14 | `write_file` successfully creates `index.html`, undo and diff saved | The file was actually written; a subsequent model error does not cancel it |
| Checking the created file | `read_file` successful; LSP returns `WEB_TIMEOUT`; Git - `WORKTREE_GIT_ERROR`, exit 128 | These are individual tool errors. The missing first commit explains this Git script at `scope=all`, which is reproduced separately; the presence/absence of `HEAD` specifically in the user folder for JSON has not been proven. The reason for the timeout LSP cannot be determined |
| Continued after checks | `bad_request`, 114 s: `Provider API error (400): 400 data: [DONE]` | HTTP 400 came from API, the body did not explain the refusal. `[DONE]` does not turn the HTTP error into a completed generation |
| Last "continue" at about 16:40:22 | Repeated `bad_request`, 4.9 s, same text | Repeating the same story did not eliminate the persistent failure. Updating the interface or deleting tool results does not prove a fix |

Four tool errors—out of root, invalid working copy, LSP timeout, and Git failure. In the saved history, each `tool_use` corresponds to a `tool_result`; There are no open calls. It doesn't have a mixed message with tool results and custom text. The latter case is verified as an additional serialization defect rather than declared as the cause of this failure.

Zero usage and write-offs in the provider's log do not prove that all previous requests were free. The session stores the actual accumulated counters, and the cost is marked unknown (`unknownCost: true`). There is no context overflow error in the attached log.

<a name="подтверждённые-ошибки-клиента-и-исправления"></a>

## Confirmed client bugs and fixes

<a name="формат-chat-completions"></a>

### Chat Completions Format

Before the change, the driver added `tool_calls: []` to each assistant text response and `tools: []` to non-tooled requests. The attached conversation has a text response with no tool calls, so the first form appeared in subsequent outgoing requests. Strict servers may reject empty arrays; the regular SDK does not remove them by itself. The test through real OpenAI SDK and endpoint with form verification before the fix ended with `bad_request`, after - `turn_complete`.

Now empty fields are omitted. The mixed user block is serialized as all tool results, then the user text. The saved history, ID, names and contents of erroneous tool results do not change. No error data is hidden from the model.

This is a confirmed client compatibility defect, but without the original request body and server cause, it cannot be said that it caused HTTP 400 on this gateway: several earlier calls with this story have already taken place.

<a name="диагностика-http-400"></a>

### Diagnostics HTTP 400

For the body only `data: [DONE]`, the client now explicitly reports: the provider rejected the request, but did not explain the reason. `bad_request` and HTTP 400 are retained. There is no blind replay with another API, deleting tools, or replacing an error with a successful response. Regular API errors retain the same cause. Compatible repeats, when explicitly mentioned as `stream_options`/`include_usage` or `max_completion_tokens`, remain a separate mechanism.

Check `finish_reason` saved. Loosening could perform a trimmed instrument after a break. A full cycle with real runtime and SDK confirms: file write → failure of the next API request → new user message → successful response; the recording is performed exactly once.

<a name="git-и-параметры-shell"></a>

### Git and shell options

`git_status`, all scopes `git_diff` and Git status in the automatically collected system context now use the pathspec of the open project. A separate real Git test before the change showed adjacent files in both tool and system context; after modification they are not passed to the model.

If `HEAD` is missing, `git_diff scope=all` reads staged and unstaged patch separately. No files are added to the index, and no commit is created. Untracked files remain available through `git_status` and `read_file`; an empty diff contains a hint. The real test reproduced the previous failure before the first commit and verified the fix.

The descriptions of `targetWorktreeId` and `retryOf` in the JSON Schema explain to the model that for a normal new command these fields should be omitted. The description does not guarantee the model's obedience. Zero UUID is not converted to the current project, the owner and real working copy checks are saved.

<a name="проверки-и-ограничения"></a>

## Checks and restrictions

The regressions were reproduced on the original `cf7b612`: the OpenAI request form test, the HTTP 400 opaque diagnostic test, reading Git from a subfolder and diff before the first commit failed to be fixed. The system context Git status leak was also reproduced before it was fixed.

Local check on Linux x64, Bun 1.4.4, Node.js 24.19.0:

| Check | Result |
| --- | --- |
| `bun run test:fast` | 434 pass, 0 fail, 44 files |
| Spot kit: `provider-stream-events`, `provider-tool-recovery`, `tools`, `provider-architecture`, `extension-tools-cli` | 86 pass, 0 fail; real SDK, tools, Git and source CLI |
| `bun run typecheck` | Successfully |
| `bun run lint` | Exit 0; the previous 400 warnings and 57 infos were not disabled. In the modified `run-prompt.ts`, three previous non-null assertion warnings remain outside the corrected line |
| `bun run build`, `bun run compile` | Successful; the version of the assemblies remains 0.6.39, this is a check of changed sources, and not the publication of a new release |
| `manifest-cli` for JS CLI | Successful model → tool → model and saved checkpoint |
| `manifest-cli` for a locally installed npm package and compiled CLI | Both formats: successful cycle; `--malformed-stream` - typed failure without performing tools/repetitions, reason saved |
| Running JS CLI and compiled CLI from `--version` | Both return 0.6.39 |
| Documentation | Checked eight modified Markdown files, 107 relative links/anchors, reachability of the report from the table of contents; JSON-examples tested `provider-architecture` |

The first attempt to install a local npm package in offline mode stopped at `ENOTCACHED` when preparing dependencies. After installing the dependencies normally and re-installing the final build from the local tarball, both package checks passed. npm reports the same engine warning for OpenTUI under Node.js 24; launch CLI tested under Bun.

Checks with the live account `freecodex.fun` were not performed: the key and server details were not provided. The cause of the actual flow break and the hidden cause of HTTP 400 remain unknown. Windows/macOS, custom LSP backend and its exact Git configuration have not been tested; Linux regressions are not reported as Windows checks.

Guides updated: [providers](../../providers.md), [custom providers](../../custom-providers.md), [streams](../../architecture/provider-streams.md), [background tasks](../../background-tasks.md), [problem solving](../../troubleshooting.md). In custom providers, the outdated description has been corrected: `includeUsage` is enabled by default, as in the current driver.
