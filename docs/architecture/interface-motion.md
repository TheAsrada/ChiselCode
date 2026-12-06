<a name="визуальная-система-и-анимации-opentui"></a>

# Visual system and animations OpenTUI

[Architecture](../architecture.md) · [Themes and animations](../themes.md) · [Research and footage](../contributors/reports/interface-design.md)

The visual system was first released in [CLI 0.6.41](../contributors/reports/release-0.6.41.md). The current sources are described below. The interface uses OpenTUI 0.5.12 and React. Tool execution and permissions belong to runtime.

<a name="поверхности-и-иерархия"></a>

## Surfaces and hierarchy

The existing `Palette` remains a contract of colors, including extension themes. The background is separated from the shape surface and the raised selection surface. Emphasis shows focus and active action; warnings and errors retain their own colors. Color transitions are calculated from the selected palette.

Home shows Coder Mini, centered input and hotkeys. In a sufficient area next to the input, transitions to the model, history and settings are available. Home and chat share the same `OpenTuiPrompt` with a rounded border, separate line marker and shared action bar. From 72 cells the model is placed next to the mode, permissions and dispatch. In a narrow panel, the model receives a separate line, and in a low chat, a compact field remains. Native textarea maintains one path in the tree when switching panel sizes. Conversation tabs use an active bottom line and a separate progress indicator; The closure has an increased impact area.

The width of regular messages is limited to 104 cells. Diff, action tables and panels retain their viewport. Markdown continues to be built based on source offsets: completed blocks are saved during streaming. The space between answers is set by tape; standalone `FormattedMessage` does not add an empty line by default.

<a name="владелец-времени"></a>

## Owner of time

One `MotionClock` belongs to `OpenTuiMotion` in the application root. The task list contains current transitions, indicators and visible decorative scenes. A timer with 32 ms increments is created during the first task and deleted after the last one; unmount root clears all tasks and disables late logging. A completed or canceled task is deleted in the same frame.

Local hooks update a small control; periodic indicators write a frame directly to native `TextRenderable.content`, without React state for each tick. Streaming text, editor and whole screen are not subscribed to animation clock. A native clock is selected for `@opentui/react` 0.5.12: current custom renderables OpenCode use another native API, they cannot be transferred directly to this runtime.

| element | Behavior |
| --- | --- |
| Secondary action | 140 ms, cubic ease-out between surface colors |
| Dialogue | 160 ms, darkening and shadow appearing at a constant position |
| Tab indicator | Braille frame every 80 ms |
| Query string | Five fixed cells. Waiting wave, reasoning orbit, call assembly, scan on read, stroke on write, cursor pulse on command and response |
| Change action | The signature is updated immediately. Transition between icons takes 180ms at the same position |
| Waiting for permission | Static yellow marker; message and elapsed remain available |
| Completion/Closing | Immediately transfers control to the next state |

Primary and locked buttons change color immediately, maintaining readability. Clicking is available from the first frame of the window's appearance. Entrance is done once: changing the motion setting does not trigger an already open window to darken again. Geometry and hit areas are preserved across transitions.

<a name="сцена-главной"></a>

## Main stage

`home-scene.ts` calculates frames by time, geometry and palette. Each half of a Coder Mini cell occupies one pixel of the original RGBA frame. The highlight changes the color of the strokes on a 76x10 pixel grid. `ImageRenderable` stretches the frame to 76x5 cells and selects Kitty, Sixel or Unicode blocks according to the terminal capabilities. In graphical output, font line spacing does not affect the edges of strokes.

Behind the logo, the `TextRenderable` draws the background and particles in Braille characters with a 2x4 grid of dots per cell. In `home-backdrops.ts`, each background effect draws points on a common grid. The profile selects the effect, flare tempo and particle lift. For an extension theme, the effect, speed and phase are derived from its ID. The rendering dims the background near the input field and takes shades from the existing `bg`, `accent` and `text`, including a custom accent. The particles begin their journey in the strokes of the logo. The field size is limited to 220×62 cells, the set of particles is fixed.

`useHomeScene` updates the image and text background approximately every 64 ms through the shared `MotionClock`. The geometry is removed from the current renderables, so the sparkles follow the logo as the editor resizes and grows. The background is located below the interactive elements. A dialog or sidebar on top of the main one takes the task off the clock, preserving the glare phase. Chat, compact home and `reduced` mode free up the task. In `reduced` mode, the large logo uses a static frame with theme colors.

<a name="первый-запуск"></a>

## First launch

`StartupIntro` reveals Coder Mini with a shift from the accent to the text color of the selected palette. Side waves move with a slight shift and give a soft repeated impulse on the decline. The particles start in the strokes of the letters and spread out in all directions. After 3200 ms, a pulsating prompt “Press any key” appears on the same `TextRenderable`, and the particles continue to move. When resize, the coordinates are recalculated and the phase is preserved. The first input after the prompt releases the intro task and opens the [Transfer Center](../migration.md), if there is source data, or “Connections”. The frame accent fades out in 300 ms. Settings are loaded during the intro, editors and actions accept input from the first visible frame of the form. In `reduced`, a static frame is immediately drawn, an animation task is not created. When transitioning between regular sections and the main one, the color of the surface changes while the geometry remains unchanged. The theme preview applies the new palette immediately.

