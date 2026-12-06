<a name="external-loader-и-sdk-v1"></a>

# External loader and SDK v1

[Architecture](../architecture.md) · [Developer SDK](../extensions/README.md) · [User trust](../extensions.md) · [Report](../contributors/reports/external-extension-loader.md)

`applicationExtensions` - async ordinary composition for CLI/TUI/slash/resume. Explicit `ExtensionHost([])`, borrowed scope/host and custom linked definitions do not autoload external code. Builtins go first. Frozen user registry snapshot is in canonical Home/extensions, project policy only narrows it down to import.

Pipeline: registry/enabled → project narrowing → manifest/paths/compatibility/conflicts → exact trust receipt → verified snapshot → canonical dynamic import → default factory with injected SDK → public adapter → optional activation transaction → seal → active metadata. Inspect/trust/status/help/version/doctor/recovery does not pass import path.

[Local package management](extension-packages.md) adds source capture, schema 1→2 migration, immutable versions, journals/CAS and application use lease to snapshot/import. Installer does not weaken the Home-only inspector and does not do a test import. The registry records the desired selection, trust and enabled state. OpenTUI applies explicit enables, updates and rollbacks to the owner in each allowed workspace. CLI package commands in a separate process write the desired selection for the next launch.

<a name="integrity-и-snapshot"></a>

## Integrity and snapshot

Receipt binds id/version/apiVersion/entry/location/digest and enabled. Atomic file writes + existing storage lock save other people's global settings: bootstrap registry separate. All regular paths/bytes, including manifest/assets, are included in the deterministic digest [of the described format](../extensions/package.md). Links/junctions/case collisions and special files are rejected.

Loader captures bounded bytes, checks digest against receipt, creates a private `.runtime/<digest>` snapshot and rechecks it after atomic publication. Import gets canonical file URL of these bytes without cache-busting query. Config/registry lock is not held during import/activation/tools. This is protection against accidental substitution and part of the trusted user-filesystem contract, not an absolute ban on concurrent hostile modification by the same OS user.

<a name="module-и-workspace-lifetimes"></a>

## Module and workspace lifetimes

Import/factory dedupe by approved canonical identity/digest in process lifetime, up to four concurrent loader operations; queued loading without live workspace is canceled before import; import/factory/optional activation waits up to 10 seconds. Failed promise is not replayed on every prompt. The new digest does not hot-replace the definition of a live host. Restart is required for code/trust/enabled changes.

Factory helpers belong to host SDK; tokens and plans are determined by WeakMap identity, not diagnostic strings/JSON/instanceof from someone else's copy. Activation creates a new workspace state. Canonical aliases reuse previous scope; the adjacent conversation does not close the frame while root is still in use.

Optional provenance private. Frame has its own AbortController, registrations/resources; timeout/failure closes the registration, aborts the signal, reverse cleanup removes only its contributions. Cleanup continues the remaining resources after an error, the optional frame wait is limited to 10 seconds, the outcome is fair. The closed workspace is removed from the active metadata; cleanup failure is saved separately. Builtin/explicit required linked failure still rolls back scope. External DTO cannot mark builtin optional.

<a name="узкие-adapters"></a>

## Narrow adapters

Public barrel does not export host/scopes/executor/controller/registry/credentials/private constructors. Generated SDK declarations do not reference `../src`. Runtime entry only tooling API_VERSION; helpers are injected, so compiled executable does not require plugin-side bare SDK import.

Tool callback receives the newly created object. Prepare helpers use native file/EditingService/shell planners under the current preparation lease. Opaque EffectPlan captures native plan/root/session/invocation. Execute port does not accept new path/command; the effect goes through the existing approved execution context without a second nested acquire. The started effect drain is completed before lease release even with a callback error.

Command tools come with the usual owner runtime and whitelist own/documented native/builtin operations. Model port invocation-bound, returns original core result by private identity for side-query accounting. Activation/UI/context/autocomplete capabilities are missing. P2.5 own-tool UI actions save queue, live revision, permissions/checkpoint and captured owner.

<a name="ошибки-и-дисплей"></a>

## Errors and display

Safe bounded diagnostics separate loaded module and workspace active. Optional failures do not trigger the fallback model. TUI shows one startup notice on package/root/controller, without opening the window or changing the draft. Slot snapshots ephemeral, not new memory. Saved chat receipts are read without runtime package; unavailable view is not replayable.

Trusted code is executed in the process: raw fs/network/process calls are possible and not limited by SDK permissions. Cooperative signal does not interrupt sync hang and does not rollback module-level effects. Recovery bootstrap is available before the first external import. [Installation and versions of](extension-packages.md) use a common service; [catalog and settings](extension-settings.md) combines both shells.

Optional factory `themes` connects to application catalog after successful seal; API v1 remains compatible. [Contract themes](themes.md).
