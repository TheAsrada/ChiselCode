<a name="главная-без-служебных-кнопок"></a>

# Home without service buttons

[Implementation and checks](../../contributors/reports/clean-navigation.md) [Session panel](../../design/sidebar.md)

This is footage of a real OpenTUI 0.5.12. PNG exported from `captureSpans` by script `scripts/render-terminal-captures.py`; JSON of the same name retain native spans, TXT - `captureCharFrame` with original line filling.

| Scenario | Obsidian | Paper |
| --- | --- | --- |
| Home without technical buttons | [PNG](obsidian-home.png) | [PNG](paper-home.png) |
| Automatic chat panel | [PNG](obsidian-chat.png) | [PNG](paper-chat.png) |
| Service states using F9 | [PNG](obsidian-services.png) | [PNG](paper-services.png) |
| Narrow chat, 80×24 | [PNG](obsidian-narrow.png) | [PNG](paper-narrow.png) |

Home and F9 are removed through the usual `runOpenTuiAgent` into `tests/fixtures/tui-ui-contributions.ts` with a registry of built-in capabilities. Chat and narrow window frames were shot with native renderer in `tests/unit/opentui-sidebar.test.tsx`; test switches real `TuiWorkspace`/`TuiController`, checks focus and draft. This is fixture data; the external model for snapshots was not called.
