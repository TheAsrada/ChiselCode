<a name="действия-агента-в-чате"></a>

# Agent actions in chat

[Documentation](en/README.md) · [Interactive mode](interactive.md) · [Skills](skills.md)

Available starting from [CLI 0.6.32](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.32).

Sequential reads, searches, code navigation, regular commands and technical calls to Web/MCP/extensions are combined into **"Agent Actions"**. A closed group takes up one line with the number of transactions and categories. The current stage of the request is visible above the input field. The beginning and the result are considered one operation; parallel calls preserve start order.

<a name="подробности-и-управление"></a>

## Details and controls

Click the chevron: tools, commands, paths, states and buttons are available inside **"Output"**. The long output is expanded separately. **“Back” / “Next”** scroll through parts of the text; full artifact pages are read from disk without querying the model and re-executing the command.

**Tab** moves focus from the input to the ribbon elements and then to the sidebar. In the ribbon, Tab/Shift+Tab and ↑/↓ select a summary, output or page; Enter/Space perform the selected action. Esc returns focus to the input. Ctrl+D retains diff control. Confirmations and open windows take priority.

Completed groups are initially collapsed. Expanding and pages are related to the conversation: updating and switching open tabs does not reset them. Expanded group disables automatic following of new lines while you read details; wheel, PgUp/PgDn and End are scrollable. After reopening a saved conversation, the groups are collapsed again.

<a name="ошибки-и-отдельные-карточки"></a>

## Errors and individual cards

Error, failure, cancellation and abort are visible in the closed group: the line shows the status and a short reason. For a large failed output, the reason is stored separately, so the error at the end of the artifact is not lost behind its brief beginning.

User and agent messages separate groups. Confirmations, questions, diffs, helpers, background tasks, downloaded files, extension content cards and summaries of explicitly called commands are displayed independently. A running regular shell command still has **“Into background”** and **“Stop”**; transfer to background transfers control to a separate card.

An unknown tool stores the name, status, and available result in the Tools category. The interface does not consider an unknown name a success and does not discard its output.

<a name="навыки"></a>

## Skills

`load_skill` forms a separate line **"Skills"** with names in loading order and is not included in the action counters. It distinguishes between loading, successful reading, and error; reading the instructions does not mean applying them to the task.

The expansion shows the descriptions and the source—the user's built-in skill or library. Complete instructions remain in the tool history and model context. If the old session did not save the description or source, the interface explicitly reports this. Selection and assignment are described in the [library manual](skills.md#library-skills).

<a name="история-и-компактный-терминал"></a>

## History and compact terminal

Live work and history use the same call IDs and grouping rules. Full history, permissions and cancellations are saved. A large group is revealed in portions of 40 actions with the **“More”** button. Limiting mounted rows does not change the overall counter or saved results.

Obsidian, Graphite, Ember and Paper use their own semantic colors. Groups use `▸` / `▾` chevrons. A narrow line shortens long paths and names. In native terminal history mode, the completed group is recorded with a short summary; Tab opens the interactive view in the OpenTUI area.

[Real footage and test results](contributors/reports/tool-actions.md).
