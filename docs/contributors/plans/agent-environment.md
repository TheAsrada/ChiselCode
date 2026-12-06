<a name="короткий-план-контекст-агента-и-markdown"></a>

# Short Plan: Agent Context and Markdown

[Materials for participants](../README.md) · [General launch and project plan](project-startup.md) · [Runtime](../../architecture/runtime.md) · [Model selection](../../architecture/model-selection.md)

Status: original plan as of October 29, 2026. Query identity, ephemeral UI snapshot and Markdown migrations first released in CLI 0.6.44; [contracts](../../architecture/project-startup.md#request-context-and-markdown) and [release checks](../reports/release-0.6.44.md) are described separately. Below is a plan that complements the [general launch document](project-startup.md).

<a name="1-два-контракта-контекста"></a>

## 1. Two context contracts

| Contract | Fields | Source |
| --- | --- | --- |
| `RuntimeIdentity` | Name and VERSION, client type, model/provider/profile of the current request, captured by Plan/Build and approval mode, cwd | The running process and captured configuration of the actual request being sent. |
| `UiSnapshot` | `observedAt`, visibility of your conversation, route and focus target, choice of model for the next request | Application-owned port OpenTUI, associated with the owner of the request. In headless - `available: false`. |

The identity of the request is unchangeable during its execution. Changing the model in the UI affects the following task; if the choice is different, the two values ​​are called separately. `update.log`, session index and other executable are not used to determine the facts of a running process.

The UI snapshot reports the state at the time of observation. When switching to another tab, it transmits only `ownerVisible: false`, without its ID, project, text and draft. The focus may be unknown; the active OS window and global keyboard events are not observed. OpenTUI is clearly designated as a terminal interface, without DOM.

The project binding uses the WorkspaceRef after the general permission is implemented. Before this, the actual cwd of the existing runtime is transferred, without a new assertion that the project has already passed WorkspaceAdmission.

<a name="2-встраивание-в-существующий-runtime"></a>

## 2. Embedding into an existing runtime

1. Collect identity in the general application/runtime seam from VERSION and captured model/modes; use one builder for CLI, OpenTUI and helpers. The helper gets its own actual configuration. [System prompt](../../../src/core/prompt.ts) displays compact schema fields with clear sources, without reading application files.
2. Collect a UI snapshot once per attempt and pass it through the existing ephemeral request context to [AgentRuntime](../../../src/runtime/agent-runtime.ts). One object is involved in token counting and sending; new retry gets a new snapshot. It does not become a persistent fact in Session, summary or checkpoint.
3. Application-owned port returns only limited data about its owner. Credentials, secret endpoints, contents of other conversations, and arbitrary UI-state serialization are not transmitted. Extensions and model tool input do not replace identity; custom strings are escaped as data.
4. Add a short rule to the agent: for questions about your own environment, use the information provided, indicate the time of UI observation, and honestly note the unknown. A new universal tool for accessing internal application files is not needed.

<a name="3-переносы-в-markdown"></a>

## 3. Transfers to Markdown

In [inline renderer](../../../src/ui/opentui-message.tsx) HTML-token is now output as raw text, so `<br>` is visible inside the table. The fix is ​​made at the token representation level: only the exact forms `<br>`, `<br/>`, `<br />` without attributes, case insensitive, are converted to carry. The rest of HTML retains the same text behavior.

Code blocks, inline code and escaped `&lt;br&gt;` are literally saved. Global replacement is not used in the original answer. The saved history and the original response text are not overwritten. The existing table renderer and narrow fallback must take multi-line height, streaming, resize and highlighting into account.

For the UI part, the [skill OpenTUI](https://github.com/msmps/opentui-skill), profile React/components/testing references and installed types are used. Updating OpenTUI or adding the HTML/DOM engine is not required for this task.

<a name="4-порядок-и-проверки-готовности"></a>

## 4. Procedure and readiness checks

| Step | Readiness criterion |
| --- | --- |
| Identity | The intercepted request contains the actual VERSION/model/provider/profile/modes; changing the next model and launching the assistant does not replace them. |
| UI snapshot | Headless, unknown focus, tab change and retry give correct owner data; token counting, auto/emergency compaction and resume maintain the required lifetime of the snapshot. |
| Markdown | This renderer shows hyphens in tables and inline text; code/escaped HTML remain literal. 40×12, 80×24, 120×40, streaming, resize and selection copy tested. |
| Integration | Test No. 8 is run on live selected models, taking into account tool calls: the answer about the version/model is taken from the context, the unknown is not invented. The admission of projects according to the general plan is completed separately. |

The Controlled-provider test checks the actual payload and the absence of background reading of logs by the kernel; it does not prove the behavior of a living model. For a manual run, the CLI version, model/profile, file-tool calls, tokens and response time are recorded. The previous nine readings and 58.4 sec are an observed baseline case, not a universal norm or promise of acceleration.

Add to the existing prompt/context/runtime tests and `opentui-message.test.tsx`, including different variants of `<br>` and an incomplete streaming token. The UI file is already included in the Windows/macOS platform subset: a repeat CI-step is not added. When implemented, show real OpenTUI frames, update affected manuals and `Unreleased`, perform checks on actual change.
