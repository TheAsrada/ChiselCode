<a name="темы-интерфейса"></a>

# Interface themes

[Documentation](en/README.md) [Interactive mode](interactive.md) [Extensions](extensions.md)

Open **Settings → Appearance → Theme** or press **Ctrl+T**. Monochrome is a standard theme with a black background, white accents and gray surfaces. The same directory contains Obsidian, Graphite, Ember, Paper and themes of connected extensions. The light/dark option and source are indicated below the name.

<a name="выбор-и-предпросмотр"></a>

## Selection and preview

Use the arrows to preview the list. The palette immediately changes in the real interface: settings window, editor, panels and resolutions. The preview does not send a request to the model and does not run the command.

Click **/** or the Search Topics field to search by title, description, or source. Enter ends the search input. Enter in the list or click on a topic saves the selection automatically. To cancel just the preview, close settings without selecting a theme: the last saved palette will be restored. When closed, the remaining forms complete autosaving; a write error leaves the window open and saves the input. [Navigation and autosave](interactive.md#settings-window).

The draft, editor focus, chat position, and running tasks are saved. On a small screen, operations are available in the “Actions: …” line: Tab moves focus to actions, arrows select an operation, Enter performs it. The selected theme is retained when resizing the window.

<a name="анимации-и-плавность"></a>

## Animations and smoothness

Open **Settings → Appearance → Theme** and select “Animations” with the mouse or via Tab, arrows and Enter. The selection is saved immediately, separately from the theme preview. “Smooth” includes main animation, color transitions, window appearance, operation indicators and wheel acceleration; "Minimum" leaves static markers and linear scrolling. The write error retains the previous mode and shows the reason.

On the main page, a glare passes through the letters of Coder Mini, and small particles fly out of the strokes. The background changes with the theme.

| Subject | Background Animation |
| --- | --- |
| Monochrome | Silvery planets in orbit and twinkling stars |
| Obsidian | Mint contour waves |
| Graphite | Blue pulses along straight diagonals |
| Ember | Amber embers with fading traces |
| Paper | Indigo arcs spreading out like ink on paper |

Extension themes use their own palette. ChiselCode selects effect, speed and phase by theme ID. When you open the dialog, the highlight freezes, the background and particles are hidden. A short ChiselCode signature remains on a narrow or low screen. “Minimum” leaves a static logo.

When you launch it interactively for the first time in Smooth mode, Coder Mini opens up in the colors of the selected theme. The side waves move with a slight shift and give a soft repeated impulse while the particles move away from the letters. After 3.2 seconds, a pulsating “Press any key” message appears. Particles move until a key is pressed. In Minimum mode, the logo and tooltip appear immediately without movement.

After confirmation in the [Transfer Center](migration.md), waves of particles with a percentage in the center diverge across the window. In Smooth mode, the effect lasts five seconds. “Minimum” shows a static status while recording is in progress.

While waiting for a request, a wave passes between the brackets. In the “Thinking” state, two sparks move in an orbit; in the “Gathering Challenge” state, they converge to a diamond. Reading is marked with a scanning bar, writing with a short stroke, command operation and streaming response with a cursor pulse. Statuses change based on provider and tool events.

Several identical instruments retain a common signature with the counter; different ones are shown as “Performing 2 actions”. Completing one does not hide the others. While waiting for confirmation, the movement stops and the marker turns yellow; error and stop also have a fixed status. The timer remains on the right, and in a very narrow window, the signature takes priority. "Minimum" leaves a static icon, text and time. The draft, cursor, and finished text are saved during animation.

[GIF current sources in Obsidian and Paper](assets/request-activity/README.md#current-sources) · [Frames CLI 0.6.41](contributors/reports/request-activity.md) · [Animation device](architecture/interface-motion.md).

<a name="темы-расширений"></a>

## Extension themes

Themes appear after the normal successful loading of the extension. The prepared external package must pass [verification and](extensions.md#verification-and-trust) trust confirmation. The directory is shared across the application: topics already loaded in an allowed project remain available when you switch projects or close a conversation. Browsing the directory does not reactivate the extension.

Changes to code, trust, and extension enablement require a **restart of ChiselCode**, like the rest of the external package's capabilities. If the selected extension is disabled, removed, changed, or unavailable upon restart, Monochrome is used. In the current sources, the main one remains without a service message; You can check the available options in the design settings. The saved link to the theme remains in the settings: after the extension is restored, the next launch will be able to apply it again. To choose a different permanent option, apply the built-in theme.

The incorrect palette is rejected, other themes continue to work. The extension sets the colors of existing elements; dimensions, navigation and input are controlled by ChiselCode.

<a name="сохранение-и-акцент"></a>

## Conservation and emphasis

The selection is stored in the user `ui.theme`, regardless of the project. Old settings of built-in themes are read without migration. The custom `ui.accent` is saved and takes precedence over the emphasis of any selected theme.

Extension themes are available in the published [release 0.6.26](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.26).

Related topics: [Settings](configuration.md#interface-options) · [States and panels](interface-contributions.md) · [Theme development](extensions/themes.md).
