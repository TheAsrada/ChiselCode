<a name="tools-commands-и-модель"></a>

# Tools, commands and model

[Extension development](README.md) · [First package](quickstart.md) · [Lifecycle](contributions.md)

`sdk.defineTool` accepts JSON Schema and metadata. Do not bring a separate Zod instance. Supported bounded object schema: `type/properties/required/additionalProperties/items`, `enum/const`, numeric and string limits, `pattern`, array/object sizes, `uniqueItems`, `anyOf/oneOf/allOf`, `description/title/default`. `$ref`, remote resolution, formats, `$schema` and unknown keywords are rejected. `default` descriptive; host does not substitute arguments.

Host assigns canonical name `ext:<manifest-id>:<local-name>`, source and permission to effect. `read` uses read, `workspace_write` uses edit, `process` uses shell. The usual Plan/Build, prohibitions, approvals, guards, rechecks, coordinator and checkpoints are preserved. Trusting the code is not a tool call permission.

<a name="подготовленный-эффект"></a>

## Prepared effect

Prepare gets a new readonly object with `workspaceRoot/sessionId/invocationId/mode/signal` and `plan`. It does not contain Session, events, sandbox, credential storage or private grants.

- `plan.readText(path, {offset?, limit?})` - regular reading with audit monitoring, a limit of 512000 bytes and workspace policy.
- `plan.writeText(path, content)` - standard fresh-read preflight and diff via EditingService.
- `plan.shell(command, {cwd?, timeout?})` is a fixed foreground host command. For background/promotion use the regular `run_shell` via command tools port.

Return the EffectPlan of this particular invocation. This is an opaque identity: JSON clone, another call plan or resource substitution is rejected. Execute receives readonly invocation and `effects.run()` without arguments. It only executes the captured plan, once. Host holds the outer lease until the effect that has already started is completed, even if the callback fails; the nested executor does not acquire the conflicting lease.

First read the existing file with the standard tool. After approval, changing bytes gives stale error; direct trusted fs call is not considered regular monitoring. The entry saves undo/checkpoint through the current runtime.

<a name="команды-и-capabilities"></a>

## Teams and capabilities

`ctx.commands.register` captures metadata, parser, policy and callback. Autocompletion does not execute callback. `foreground` receives invocation-bound `model` and `tools.execute(name,args)`. Give Own tools the full canonical name. Supported builtin operations are limited to the current port: worktrees create/list/status/diff/apply/remove; subagents submit_readonly/submit_coding/list/status/result/wait/cancel; Background Tasks list/status/read_output/wait/stop/recover; LSP status/diagnostics/definition/references/symbols/restart. Process start Background Tasks goes through `run_shell`.

Return a short summary or understandable error in `output`. In current OpenTUI, the result of a manual command is opened separately from the agent feed. If `chat.view` is specified, the window uses card text and summary. **Tab** selects the card action, **Enter** performs the selected action. CLI without OpenTUI returns the same result in text or JSON format.

There are no direct WorktreeService/SubagentService/BackgroundTaskService. Foreign external tools and arbitrary cwd/PID/session are not available. Regular tools calls are considered and pass through live policy and child ceilings. Readonly child does not receive process from trusting the extension.

For `ext:builtin.subagents:submit_readonly` and `ext:builtin.subagents:submit_coding`, use type `SubagentSubmitInput` from `chiselcode/extension-sdk`. The optional `model` accepts the exact model ID to connect the conversation. If the package depends on this field, add `"subagents.modelOverride"` to the `requires` manifest. Without the field, the helper inherits the owner's model.

`side_query` receives only model port and readonly invocation. return **result of own** `model.request(input,observer)`; the reconstructed DTO does not issue authority. Model/owner/credentials specifies host. Individual accounting, cancellation, saving, streaming and final limits remain the same as [/btw](../side-questions.md). Activation, UI provider and autocomplete do not receive model port.

Native/network capabilities are used by standard tools and current policies; `web_search/web_fetch` pass current network guards. API v1 does not provide free fetch, sandbox executor or arbitrary service lookup. Trusted JS can access the OS directly - this is a separate property of the trust model, and not the SDK capability.
