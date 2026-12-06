<a name="отображение-изменений-файлов"></a>

# Showing file changes

[Documentation](en/README.md) · [Home](../README.md)

<a name="от-инструмента-к-diff"></a>

## From tool to diff

`edit_file`, `write_file` and `delete_file` form the structure of `FileDiff`: relative path, type of change (`create`, `edit`, `delete`), full unified patch, number of additions and deletions. [`src/tools/file-diff.ts`](../src/tools/file-diff.ts) uses `diffLines` and `createPatch`.

The counters reflect changed source lines, including trailing line break changes, rather than patch headers. Missing and empty file are different.

The tool registry builds the proposed diff **to resolution**, and returns it as a result only after a successful write. Content is written directly, without formatter or post-processing. Read-before-write, single-match, path, exception and permission checks, and write-to-undo checks are maintained. Updating with identical content does not write the file or add an undo record. Replacement text like `$&` is interpreted literally.

<a name="передача-в-интерфейс"></a>

## Transfer to interface

`ApprovalRequest.fileDiff` and `ToolExecutionResult.fileDiff` contain one structured model. `TuiTranscriptLine.fileDiff` is a separate UI field, not a ANSI string or JSON for later parsing. The short text description remains searchable throughout the transcript.

In the chat, each change is displayed as a separate file card with the path, type of change and counters `+N -M`. [`src/ui/file-diff-preview.ts`](../src/ui/file-diff-preview.ts) parses a unified patch, selects up to six changed lines and saves old and new line numbers and adjacent context. With a large substitution, both sides are included in the review. The missing fragments are designated `...`, the number of hidden changes is indicated below.

Clicking on the header or bottom line expands the selected file. **Ctrl+D** expands or collapses the last diff; this key never closes the application. **Esc** folds open cards. The selection is stored separately for each tab. While reading the full diff, automatic scrolling to new messages is paused.

Full view uses native OpenTUI diff with syntax highlighting and long line wrapping. When the width of the code area is 100 columns or more, two columns “Was” and “Now” are available; in a narrower area, changes occur sequentially. The code, line numbers and background colors follow the current theme, including light Paper. Cards use OpenTUI rounded frames. Escape sequences are cleared only when displayed; the original paths and the full patch do not change.

In classic mode, short cards go into the native history of the terminal, and Ctrl+D opens the last full diff above the input.

In a spacious terminal, confirmation of the main agent's edits appears above the input field. Diff is visible before the solution. The preview area scrolls, but the solution buttons remain docked. Arrows, Wheel, Page Up/Down and Home/End are available. The temporary execution line after the operation is replaced with a single record of the result, including classic terminal mode. Errors are displayed as separate entries.

<a name="сохранение-и-восстановление"></a>

## Saving and Restoring

`Session.fileDiffs` - optional card by tool call ID. The agent loop only saves applied changes here. JSON session contains the full patch. `replaySessionIntoTranscript` restores the result in place of the corresponding tool response and removes the duplicate entry of its launch.

This metadata is located outside of `ChatMessage`, so it does not change the provider's payload. Old sessions without diff continue to play plain text.

<a name="текущие-ограничения"></a>

## Current restrictions

| Limitation | Behavior |
| --- | --- |
| Short view | Up to six modified lines plus context; very long lines are truncated to fit the width of the area |
| Full view | All lines of available patch; long lines are wrapped, the area scrolls along with the chat |
| Two columns | Enabled automatically when the code area is wide enough |
| Old sessions | Restores saved structured diffs; missing metadata cannot be restored |

<a name="проверки"></a>

## Checks

Tests cover line counters, wraps, multiple blocks, numbering, large diffs, literal replacements, empty files, write/overwrite/edit, permission denied, cancel data, scrolling, narrow terminal, `NO_COLOR`, saving and restoring sessions, missing UI metadata in provider requests.

```bash
bun run typecheck
bun test
bun run lint
```

See also: [architecture](architecture.md), [development](development.md).
