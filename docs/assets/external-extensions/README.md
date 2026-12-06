<a name="native-кадры-внешнего-sdk"></a>

# Native footage of external SDK

[Report](../../contributors/reports/external-extension-loader.md) [SDK](../../extensions/README.md)

Removed from ordinary production `runOpenTuiAgent` through `tests/fixtures/tui-external-extensions.ts`, without injected definition. Self-made `.mjs` is prepared after harness assembly, tested and approved through a real user registry. There is a healthy package and recoverable activation failure.

Eight directories: Obsidian/Graphite/Ember/Paper × Unicode/ASCII. Each contains 11 frames in TXT (`captureCharFrame`), JSON (`captureSpans`) and PNG (export real spans via `scripts/render-terminal-captures.py`). Total 88 frames / 264 files. Details shot at 160x50, 120x40, 80x24, 40x12 and 24x8. The remaining frames show status/error, context, menu, permission approval, unavailable source at 24x8 and return draft.

Examples: [details 80×24](ember-unicode/external-details-80x24.png), [details 24×8](paper-unicode/external-details-24x8.png), [approval](obsidian-ascii/external-approval-120x40.png), [menu](graphite-unicode/external-menu-160x50.png).

Minimum sizes checked for list availability, unavailable and "Back" reasons. The page source error is generated in the real external `.mjs`; readonly cache retry restores the list without a model. Manual verification of PNG covers all five sizes, four themes, ASCII/Unicode, error and approval. The frames do not prove the absence of arbitrary effects of trusted JavaScript; runtime assertions separately check no model request when viewing, normal entry/checkpoint and draft restoration.
