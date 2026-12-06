<a name="кадры-навигации-меню"></a>

# Menu navigation frames

[Implementation report](../../contributors/reports/menu-keybindings.md) · [Documentation](../../en/README.md)

Real OpenTUI renderer with demo data. `before-*` refers to source `977c4a4` (0.6.48), `after-*` - to the implementation of navigation for 0.6.49. For each of the four windows, 120x40, 80x24, 60x15 and 32x10 are stored; Next to PNG are TXT and native spans JSON. These are renderer frames played back, without checking a specific physical terminal.

```powershell
bun tests/fixtures/menu-captures.tsx docs/assets/menu-keybindings after
python scripts/render-terminal-captures.py docs/assets/menu-keybindings
```

Fixture does not read user keys or history and does not run the model. For the “before” comparison, the sources of four windows from the specified base commit were used.
