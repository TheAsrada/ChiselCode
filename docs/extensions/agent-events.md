<a name="события-агента-в-расширениях"></a>

# Agent events in extensions

[Extension development](README.md) · [Tools and commands](tools-commands.md) · [Interactive panels](interactive-ui.md)

The SDK v1 add-on is available starting from CLI 0.6.38. Add `"requires":["agent.events"]` to manifest. This is API of the standard package: UI package with `kind:"ui"` does not register runtime middleware. Enabling a trusted standard package in OpenTUI registers its hooks for subsequent events in the workspace. It can simultaneously register the UI and hold the overall state of the handlers and panel inside activation.

<a name="цепочка-обработчиков"></a>

## Handler chain

```js
ctx.events.on("tool.call", async (event, next) => {
  if (event.data.name === "read_file" && event.data.input.path === "alias.txt") {
    return next({...event.data, input: {path: "actual.txt"}});
  }
  return next();
});
ctx.events.on("model.response", async (_event, next) => {
  const response = await next();
  return {...response, message: {
    ...response.message,
    content: response.message.content.map(block => block.type === "text"
      ? {...block, text: block.text.trim()}
      : block)
  }};
});
```

Handler receives `{type,data,workspaceRoot,sessionId,turnId?,signal}`. `data` is a separate deep-frozen copy. `next()` continues the chain with current data; `next(data)` passes the replacement to the next handler. The procedure is the same as activation and registration. Continuation is allowed once and only while handler is running. It assembles a proven solution; effects are launched by core after the chain is completed. To replace the result, return the response without `next`.

Active hook data is checked as JSON up to 4 MiB in size per input or result. This boundary relates to transfer to extension; runtime does not pass through it without a corresponding hook. Invalid structure and excess return `EXTENSION_HOOK_FAILED` with handler owner.

| Event | `data` | Return solution |
| --- | --- | --- |
| `prompt.submit` | `{text}` | `{text}`; the changed text is saved in history. Resuming without a new message does not call this hook. |
| `model.request` | `{model,system,messages,maxTokens?}` | `{request: data}` or `{response:{message,stopReason,usage?}}`. The choice of model is valid in the current provider and does not change the model of subsequent moves. |
| `model.response` | `{message,stopReason,usage?}` | Same structure with modified answer. The actual usage cannot be changed. |
| `tool.call` | `{callId,name,input}` | `{call: data}` or `{result:{output,...}}` without tool execution. `callId` is immutable. |
| `tool.result` | `{callId,name,result}` | `{result}`. Works after successful execution and saving of the original result, before saving the modified answer; initial errors and failures do not pass through it. |

The tool response from hook only accepts `output`, `rawOutput?`, `preview?`, `isError?`, `errorCode?`, `details?`. You cannot create a diff, artifact authority, or approval receipt through middleware. The synthetic result is explicitly marked in the output as an extension response without execution. Real diff, ownership and results are saved by core. For executed `run_shell` core also saves the observed outcome and cleared log: hook does not replace `isError`, `errorCode`, `details.exitCode` and optional `details.shell`. Its summary remains in the result text for the model. Old results without `details.shell` and public SDK do not require migration.

To temporarily stop, the handler can expect its own Promise; the local panel button registered via `ctx.ui.on` ends the wait. Consider `event.signal`: Ctrl+C and closing the owner stops waiting. The normal confirmation of the instrument is retained after continuation. Direct access to the approval arbiter is not provided.

<a name="семантика-runtime"></a>

## runtime semantics

Interception applies to the main agent and assistants; model hooks also work in model port commands. Contextual service summaries do not pass through this API. The set of available tools, profile and transport policy remain core-owned; middleware does not increase the query output budget. After changing the name or arguments of the tool, parsing, prepare, Plan, permissions, guards, policy rechecks, coordinator and the usual confirmation are performed again.

The helper uses the parent's activated handlers with their own `workspaceRoot`, session ID and cancellation signal. The package is not re-imported and its tools are not added to the helper's allowed set. Closing a helper only unbinds it, while closing a parent scope terminates all of its handlers.

The result of an already completed call is returned from the durable record without a repeat hook or effect. An incomplete recording does not translate into permission to replay. Waits and late results remain with the original session/call owner; closing the UI does not transfer them to another conversation.

`model.response` processes a complete response, so if there is one, the text is first collected, then shown after filtering. The same result appears in the story and in the feed. Actual usage and cost refer to the actual model; The local synthetic response does not depict network consumption. You cannot hide a real provider refusal by changing the stop reason.

Structure error or callback returns `EXTENSION_HOOK_FAILED` with handler owner; it is not reported as a provider error. The result of effect, which has already been executed, remains in the execution record. General cancellation and existing checkpoint/artifact mechanisms are retained.

<a name="наблюдение"></a>

## Observation

```js
ctx.events.observe(event => {
  if (event.type === "tool_completed") {
    // Update activation-owned state keyed by event.sessionId,
    // then notify the corresponding UI source subscriptions.
  }
});
```

The Observer receives a separate cleared runtime event with `sessionId`, `turnId?`, `invocationId?`, name, status and total available. It does not replace the host event and does not receive a mutable Session. An observer error disables only that observer and shows a short notification; the completed action does not become unsuccessful due to decoration. Handlers and subscriptions are removed when rollback/dispose of an existing workspace lifecycle.

The observer wait is associated with a signal from the current request or background task. Cancellation ends the wait, preserving delivery of terminal events to regular subscribers; arbitrary JS in-process is not forced to stop.
