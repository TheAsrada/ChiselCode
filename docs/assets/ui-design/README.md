<a name="кадры-визуальной-системы"></a>

# Visual System Frames

[Research and implementation](../../contributors/reports/interface-design.md) · [Documentation](../../en/README.md)

`*-before-home-*` removed with the usual `runOpenTuiAgent` before changes, source `f6a04c767f9b16991e7d225a23109f38f8d2580a`, CLI 0.6.40. The rest of the frames were shot by production fixture `tests/fixtures/tui-ui-design.ts`: application, native renderer and real SDK with local endpoint. Settings, Git folders and test keys; custom conversations are not used.

Each static PNG corresponds to the original TXT and JSON spans. `obsidian-motion-00…15.json` contain consecutive native frames and `capturedAtMs`; GIF is built from this data. The name of the dummy model is different from the original configuration; snapshots do not compare performance.

Playing from the repository root:

```sh
CHISEL_DESIGN_CAPTURES=dist/ui-design-captures bun tests/fixtures/tui-ui-design.ts
CHISEL_DESIGN_THEME=paper CHISEL_DESIGN_CAPTURES=dist/ui-design-captures bun tests/fixtures/tui-ui-design.ts
python scripts/render-terminal-captures.py dist/ui-design-captures
python scripts/render-terminal-animation.py dist/ui-design-captures obsidian-motion- dist/ui-design-captures/obsidian-motion.gif
```

To record a background animation on the main one, add `CHISEL_HOME_MOTION_CAPTURES=1` to the launch with `CHISEL_DESIGN_CAPTURES`. Use the prefix `obsidian-home-motion-` to `render-terminal-animation.py`; for other topics, replace `obsidian` with `CHISEL_DESIGN_THEME`.

Export uses Pillow and system DejaVu Sans Mono/Noto Sans CJK. The source characters and colors are taken from the renderer; Export fills block symbols along cell geometry. The remaining characters depend on the export font glyphs.
