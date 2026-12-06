<a name="кадры-искры-активного-запроса"></a>

# Active Request Spark Frames

[Report and checks](../../contributors/reports/request-activity.md) [Documentation](../../en/README.md)

<a name="текущие-исходники"></a>

## Current sources

Request “Make a landing page for a design studio” in OpenTUI 0.5.12. The local endpoint passes the reasoning, challenge, and response events. The temporary project is read in the regular runtime, after confirmation `index.html` is created and the command is executed.

![Query string in Obsidian](obsidian-stages.gif)

![Query string in Paper](paper-stages.gif)

Commands from the repository root:

```bash
CHISEL_DESIGN_CAPTURES=dist/activity-captures bun tests/fixtures/tui-ui-design.ts
CHISEL_DESIGN_THEME=paper CHISEL_DESIGN_CAPTURES=dist/activity-captures bun tests/fixtures/tui-ui-design.ts
python scripts/crop-terminal-status.py dist/activity-captures dist/activity-status obsidian-journey-
python scripts/crop-terminal-status.py dist/activity-captures dist/activity-status paper-journey-
python scripts/render-terminal-animation.py dist/activity-status obsidian-journey- dist/obsidian-stages.gif
python scripts/render-terminal-animation.py dist/activity-status paper-journey- dist/paper-stages.gif
```

## CLI 0.6.41

Filmed October 25, 2026 on Linux/Bun 1.4.4, OpenTUI 0.5.12. These are real `runOpenTuiAgent`, SDK and native `captureSpans`; the local endpoint specifies the sequence of actions, the tools actually read, search, write the file and launch the shell after confirmation. No user data.

`obsidian-reading` and `paper-editing` retain full 120x36 viewport in JSON, TXT and PNG. `*-journey-00..21.json` - precise cuts of the native area `request-status` 44 cells wide. `sourceRegion` specifies the original frame name and coordinates; colors, text and `capturedAtMs` are preserved. GIF are assembled from these JSON with capture intervals limited by the existing exporter to 30–1000 ms. The font PNG/GIF belongs to the exporter; the physical terminal uses its own font.

Export requires Python, Pillow, DejaVu Sans Mono/Sans and Noto Sans CJK. Braille uses Sans: Mono does not have these glyphs. The saved rows are re-exported without starting the application:

```bash
python scripts/render-terminal-animation.py docs/assets/request-activity obsidian-journey- dist/obsidian-spark.gif
python scripts/render-terminal-animation.py docs/assets/request-activity paper-journey- dist/paper-spark.gif
```
