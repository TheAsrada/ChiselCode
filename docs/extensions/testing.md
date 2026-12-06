<a name="проверки-и-диагностика"></a>

# Checks and diagnostics

[Extension development](README.md) [Package format](package.md) [Custom recovery](../extensions.md#startup-statuses-and-recovery)

Check the package in a separate TypeScript project with packed ChiselCode installed. Declarations must be resolved via `chiselcode/extension-sdk`; ready-made `.mjs` should not import internal `src` or require bare runtime SDK.

Then use ordinary CLI inspect/install/approve/status and start the application again. The [folder and the ZIP](package-management.md) folder must be installed from an external source; remove it and make sure the installed package is independent. distribution checks copy entry after compilation; injected definition does not prove external loader. Project config does not issue trust. For tools, check real files/checkpoints, Plan, deny, addressed approvals, stale revisions and workspace conflicts.

For a separate author project with packed SDK: bun node_modules/typescript/bin/tsc --noEmit --project tsconfig.json, then bun build index.ts --target bun --outfile package/index.mjs. Manifest and assets are placed separately in the package; check assembled package, not source node_modules. The repository tests/fixtures/extension-packages-cli.ts uses declarations of the installed tarball and ordinary npm/compiled CLI with real author output.

| Condition | Meaning |
| --- | --- |
| disabled | User/project has disabled the package; code import is not needed |
| not_trusted | There is no matching trust for verified content |
| incompatible | Application version/platform is not suitable |
| modified | Digest/location does not match receipt |
| invalid | Manifest/paths/limits failed verification |
| loading | Allowed download still in progress |
| active | Workspace successfully sealed |
| load_failed | Import/factory failed after trust |
| activation_failed | Frame activation rolled back |
| cleanup_failed | Registrations have been cancelled; resource cleanup not confirmed |
| pending_restart | Saved enabled selection; changes are applied by a new run |

Standalone `chisel extensions status` is passive and does not report active for another process. Cached workspace metadata is available to core for further management; Settings → Extensions is available from CLI 0.6.30. UI packages starting from 0.6.33 are included live; [new contract and restrictions](ui-composition.md) available starting from 0.6.33.

<a name="ошибка-активации-в-opentui"></a>

## Activation error in OpenTUI

`create_extension` checks the packet passively. Computed arguments, conditions, and calls to SDK themselves are checked after explicit trust when the host calls `activate(ctx)`. In current sources, the card distinguishes between ESM/factory loading error, activation rollback and unconfirmed cleanup. For known registration errors, the host shows the specific field or call SDK.

| Hint | What to fix |
| --- | --- |
| `ctx.ui.on.id` | Rename `oracle.next` to `oracle-next` and update `eventId` in action. |
| `actions[].hotkey` | Move `hotkey` to node `type: "button"` in the snapshot. |
| `ctx.add` | Pass `{ dispose() {} }` or `{ dispose: cleanup }`. Call `ctx.ui.register()` directly. It returns `void`. |

Correct the files, save the manifest ID and use **Update from file** with the new confirmation SHA-256. The host issues a short prompt without the original exceptions or values ​​from the call.

<a name="ошибка-отображения"></a>

## Display error

After trust and inclusion, open a conversation with the desired site. Even the "Running" status means that the package has been loaded successfully, and the `source.snapshot` data is verified when displayed. If the view is standard and a notification appears at the bottom, find the registration by `extensionId/contributionId` and the site name. In the current sources, the message `SDK: style.padding` points to a field in `render.content`. Check the field type and [mode rules](ui-composition.md#register-your-design), then check the corrected files via package update.

Import/factory/activation waits cooperative and bounded by 10 seconds; synchronous endless callback or `process.exit` can stop the entire process. Don't test code like this in the main test runner. Use a separate process with a finite timeout and recovery flag. No CPU/RAM/OS isolation for untrusted JS.

Project proofs and native capture paths are recorded in the [report](../contributors/reports/external-extension-loader.md). They apply to the specified source/CI, not automatically to each subsequent commit.
