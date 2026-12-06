<a name="студия-заметок"></a>

# Notes Studio

Example SDK v1 for CLI 0.6.38 and newer: separate panel, input fields,
selection, tabs on local buttons, Markdown, code, color map with mouse
and keyboard, design of standard input. A model is not needed to control the panel.

Set the folder via Settings → Extensions → Install, then
check the package and select "Trust and enable". `kind: "ui"` is activated
right away. `requires` prevents partial loading in the old host.
To run, update ChiselCode to 0.6.38 or later.

Alt+U opens interface elements and panel controls. Tab/Shift+Tab
move between elements, Esc returns the input to the chat. Alt+S inside the panel
saves the note through a regular tool with confirmation of the entry.
The narrow terminal carries the panel over the input; content scrolls.

State is shared across conversations and released when disconnected. Change tab
and snapshot updates do not send messages to the agent. File `studio-note.md`
is created only by a separate action and after the usual permission check.
