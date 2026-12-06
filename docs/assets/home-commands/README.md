<a name="главная-после-команд"></a>

# Home after commands

[Report and checks](../../contributors/reports/home-commands.md) [Documentation](../../en/README.md)

The frames were shot by the extended `tests/fixtures/tui-ui-design.ts` through the regular `runOpenTuiAgent`, native renderer and the real SDK with a local endpoint. Test folders and profile. PNG exported from `captureSpans`; TXT and JSON are stored side by side. The folder intentionally doesn't have Git in it to test the manager's bug without changing the user's repositories.

```sh
CHISEL_DESIGN_CAPTURES=dist/home-command-captures bun tests/fixtures/tui-ui-design.ts
python scripts/render-terminal-captures.py dist/home-command-captures
```

The selected frames are `command-error-120x36`, `command-error-24x8`, `worktree-error-120x36` and `home-after-commands-120x36`. Export uses Pillow and installed system fonts; These are real interface states, not mocks.
