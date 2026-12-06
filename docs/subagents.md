<a name="помощники-и-делегирование-задач"></a>

# Assistants and task delegation

[Contents](en/README.md) · [Interactive mode](interactive.md) · [Working copies](worktrees.md)

The assistant performs a separate task for the selected model while the main agent continues to work. The opportunity is available starting from **0.6.21**; published builds are on the [latest release page](https://github.com/TheAsrada/ChiselCode/releases/latest).

<a name="как-поручить-задачу"></a>

## How to assign a task

Ask the primary agent to delegate an independent portion of the work. For example: “Have an assistant learn error handling without changes; do the tests yourself.” To start manually use:

```text
/agent readonly Изучи обработку ошибок и перечисли проблемные места
/agent coding Добавь проверку входных данных и объясни, как её проверить
/agent list
```

**Read** uses the original project without the writing tools and the command shell. Project files may change during analysis. **Working copy** creates a separate Git copy from the saved commit, without a new branch. Uncommitted changes to the source project are not transferred there. Without a suitable Git repository, launching the changes will fail; writing to the source project is not automatically allowed.

The model and profile are fixed upon delivery. In current source codes, you can specify the exact model ID for a separate order. For example, ask the agent to delegate reading to model `gpt-6-luna`, or use the command:

```text
/agent readonly --model gpt-6-luna Изучи обработку ошибок
```

The `--model ID` option also works with `/agent coding`. The connection is inherited from the conversation, the availability of the model is checked by its service. You can view the ID in the [model catalog](model-picker.md).

The assistant has its own conversation, tools and expense. He does not create other helpers. In Plan you can only delegate reads.

<a name="дерево-справа"></a>

## Tree on the right

The **Agents** tree shows assistants, including those launched manually through `/agent`. If the task was delegated by the main agent, its card also appears in the chat. **Open** takes you to task details. After `/resume` the last saved state is restored.

In the right panel, the tabs **Menu**, **Context**, **Agents** are always available. Tab moves focus to the section bar, ←/→ select a section; next to the agents the number of active tasks and `!N` - the number of pending resolutions are shown. The main agent is the root; Below it are assistants in order of accepting tasks. The name, status and current operation help you select the right assistant.

**F7** or tab **Agents** panels open the tree, **Ctrl+B** shows or hides the sidebar. In the tree ↑/↓ select a task, ←/→ collapse the root, Enter opens the view. action **Stop** cancels the selected running assistant; Esc returns to the main chat. Tab switches available areas; arrows in actions select Stop, Context and other operations, Enter or Space performs the selection. With a width of 80–119 columns, the panel opens on top of the chat on the right; with a smaller width it occupies the entire window. Tabs remain available in both modes.

View contains **Work progress**, **Changes**, **Total**. This is a history view, not another chat with unlimited rights. Closing a window or changing a tab saves the task. New replies do not automatically expand the window or replace the main draft.

<a name="разрешения-и-остановка"></a>

## Permits and stopping

The permission prompt shows the helper name, action, and working directory. Permission to one assistant does not allow a similar action to the neighboring one. Confirmations for the main task and assistants are shown sequentially; the active window is not preempted by the new request. The button **Stop task** or **S** in the assistant's request cancels only his task, without confirming the action.

In the main chat, **Ctrl+C** stops its current work, queue and assistants of this conversation. In the tree and assistant window, Ctrl+C does not cancel the main agent: use the signed action **Stop** or S. The behavior of [side questions](side-questions.md) is preserved: their response is stopped separately.

`/agent status ID`, `/agent result ID`, `/agent wait ID…`, `/agent stop ID` are also available. Reading the status and stopping an existing task is available when the primary agent is busy. Canceling the expectation of a result does not in itself cancel the helper.

<a name="применение-результата"></a>

## Applying the result

Until an explicit transfer, the original project remains the same. Once the assistant has completed and its tools have been confirmed to stop, open **Changes** and select **Apply**. This is the usual [transfer of the result of the working copy of](worktrees.md): preview, resolution, recheck of files and failure if there is a conflict.

The result of the second assistant is not applied together with the first. The model's phrase "tests passed" remains its statement; check the actual results of the executed tools. Cancel and error save the partial response and copy files. Copies are not automatically deleted.

<a name="настройки-и-пределы"></a>

## Settings and limits

Assistants receive the same general system prompt as the main agent, with separate assignment restrictions. They can access the skill catalog and read the appropriate skill through `load_skill`. Helpers cannot set or change skills; skill instructions do not expand permissions.

**Settings → Tools → Subagents** Enables or disables subagents for all projects or the current project. The project cannot include them despite the global ban. Disabling stops active assistants, saving the results. Re-enable assistants in the **cardSettings → Extensions → Subagents**.

Assistants do not have separate quotas for moves, tools, model calls, duration, order size, number of tasks, or concurrency. The assistant works until there is a response, error, manual cancellation or closing of the conversation. Old quota fields are accepted on read and discarded; they are not assigned to new tasks. If necessary, stop a specific assistant in the panel or with the `/agent stop ID` command.

The context and response are determined by the real capabilities of the provider and the normal settings of the model. Before the window overflows, the assistant automatically compresses the old history, preserving the current order, important results, and related tool calls. If the mandatory rules or the order itself do not fit even after compression, the limitation of the real model window is returned. General rules for tools, Web, permissions, file blocking, and individual network connection timeouts continue to apply. Removing execution quotas does not grant new rights or the ability to recursively delegate.

The total conversation cost includes the main agent, side issues, and assistants. Their expenses are visible separately. A cost without a known fare is shown as unknown rather than zero; unknown or partial statistics are not replaced by zero. Old configs and saved tasks are read without token restrictions, and consumption records are preserved. Individual helper token quotas have been removed starting from CLI [0.6.31](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.31).

The Readonly helper can find the source of a file via the Web. The main agent saves the file to the desktop or to downloads via [web_download](downloads.md); The coding assistant can only download inside its own working copy.

<a name="история-и-восстановление"></a>

## History and restoration

The assistant's history is saved separately, the owner's conversation stores the link and summary. The “Completed” status refers to the entire order. Individual calls, such as unsuccessful page opening, remain in the assistant's history with their own status. The parent receives the total via `result`. For a long total, the action returns URI of the complete artifact.

After opening a saved conversation, you can view tasks again without accessing the model again. Aborted tasks do not start automatically; unfinished tools are not repeated. The normal `--resume` of the child history is rejected: after checking the files, create a new explicit order.

The number of saved tasks is not limited by the conversation quota. Files, working copies and the only result are not deleted by a timer. If the completion of operations is not confirmed, transfer and deletion of the copy are blocked until the status is checked.

In CLI, the application waits for its assistants before exiting. JSON contains task links and states; the error or incomplete helper is not hidden by the main agent's successful response.

A working copy provides independent files. **It does not restrict process rights at the operating system level.** Allowed shell commands are executed with user rights and are technically capable of accessing outside their directory; Shell commands from the same repository are executed sequentially under shared Git locks. Tools MCP and arbitrary extensions are not issued to the assistant. There is no installation of dependencies, automatic merging of changes, or operation after closing the application.

[Contents](en/README.md) · [Permissions](permissions.md) · [Sessions](sessions.md) · [Side questions](side-questions.md)

<a name="фоновые-задачи"></a>

## Background tasks

The Coding Assistant can run bounded background commands in its own copy; badge **Background N** opens its processes. Before the helper exits, batch drain/service stop and cleanup are required; the real outcome complements the outcome. Readonly processes do not start. See [Background tasks](background-tasks.md).

Statuses of code analysis, background tasks and assistants: [Statuses and feature panels](interface-contributions.md).

Connecting prepared packages: [External extensions](extensions.md). For the author: [SDK and examples](extensions/README.md).
