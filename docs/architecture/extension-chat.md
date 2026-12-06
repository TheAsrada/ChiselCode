<a name="отображение-расширений-в-чате"></a>

# Displaying extensions in chat

[Contents](../en/README.md) · [Architecture Overview](../architecture.md) · [User Help](../subagents.md)

The extension describes the data representation, and OpenTUI draws it in the selected theme. The interface does not check the ID of a specific extension and does not know the names of its tools. The bundled extensions contract is also used by [public SDK](../extensions/contributions.md) via [external adapter](external-extensions.md).

The main contract is available starting from **0.6.22**. Target `background_task` and guided actions are included in **0.6.23**; publication status is on the [issue page](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.23).

<a name="регистрация"></a>

## Registration

`ctx.chat.register({ id, render })` registers a synchronous formatter with the current workspace. The ID belongs to the extension: two extensions can use the same `id`. Registration is involved in staging, rollback and dispose along with tools and commands. After activation, new registrations are closed; metadata and function references are captured during registration.

The tool specifies `spec.chat`, the command specifies `chat`:

```ts
ctx.chat.register({
  id: "inspection",
  render(data) {
    const result = data as ToolExecutionResult;
    return {
      cards: [{
        id: "inspection-result",
        revision: 1,
        title: "Проверка проекта",
        subtitle: "Локальный анализ",
        description: result.output,
        status: { label: "Готово", tone: "success" },
      }],
    };
  },
});

ctx.tools.register(defineTool(
  {
    name: "inspect",
    description: "Проверить проект",
    effect: "read",
    permission: "read",
    parallelSafe: true,
    chat: { title: "Проверка проекта", inputField: "label", view: "inspection" },
  },
  z.object({ label: z.string() }),
  prepareInspection,
  executeInspection,
));
```

`title` specifies the call signature, `inputField` adds the string argument value, and `view` selects the result formatter. The same contract is used for the team. In OpenTUI, a separate command window uses the card text and summary. If there is no registration, `output` is taken. Types `ChatStyle`, `ChatPresentation`, `ChatCard` and `ExtensionChatView` are exported from `src/extensions/index.ts`.

<a name="данные-и-обновления"></a>

## Data and updates

`ChatPresentation` contains `summary` and/or `cards`. The card specifies `title`, optional `subtitle`, `description`, `detail`, as well as the status `{ label, tone }`. The tones `muted`, `accent`, `success`, `warning`, `error` receive colors from the theme. Dimensions, hyphens, terminal characters and escape sequences are handled by the common renderer.

`id` and `revision` allow you to update one card. The key includes the owner of the extension, so someone else's card with the same ID is not replaced. Old and repeated revisions are ignored. The update leaves the main response thread, draft, and focus in place. Data is limited by design: maximum 32 cards per view, title up to 240 characters, description up to 8192 characters.

For a live source, the application calls `scope.chat.render(extensionId, view, data)` and passes the resulting view along with the event. The extension receives a frozen copy of the data and returns DTO. `builtin.subagents` uses the `task` view for task events and separate views for start, list, wait, result, and stop. Russian signatures and status rules are in the extension itself. `target: { type: "subagent", id }` opens a task belonging to the current conversation through an existing browsing port; the card does not play instruments.

<a name="хранение-и-ошибки"></a>

## Storage and errors

`ToolSource.chat` saves the call signature; `ToolExecutionResult.presentation` contains verified data and the owner assigned to host. The tool cannot change the owner through the returned DTO. The main `output` and provider messages retain the original value. Design metadata is not included in model tool definitions.

The tool results are saved in `runtime.invocations`. OpenTUI handles manual actions through a regular queue, confirmations and checkpoints. Panels receive states for their actions; commands without a panel use a separate window. Old `Session.chatPresentations`s remain in storage and are skipped when restoring the OpenTUI tape. Snapshots of assistants and background tasks are still saved in `ChildReceipt.presentation` and `Session.backgroundTasks`. Cards for manual launches are available from specialized windows; agent calls are also visible in his feed.

Error or invalid formatter DTO returns existing mapping; the executed tool saves its result. Tool errors and permission requests go through the usual path and do not turn into successful cards.

Checks: `extension-chat.test.ts`, `opentui-chat-card.test.tsx`, real `tui-command-contributions.ts` with a separate report extension and `tui-subagents.ts` with live tasks and `/resume`. The same scripts are executed for the installed package and compiled assemblies.

<a name="цели-фоновых-команд"></a>

## Goals of background commands

`target: { type: "background_task", id }` addresses core task UUID, not child ID/PID. A card can contain up to three actions `open`, `promote`, `stop`, `wait` with a typed target; dispatcher checks live root owner/child scope via core port before async action. The saved DTO does not grant permission to run/kill. After promotion, the original card is updated with the same ID; busy resource card contains watch/stop/wait actions. A formatter error does not change the tool's errorCode or result.

Related topics: [Background Task Architecture](background-tasks.md), [Helpers](subagents.md), [Help](../background-tasks.md).

Cards and typed targets use a common owned dispatcher: [UI contributions](ui-contributions.md).
