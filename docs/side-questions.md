<a name="побочные-вопросы"></a>

# Side questions

[Documentation](en/README.md) [Interactive mode](interactive.md)

The `/btw <вопрос>` command receives a separate response while the main task continues to run or awaits your confirmation. For example:

```text
/btw Почему здесь лучше использовать очередь, а не запускать запросы одновременно?
```

The answer appears in the Side Question window. The model and profile selected in this tab when sending the command are used. A side answer does not change the course of the main task and is not automatically added to its history. This feature is available starting from version 0.6.19.

<a name="открыть-скрыть-и-остановить"></a>

## Open, hide and stop

| Action | How to do it |
| --- | --- |
| Hide the window while saving the running query | Esc or "Hide" |
| Show or hide the last sub-reply | F6 |
| Open a specific saved answer | “Open” in the “Side question” entry in the chat |
| Stop only side response | "Stop Reply" in the window |
| Copy the received text | "Copy" |
| Ask the next side question | "New question", then submit a separate draft |

Without a mouse, press Tab to navigate to the Open entry, select the entry using the arrows, and press Enter. In a window, Tab and Shift+Tab move focus between text, draft, and available actions. Arrows, PgUp/PgDn, Home/End scroll through the response. “To answer” returns to new text if you read above.

Hiding the **window does not stop the** request. A canned response updates the chat entry, but does not open the window itself. The stop saves the already received part of the text with a cancellation mark. **Ctrl+C** still stops the main task and its queue; for a side response, use a separate action in the window.

“New Question” opens its own draft without changing the main chat input. Enter sends it, Shift+Enter adds the line; pasting text by itself doesn't send anything. If a side request is already in progress, the second question is rejected and the draft is saved for resubmission after the first one is completed or stopped.

<a name="вкладки-и-подтверждения"></a>

## Tabs and confirmations

When you switch tabs, the window is hidden and the request continues in the original conversation. Once back, open it via chat entry or F6. A tab with an active operation cannot be closed until it is completed or stopped.

The main task confirmation request is temporarily given priority over the side window. The side response continues to come. Settings and other windows also have their own input: completing a response doesn't open it on top of them. On the small terminal, some information is hidden; actions remain accessible via Tab.

<a name="контекст-и-ограничения"></a>

## Context and limitations

“Context at the time of sending” - the history and already accepted request of the main task at the time of the command. Late results, still-executing tools, pending response threads, and future queued messages are not included. Previous side replies are also not automatically included. If the story is trimmed, the window shows a note.

The side answer can explain and reason, but does not read new files, run commands, or edit code. It does not replace design review as the main task.

The following limits apply; the capabilities of the selected model can reduce them:

- One active side request per conversation, up to four per application.
- Question - up to 8 KiB of text in UTF-8; included history - up to 64 KiB.
- All input is up to 16,000 evaluation tokens; the answer is up to 2048 tokens and 64 KiB of text.
- Up to 120 seconds from sending, including preparation and allowable retries in case of a service error.

Error, timeout, and trim are noted separately; the received part of the answer remains available. The cost of a side request is shown separately and is included in the total cost of the conversation. Unknown tokens or value are not considered zero. The side response does not increase the context completion of the main task.

<a name="сохранённые-ответы"></a>

## Saved Answers

After reopening the conversation, the saved reply is available via recording or F6. The window does not automatically open and the request is not resent. After an emergency exit, the incomplete request is marked as aborted.

The texts of the last 50 completed side responses are stored; active requests are not preempted, the total recorded consumption of old responses is preserved. If there is a saving error, the application reports this: the text remains in the current window, but its restoration after exit is not guaranteed.

<a name="разовый-запрос-в-cli"></a>

## One-time request in CLI

```bash
chisel --cwd ./my-project --resume <session-id> "/btw Объясни выбранный способ обработки ошибок"
```

CLI displays the response without a floating window. `--resume` uses a saved conversation; without it, the question runs on its own. Selecting a profile and model works like a regular request. `--json` returns a single result with status, text and flow details available. `/btw` reports an input error without asking and does not access the model.

See also: [sessions and history](sessions.md), [providers](providers.md), [CLI](cli.md).
