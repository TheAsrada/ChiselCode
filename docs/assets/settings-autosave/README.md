<a name="кадры-автосохранения-settings"></a>

# Autosave frames Settings

[Documentation](../../en/README.md) [Architecture](../../architecture/settings-autosave.md)

The frames are obtained from real OpenTUI on Linux via `testRender` and `captureSpans`, then exported by the stock `scripts/render-terminal-captures.py`. During delayed recording, the user adds a new name; resize preserves the native input and cursor. JSON contains the original spans, TXT - the terminal text, PNG - their visualization.

- [120×40](connections-120x40.png)
- [80×24](connections-80x24.png)
- [40×16](connections-40x16.png)
- [24×8](connections-24x8.png)

Playback:

```bash
CHISEL_AUTOSAVE_CAPTURES=docs/assets/settings-autosave bun test tests/unit/settings-autosave-runtime.test.tsx
python scripts/render-terminal-captures.py docs/assets/settings-autosave
```