`MigrationMotion` occupies the dialog surface and draws particles in one `TextRenderable` through the common `MotionClock`. Dimensions are recalculated during resize, preserving the start time. After 5000 ms, the window releases the animation and shows the total or static status of the entry. For `reduced` the clock task is not created.

<a name="состояния-активного-запроса"></a>

## Active request states

`RequestActivityTracker` belongs to the conversation controller and stores the current request. `provider_request_started` selects “Requesting Model” or “Waiting to Continue” based on the last message sent to API. The second status requires the result of the tool in this message. The reasoning signal, the response text, and the start of the call assembly change the status to “Thinking,” “Writing a response,” and “Collecting the call.”

ChatGPT communicates the start of reasoning via `response.output_item.added` for the element `reasoning`, Anthropic via `content_block_start` for the block `thinking`. Drivers project them to `thinking_start`, runtime transmits the event `provider_thinking_delta` without text. Already supported text fragments also switch status. OpenTUI displays the status label, but the reasoning text stream is not added to the feed.

The compression shows "Preparing context". The type of tool executed is determined by the trusted name and `ToolSource`. `run_shell` shows “I’m executing a command”, diagnostics of the built-in LSP shows “I’m checking the code”. Third-party tools receive a common signature.

Calls are stored by `invocationId`, separately from the projection of cards in the feed. The execution counter only includes calls that have started. Completion deletes only its call; identical types retain the icon, mixed ones show the number of actions. Confirmation takes precedence over running tools; request error and stop - above normal activity. A new operation resets the projection, completion removes the line, late events after cancellation do not revive it. Switching a tab preserves the state of its controller; The model's message history does not change.

`OpenTuiRequestStatus` listens to controller events, and writes frames only to its `TextRenderable`. The transition starts from the currently visible icon. The caption remains solid throughout the animation. The width is limited to 44 cells, the timer occupies a fixed area on the right. The narrow screen uses three squares and a short caption. Confirm, error, stop and `reduced` release the animation task, the local timer updates the time once per second. Unmount releases both update sources.

<a name="настройка-пользователя"></a>

## User setup

Global `ui.motion` accepts `full` and `reduced`; no field selects `full`. **Settings → Appearance → Theme**, Animations button and M toggle the value. The setting is saved immediately through the same sequential global configuration entry as the topic; merge saves the remaining UI fields and profiles. If recording fails, the previous mode remains active and an error is displayed.

In `reduced`, color transitions and periodic movement disappear, animation tasks are freed up. Text statuses, elapsed, and mouse and keyboard controls remain. The wheel uses standard acceleration `MacOSScrollAccel` with multiplier limitation; reduced selects linear scrolling. Drag, selection, sticky scroll and keyboard scrolling belong to the native ScrollBox.

<a name="поиск-и-исполнение-меню"></a>

## Menu search and execution

`SidebarMenu` filters registered actions by title, description, section and shortcut. `/` or mouse focuses native input. Numbers and brackets in the search enter text; outside of search, they save the bar's navigation shortcuts. Enter and Space open the selected item through an existing callback. The click is not passed on to the new dialog or composer.

The selection is stored by ID. A missing expansion item is not replaced by another command; the user selects a new one. The input and overlay still capture owner/revision. The lines use `DialogAction` with press/release, resize, drag and selection checks. Searches and transitions do not call the model.

<a name="команды-на-главной"></a>

## Teams on the main page

The main one does not render the transcript and does not contain a feedback area under the input. Its controller forwards errors and warnings from `append` and `appendNotice` to a separate state `commandFeedback`, and discards successful service notifications; conversation controllers retain the same feed. This is a single bound for unknown commands, argument errors, paths, and extensions. `/status` and `/doctor` have been removed from slash registry and application dispatch, their dashboard has been removed. `/cwd` without arguments prepares the path in the editor with the cursor after the space.

The message is opened in the general Dialog with scrolling and closing, then released. Ownership includes conversation, generation, and result ID: old closure does not erase new output. Input and paste outside the window are blocked; Ctrl+C closes a message without undoing someone else's work. Approval and already open dialogue have priority, changing the project clears feedback. `/worktree` retains its graphics manager; parsing errors on the main one use the same common boundary. The real operations and their permission checks remain in the backend.

<a name="проверки"></a>

## Checks

`motion.test.ts` checks clock release, task cancellation in the current frame, disable work after dispose and config compatibility. `opentui-motion.test.tsx` checks native renderer, full/reduced switching, unmount, save failure, search mastery and Enter.

Production fixture `tui-ui-design.ts` runs a regular `runOpenTuiAgent` with a real SDK and a local endpoint. Checks the setup record, draft and cursor during resize, reasoning, call assembly, parallel reading and search, confirmed landing record and shell command, continuation wait, streaming response and lack of generation from the menu. The source wrapper runs once on the Linux full suite. Compiled fixture checks delivery on three operating systems. Pure projection is included in the fast profile, native unit tests check states and release of timers. [Current footage and playback](../assets/request-activity/README.md#current-sources) · [Report on CLI 0.6.41](../contributors/reports/request-activity.md).
