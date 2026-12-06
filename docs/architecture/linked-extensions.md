<a name="внутренние-расширения-и-запросы-модели"></a>

# Internal extensions and model queries

[Architecture Map](../architecture.md) [Public SDK](../extensions/README.md) [Checks](../contributors/feature-checks.md#internal-linked-extensions)

This page describes software-enabled built-in extensions. External packages have their own [public download contract](external-extensions.md).

P0 foundation, P1.1 tool contributions, and P1.2 command contributions provide a small **internal** API `src/extensions/index.ts` for trusted definitions passed programmatically. `ExtensionHost` activates them sequentially in the canonical workspace root area. OpenTUI can end the lifetime of an individual owner and then reactivate the built-in capability. [Availability of sections and lifecycle](extension-settings.md#opentui-settings-sections). TUI application owns one host, opens the scope of the selected project already on the welcome screen and reuses it between prompts/commands/tabs. One-shot `runPrompt` owns its host and closes it in `finally`, including errors before runtime; internal borrowed host/scope does not close after prompt. Canceling a tab does not cancel shared activation and lifetime service. Shutdown first prohibits new runs, cancels and waits for current ones, then closes scopes and other application resources, continuing with cleanup after individual errors.

Concurrent open of one root shares pending activation. Symlink/relative aliases use the same scope; nested workspace roots remain independent, even if the WorkspaceCoordinator combines them for locks. Scope is published only after successful activation of the entire list. In case of an error, partial registrations are deleted and the accounted resources of the current extension are closed, then the previous ones. Failed open allows a retry; late activation result after shutdown is not published. Host can only rollback tracked registrations/resources, not arbitrary filesystem/network effects extensions. Cleanup goes in reverse order, is executed once and saves the attribution of errors along with the primary cause.

`createServiceToken<T>(diagnosticId)` binds the compile time contract; runtime identity is a unique Symbol, not a string. Consumers use the same exported token object. ServiceRegistry has a required get, optional lookup and a small child registry with parent lookup: duplicate/shadow are prohibited, child does not own parent services, closed parent makes lookup an error. Registration does not mean ownership of the object: extension explicitly calls `ctx.add(disposable)` immediately after creating the resource. Services/guards/context providers/tools/commands registrations are taken into account automatically; all registration methods are closed after activation. Core receives specific ports, not a general DI container.

Two guards - only veto. `tool.afterPrepare` is executed after release prepare read lease, before policy/approval; `tool.beforeExecute` - after successful permission/approval, before running checkpoint, tool_started and execution lease. Order - activation order, then registration order; The first deny/error/cancel stops the pipeline. A non-empty pipeline receives a separate deep-frozen snapshot canonical input, source/effect, preview, command/diffs/resources/network metadata and operation identity. It does not have handler, plan.data, Session, credentials or execution capabilities. An empty pipeline does not create a snapshot. `continue` does not issue permission; Plan, approval, live revocation, MCP fingerprint, network capabilities and stale checks are saved after callbacks/waiting for lease. Deny/error go through the usual sanitization → artifact/result → terminal checkpoint → tool_failed, without the false tool_started/workspace_changed. Codes: `EXTENSION_HOOK_DENIED`, `EXTENSION_HOOK_FAILED`; cancel uses `CANCELLED`.

Context providers return only reference text. Identity is `(extensionId, providerId)`, the collection order is the same, one immutable snapshot per call. Before each actual attempt of the main model request, including recovery/overflow retry, fresh contributions are collected. Renderer escapes source metadata separately from content, adds attribution/reference framing and applies the existing redactor. The Core rule does not give the given instruction/permission authority; XML framing in itself does not protect against prompt injection.

ContextManager adds one regular **user** message before `assembleMessages(session)`. This is a request-only projection, not a new durable user request and not system/native guidance. One projection uses exact countTokens, local requestTokens, frame.messages, streamChat, projected compaction, refresh and emergency compaction. Refresh does not call providers again; the next request does not accumulate old contributions. Summarizer receives only durable history/current request, without the original extension context. Session schema, transcript and summary are not expanded. If it is impossible to meet the budget, `CONTEXT_BUDGET_EXCEEDED` is returned with source attribution, without silent truncation of user conditions. Internal limits: **32 KiB UTF-8 for contribution and 128 KiB for collection together with framing**, before/after redaction; exceed/unexpected error gives `EXTENSION_CONTEXT_FAILED` to model request. `undefined` and empty text are skipped.

Callbacks guards/context check signal before/after the call and use abortable waiting with removing the listener and processing late reject. This overrides the wait, not arbitrary JavaScript. Workspace services are generic and are themselves responsible for the concurrency of methods; snapshots/session/operation signals of individual runs do not share a mutable state. RuntimeEventBus remains awaited observer/recorder: listeners do not return decisions and do not change approved input. Guards do not create events for every callback or token delta.

Example linked extension (connected programmatically in composition, without searching for files):

```ts
import { z } from "zod";
import { createServiceToken, defineTool, type ChiselExtension } from "./extensions/index.js";

export const counter = createServiceToken<{ count: number }>("example/counter");
export const example: ChiselExtension = {
  id: "example",
  activate(ctx) {
    const service = { count: 0, dispose() { this.count = 0; } };
    ctx.add(service);
    ctx.services.provide(counter, service);
    const shared = ctx.services.get(counter);
    ctx.contextProviders.register({
      id: "state",
      collect: () => ({ text: `Workspace count: ${shared.count}` }),
    });
    ctx.tools.register(defineTool(
      { name: "state", description: "Read the workspace counter", effect: "read",
        permission: "read", parallelSafe: true, workspaceAccess: "none" },
      z.object({}).strict(),
      async () => ({ data: undefined, preview: "Read workspace counter", resources: [] }),
      async (invocation) => {
        invocation.signal?.throwIfAborted();
        return { output: `Workspace count: ${shared.count}` };
      },
    ));
    ctx.commands.register({
      name: "example-state",
      description: "Show the workspace counter",
      usage: "/example-state",
      parse(args) {
        if (args) throw new Error("This command takes no arguments.");
      },
      execute(invocation) {
        return invocation.tools.execute("ext:example:state", {});
      },
    });
    ctx.guards.afterPrepare(({ tool }) => tool.effect === "external_destructive"
      ? { action: "deny", reason: "External destructive actions disabled." }
      : { action: "continue" });
  },
};
```

**Tool contributions P1.1:** `ctx.tools.register` is only available inside activation and does not return unregister/execution capabilities. `defineTool` matches Zod schema, parse and prepared data with the usual ToolHandler. Core checks local name, description, object JSON schema (draft-07/2020-12), effect, permission metadata, parallelSafe, workspaceAccess and final positive timeout/output limits. Read effects cannot request workspace write access. Caller does not pass source/guidance/MCP permission hooks; MCP approval metadata from prepare is rejected to policy. Metadata/schema are copied and deep-freeze, callable references are fixed with their `this`; shared service state is not copied.

Local `state` from the example becomes **`ext:example:state`**; The owner ID is saved literally, including `/`, `.`, uppercase and `_`. Canonical name is used in session, fingerprint and approvals; ProviderToolNames gives wire alias `ext_…_<hash>` up to 64 ASCII characters long and returns the canonical name of the executor. Source - `{ type: "extension", extensionId: "example", originalName: "state" }`. Core assigns `details.extension = { id, tool }` to results/errors, not trusting owner from handler result. Attribution is saved as additive in session v3, visible in approvals and live/replay `[extension] example · state`; old sessions remain readable. Handlers/services are not serialized, persisted source does not restore missing executable tool.

Workspace contributions remain staged until the entire activation is completed. Host tracks their registration cleanup, sealing, rollback and lifetime along with other resources. `attachExtensionTools(scope, catalog)` atomically binds a complete sealed provider snapshot to a single prompt catalog** **. `replaceProvider` checks internal duplicates, requested/handler names and foreign registrations before synchronous publication; the error does not change the old snapshot/selection. Conflicts are rejected regardless of the attachment order, including subsequent MCP refresh. Binding is removed in finally even with setup failure; its dispose does not close the borrowed workspace/services and bindings of other prompts. Simultaneous attachment to one catalog does not replace someone else's binding.

Execution remains `ToolScheduler → ToolExecutor`: mode check, parse, prepare for read lease, afterPrepare, policy/approval without lock, beforeExecute, running checkpoint, execution lease/core rechecks, execute, sanitize/normalize/artifacts. `prepare` does not perform mutations; callbacks receive the current invocation context and use the EditingService, sandbox, and issued networkAuthorization to take appropriate actions. `permission` - metadata, not enforced capability: PermissionPolicy makes decisions on effect and command/network/settings. Plan allows read/external_read; Bypass/acceptEdits do not override Plan or guards. Empty diffs/resources extension writes do not prove a no-op and do not bypass the policy; native editing no-op saved. Trusted guidance explicitly excludes extensions.

Lifetime workspace is combined with caller signal along the entire execution path, including approval and explicit scheduler signal. Adapter does not start prepare/execute after scope is closed. Timeout/cancel cooperative: mutation lease is released only after the callback is completed, revision is also noted in case of partial error/cancellation. Canceling one prompt does not close the shared workspace. A normal owner first cancels/wait runs, then closes host/services. Outputs/rawOutput/previews/errors use existing redactors and ToolResultStore; a large result is read through the usual read_tool_result.

**Built-in consumer:** production CLI/TUI clearly use `defaultExtensions()` with `builtin.project`. `ext:builtin.project:manifest` reads only root `package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`, without recursive discovery, scripts, process/network and instruction authority. Schema - `z.object({}).strict()`: unknown path/command fields are rejected. Data is read again in execute, limit **512000 bytes per file**, paths/symlinks/ignore revalidated via WorkspacePolicy; ignored and missing are skipped, IO/oversize/outside-root errors are returned honestly. Read updates EditingService observations. There is limited in-process TOCTOU protection based on general path rules, not OS filesystem sandbox.

The universal `new ExtensionHost([])` remains empty. Explicit borrowed host/scope respects its own definitions; TUI does not re-add built-ins to runPrompt. Explicit `{ extensions: [...] }` specifies an exact linked list; `defaultExtensions([example])` explicitly combines consumer with custom definitions. Duplicate IDs are not ignored. Ordinary application composition uses [external loader/SDK](external-extensions.md); local installed versions are managed by [package service](extension-packages.md). Full Settings → Extensions and hot reload are missing.

**Command contributions P1.2:** `ctx.commands.register` registers slash head during activation and is automatically tracked by the same frames, sealing and reverse rollback. A name without `/` corresponds to `^[a-z][a-z0-9-]{0,63}$`; description — non-empty plain text up to **240 characters**, optional usage — up to **160 characters**, without terminal controls and line breaks. Core copies metadata, fixes callable references with the original `this` and forms identity `{ type: "extension", extensionId, name }`. After activation/dispose registration is closed; the saved adapter does not execute the closed scope. Slash `/example-state` is not a model tool or wire alias; the called tool saves `ext:example:state` and its own source.

One projection combines complete core descriptors (including `/resume` and `/clear`), a fresh list of user-invocable skills and sealed extension commands. It is used by resolution, autocomplete and typo hints. Built-in collision is rejected with registration, extension duplicates - with rollback activation. Skill collision atomically rejects the entire extension command layer, leaving built-ins/skills available and shared services/tools alive. Skills are reread after activation and before queued dispatch; the captured owner is not redirected to the new skill/extension. Opening another root later does not replace the projection of the current screen. Parser is case-sensitive, separates head by whitespace, trims only edges of args, does not interpret quotes/backslashes as shell. Unknown slash is not sent to the model.

Renderer only executes core UI commands; extension callback is fired once application dispatch after parse. Autocomplete inserts the text but does not call the callback. Commands and prompts use the same `TuiTabExecution` queue: root, controller generation, mode, approval mode and owner are captured on submit. The first command operation on the main one creates a regular conversation/session without model adapter, API key or chat request; menu and `/cwd` without arguments do not create it and do not wait for an incomplete activation. Extension dispatch is waiting for the current scope. The queue does not carry over operations after a generation/root change; a later home operation does not change the currently selected tab. Ctrl+C cancels active operation, queue and waiting scope of the current tab; neighboring tabs, shared activation and workspace services continue to work.

Invocation contains only readonly workspace/session/invocation IDs, mode, approvalMode, combined signal and `tools.execute(canonicalName, input)`. The necessary services are closed upon activation. Session allocation uses existing provider/model metadata and regular createSession; The local command works before setting profiles, does not create a profile in config and does not request credentials. Compatible Session default IDs are preserved; The model for the next agent prompt is configured in the usual way. `src/app/tool-runtime.ts` collects the same Local/Skill/Web/MCP/extension catalog, ApprovalGate, scheduler/executor, redactors, checkpoints and artifacts for prompt and command paths; listing commands does not start MCP processes. Command tool calls pass Plan, explicit deny, guards, approval, stale/revocation/network checks. Effect defines policy; permission metadata and command owner do not grant permissions. Port is closed after callback; unfinished core tools must be awaited until the conversation/binding is released. Cancellation callbacks cooperative, without forcing JS to stop or early release mutation lease.

Command feedback is sanitized and normalized by the existing ToolResultStore; The already normalized tool artifact is not copied. Denied/cancelled/pending tool result saves the status/errorCode, callback does not turn it into success. Core assigns `details.command = { name, extensionId }`; real tool events save tool attribution, pure feedback does not generate fake tool events. UI feedback is not automatically recorded in user/system/model history. Verified command representations are stored separately in `Session.chatPresentations` with a position in history and restored without repeated callback or query to the model. Tool invocation records, observations, diffs and artifacts are saved in the regular session v3; completed callbacks/mutations are not replayed. Lonely tool_result messages without tool_use are not created. The original contract P1.2 describes the registration and execution of commands; built-in commands and styling use the same ports.

**Trust model:** extensions run in a process and have process rights. Readonly API, tokens and snapshots help avoid errors, but do not isolate the code: the extension can directly import filesystem/process/network, read the environment or block the event loop. Credentials are not automatically issued in the ExtensionContext; service token is not a security capability. The permissions/guards guarantees apply to the core execution path, not to arbitrary JS side effects.

**Storage/next loader:** existing `chiselHomeDir()` platform/XDG rules, `globalConfigPath()` and project `.chiselrc` are saved. P0 does not create extension directory/config/manifest and does not load user JS. The future installation root is naturally located under `join(chiselHomeDir(), "extensions")`; the exact layout is determined by the loader. Loader must validate metadata/API/integrity and get trust of a specific version/content **before import()**, since top-level code is executed during import. Checking the exported definition after the import does not replace this. Project requirements do not give trust and do not download/execute the code automatically; install scripts/dependencies are also included in trust. npm/GitHub/marketplace adapters later pass definitions to the same host, without creating a second runtime. Native modules require a separate Bun/OS compatibility check. Manifest permissions without isolation do not protect against direct process calls; future sandbox requires RPC/limited SDK, arbitrary service objects are not transferred through it automatically.

LSP already uses workspace service, tools, commands and context provider through these ports. Worktrees use separate workspace scopes and core repository service. Helpers run separate runtimes with explicit dependencies; tasks with changes receive their own workspace scope. Memory and jobs are not yet available: workspace services are provided for them, and context provider for memory. Tool and command contributions are available; displaying results uses the common chat port. The existing local tools, MCP, Web and provider drivers are not migrated to extensions.

<a name="отображение-в-чате"></a>

## Display in chat

OpenTUI and `load_skill` actions use a common structured projection across invocation IDs with the same replay. Expanding and reading the results is specific to the owner of the conversation and does not invoke the model. [Solution, boundaries and limits](tool-actions.md).

The extension registers the formatter via `ctx.chat.register`, the tool or command selects it via `chat`. OpenTUI uses this data in a ribbon for agent tools and in a separate window for manual commands. The formatter does not change the tool's output or the model context. The owner and revision determine which agent card to update upon flow and session recovery. [Extension mapping contract](extension-chat.md).

<a name="запросы-модели-и-побочные-вопросы"></a>

## Model queries and side questions

`builtin.btw` is included in the explicit `defaultExtensions([], { configPath })`. `/btw <вопрос>` - command contribution with immutable `executionPolicy: "side_query"`; default policy remains `foreground`. Lane is determined by the metadata contribution, not the name in the renderer. `ExtensionHost([])` remains empty, /help is not returned.

Invocation-bound `model.request({ text, context: "conversation" | "none", limits? }, observer?)` issues one text completion for the selected model. Core assigns owner/operation/session/root/generation, commits profile/model/endpoint and history synchronously on submit. Side invocation has model port and immutable identities, without `tools`. Foreground invocation saves the tools port and additionally receives a lazy model port: local commands still do not require a bootstrap key or provider. The saved port after closing the invocation rejects new calls to the network; started, not even awaited callback, calls tracked and awaited core.

`src/app/model-runtime.ts` is used prompt and command paths for existing profile/catalog/credential/driver/enterprise transport resolution. Secrets remain core-only. `ModelRequestService` does not create an AgentRuntime, MCP binding, scheduler or workspace lease for the network; tools are empty. Tool-use/refusal/empty or incomplete protocol response receives terminal failure and stores partial. Project constraints takes the usual core bootstrap; history reference projection does not read new sources and does not update LSP/MCP. Budget includes core rules, project constraints and the original question; they are not trimmed for the sake of the story.

`ConversationSourceBridge` receives a narrow snapshot accessor of a real live Session owner. Until the first checkpoint, it saves the accepted user prompt and waits for a single session allocation. Projection contains summary, completed messages/tool ​​groups and a mark of the operation in progress; partial streaming, orphan tool results, future queued prompts and past side answers are excluded. Capture no longer changes from foreground completion. Side context does not call live ContextManager/compaction/model summarizer and does not change stable main-history fingerprint.

Core owns concurrency (1/conversation, 4/application), deadline 120 s from submit, question 8 KiB, snapshot 64 KiB, input 16,000 estimated tokens, output 2048 tokens / 64 KiB. Known model limits further reduce cap; the unknown window is not invented. Smaller limits are allowed, larger limits are clamped. Transport SDK retries/compatibility retries are disabled for this purpose: core allows a maximum of three HTTP completion attempts only after explicit 429/5xx before text delta. There are no repetitions after text/unknown outcome/terminal success. Setup/counting/backoff/persistence are included in the deadline; a small part of the same deadline is reserved by terminal checkpoint.

Side events do not get into main RuntimeEventBus/recorder. Streaming sanitizer uses bounded holdback, including known credentials, split-delta secrets and terminal controls. Accounting takes only observed provider usage, separately notes unknown/partial, and calculates the price using captured definition/model. Side spend is included in conversation total, but not in occupied main context, request duration or tool counters. Late usage only updates the original operation ledger idempotently, without the later UI text.

Session schemaVersion remains 3: optional typed `sideQueries`, `sideQuerySpend`, `mainSpend`. `ProjectSessionStore.save` under existing index lock reads the latest side metadata/accounting; `patchSideQuery` under the same lock changes only one operation record and derived accounting. This is a merge of the last fields, not a mutex over two outdated whole snapshots. Main messages/runtime/preferences/diffs and side answers are saved in any checkpoint order. The last 50 terminal text records plus active are saved; compact per-operation spend entries preserve aggregate and idempotence after removing old text. A full copy of the capture is not saved: only provenance/ranges/estimates. Resume owner boundary marks pending records interrupted without model replay/auto-open.

TUI foreground queue and side operations belong to conversation, but have different abort/owner resources. Side finally does not touch activeRun, approval resolver or queue. Shutdown fences/aborts/awaits both ways to host cleanup. Separate floating view - core presentation, not extension UI slots. Trusted in-process JS is not sandbox; cancellation provider/callback cooperative, API does not promise to force completion of arbitrary JS.

<a name="провайдеры-приложения"></a>

## Application providers

The optional `ChiselExtension.providers` is registered in the directory prior to workspace activation. This is an internal linked contract; definition, adapter factory and connection port belong to the extension. The standard `builtin.chatgpt` uses it for subscription and adds limits through a regular conversation UI contribution. [Contract and decision made](chatgpt.md).
