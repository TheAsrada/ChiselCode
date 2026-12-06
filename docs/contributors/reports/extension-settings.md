<a name="настройки-расширений-реализация-и-проверки"></a>

# Extension settings: implementation and checks

[Participant Materials](../README.md) · [User Manual](../../extensions.md) · [Architecture](../../architecture/extension-settings.md)

Work started by 14.10.2026 in main ChiselCode `e232e80` / 0.6.29 and Desktop `9671bea` / 0.1.0-beta.3 with engine 0.6.29. Branches, development worktrees and PR were not created. Prepared CLI 0.6.30 and Desktop 0.1.0-beta.4; Before publishing the core, the real Desktop engine.lock.json was saved. Release is executed by [desktop-sync](../desktop-sync.md).

<a name="реализация"></a>

## Implementation

The general service owns the catalogue, review/candidate lifecycle and DTO. PackageManagementService, registry and loader P3.2 remain the only installer/trust/version path. Builtins forms use real stores; external schema/validation/storage and SDK snapshot belong to core. Renderer uses browser SDK and narrow preload, and native chooser provides a one-time path for core prepare. The old engine reports capability unavailability. There is no hot reload/unload or automatic restart.

<a name="локальные-сценарии"></a>

## Local scenarios

`tests/unit/extension-management.test.ts` checks a real third-party ESM with parameters, tool and command: passivity folder/ZIP review, cancel/denial of trust, exact digest/revision, re-commit, loaded/desired state, settings/secrets, unknown keys/reset, stale review, corruption, incompatibility, project restriction, activation failure, update/rollback, used versions, disable/remove and saving data. Public adapter checks pass strict DTO and core project ceilings.

`tests/fixtures/tui-extensions-settings.ts` runs production `runOpenTuiAgent` and a real OpenTUI renderer. Four separate processes confirm restart: installation without trust, explicit trust, real tool/command without model, changing parameters, ZIP update, verified rollback, disable/remove. The draft is saved upon navigation and restart. Reviewed by ASCII Obsidian and Unicode Paper; native frames 160×50, 80×24, 40×16 and 24×8. The same script is included in compiled fixture and native CI. Background checking for updates is separate from the model/package requests counter.

Desktop `extensions.spec.ts` runs the same package through real Electron, preload, browser SDK and compiled candidate engine. OS picker is selected on the native test boundary; one-time path grant, core verification, trust and mutation are not replaced. Both themes have been tested, compact 920×700, visible focus, builtins forms, settings secret DTO, real restart and durable session/draft, folder/ZIP, incompatible/broken input, update/rollback, disable and deferred removal. HTTP model fixture does not receive requests in this scenario. General GUI regression saves model/tool ​​loop, approve/deny/cancel/history.

Source GUI used a candidate from the current core sources with local edits, version 0.6.30/protocol 1.1/SDK 1.1.0, via a separate `CHISEL_DESKTOP_CANDIDATE_LOCK`. This is an unpublished 0.6.29 from the release lock. Production packaged handshake is preserved; release GUI/payload must be repeated after update:engine to the real core release.

<a name="кадры"></a>

## Personnel

![OpenTUI](../../assets/extension-settings/catalog-160x50.png) catalog
![Checking OpenTUI](../../assets/extension-settings/install-review-160x50.png) package
![OpenTUI](../../assets/extension-settings/settings-160x50.png) parameters

TXT/JSON/PNG: [Obsidian](../../assets/extension-settings/catalog-160x50.txt), [Paper](../../assets/extension-settings-paper/catalog-160x50.png), [narrow screen](../../assets/extension-settings/catalog-24x8.png). PNG are exported from `captureSpans`, without replacing the content with the layout. Electron screenshots and a separate report are in the Desktop documentation.

Locally passed typecheck, lint (without errors; existing warnings saved), 1198 tests / 3 platform skips, all deterministic evals, build, installed/compiled command/runtime/UI smoke, compiled desktop adapter, new source/compiled Settings lifecycle and checking Markdown links/anchors. An early general run discovered a re-insertion of an already restored draft in an old theme fixture; fixture fixed without removing the check, the final overall run is successful. Native release-source CI is committed upon completion. Linux is tested locally; Windows/macOS are considered verified only after corresponding native jobs. The publication of a couple of issues is not yet announced by this preliminary report.

The intermediate Windows quality on `ef2a76a` completed 1198 tests, but the composite SDK test with eight real commands exceeded the standard 5 seconds. Cleanup after timeout deleted the folder of the execution lease that was still ending. This test has a total budget of 20 seconds; approvals/Plan/schema/stale/checkpoints and runtime deadlines checks are preserved. New source/compiled Settings UI steps have been moved before the general set so that native UI failures are detected earlier. The first Windows Auto LSP on `00771f4` received HTTP 500 when loading Lua backend; all three Auto LSP jobs of the following source passed. These intermediate runs are not used in place of the final success matrix.
