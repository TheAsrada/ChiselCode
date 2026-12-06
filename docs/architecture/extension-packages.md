<a name="управление-пакетами-расширений"></a>

# Manage Extension Packs

[Architecture](../architecture.md) · [Loader/SDK](external-extensions.md) · [Author's contract](../extensions/package-management.md) · [Report](../contributors/reports/extension-packages.md)

PackageManagementService - common core service for CLI and OpenTUI. Loader saves Home-only inspectPackage; the new source reader captures the explicitly selected external directory/ZIP in private staging. Manifest and digest are calculated by the same inspector, without the second algorithm and import.

<a name="контракты"></a>

## Contracts

prepareInstall(source, options) / prepareUpdate(id, source, options) return frozen PreparedPackage.preview. Commit authority — private WeakMap identity of this service instance, not operationId/JSON preview. commitCandidate(handle, {digest, acknowledgeProcessAccess, enabled, signal}) accepts captured bytes, exact trust acknowledgement and expected prior. abortCandidate releases only its own staging before publication.

list/status, setEnabled(id, enabled, {digest, revision}), rollback(id, versionKey, expected, options), remove(id, expected) and recover use immutable display/outcome DTO. inspectSource creates a bounded capture without commit authority. Caller does not select destination/PID/kill/Session. Effects tools remain in SDK/executor; installer does not receive the model or approved EffectPlan.

<a name="транзакции-и-storage"></a>

## Transactions and storage

Prepare creates a durable preparing journal and atomic reservation before capture. Ready fixes exact candidate, prior per-id revision/selected/enabled and expiration 30 minutes. Copy/extract/confirmation works without registry lock. Budget capture/verify - 60 seconds.

Commit under a fresh registry lock rechecks capability, expiry, CAS and staging digest. Publishing journal is written to same-filesystem rename. The full ownership marker outside the hashed tree links id/digest/operation/bytes/files. Existing destination is not overwritten; it must match and have verifiable ownership.

Registry schema 2 atomically saves selected version, exact trust/enabled, per-id/global revision and bounded commit receipt. Receipt proves commit after crash even if the next update has already replaced selection. Then journal becomes committed, staging is removed and reservation is released. Post-commit cancellation/error does not turn the installation into a refusal: outcome committed + deferred/warning.

Recovery distinguishes between committed receipts, abandoned pre-commit candidates and unknown outcomes. It only removes owned staging and verified unreferenced owned publications. Tombstone remove blocks new import before physical GC; crash cleanup is restored from saved versions/markers. Legacy/future/unknown data is not removed for quota.

Single locks order: **registry lock → operation/version/runtime/use metadata**, without reverse capture. Mutation and lease admission use the same withExtensionRegistry. Ownership recheck before atomic replace/rename/delete - existing assertOwned; Windows atomic metadata replace preserves the destination and uses finite retry. Long copy/extract/user confirmation/import/activation do not hold the lock.

<a name="leases-и-restart"></a>

## Leases and restart

Before snapshot/import, the loader atomically compares the boot identity or the explicitly applied OpenTUI selection with the committed desired identity and creates a version use lease. Lease belongs to the application instance, not the view/workspace. Private composition provenance binds loader disposal to ExtensionHost; external DTO cannot add application resource.

Lease holds installed/runtime bytes, including after the last root has been closed. Confirmed host shutdown flags shutdown_pending_exit; import/cleanup failure saves recovery use. Imported module cache/raw effects are not shown as unloaded while the OS process is alive. Native birth identity (Linux boot/start ticks, Windows creation time, macOS process start) distinguishes PID reuse. Actual death without a graceful shutdown remains unknown; PID/liveness alone does not remove the recovery fence.

Manager GC under the same lock excludes live/unknown use and selected/recovery versions, checks full digest and core sidecar ownership. Runtime marker appears only for snapshot created by new loader; unowned P3.1 caches are not automatically erased. No arbitrary PID kill/reconnect, no query cache-busting/hot unload.

<a name="limits-races-и-темы"></a>

## Limits, races and themes

Budget managed packages/runtime/staging - 1 GiB. Capture reserves up to 128 MiB (ZIP + expanded bytes), snapshot — transient copy reservation; actual unknown bytes are taken into account. Package 64 MiB/1024 files, archive ≤64 MiB/2048 entries. Metadata bounded: registry ≤2 MiB, journals ≤1024 by ≤32 KiB, use records ≤1024 by ≤8 KiB. Protected versions are not preempted; impossible admission returns quota error, preserving prior.

Different-id writers save other people's records; same-id stale candidate conflict. Remove does not remove other people's paths, conversations/artifacts/worktrees/results or config. The theme directory removes contributions when the owner switches off. New activation publishes topics after successful verification. Desired ui.theme and ui.accent installer does not change.

Trusted JS remains in-process: private snapshots/checks/guardrails reduce errors and races, but are not protection against intentional concurrent modification of the same user filesystem or arbitrary raw effects.


<a name="подтверждение-версии-активацией"></a>

## Version confirmation by activation

Registry separates the requested `selected` and the confirmed `lastWorking`. The active version is specific to a specific workspace and process. Installation, CLI status and review preparation remain passive. Standard is confirmed after loading on a normal startup. Live UI prepares a separate host for each open workspace, then switches registrations. Confirmation and automatic return check per-ID revision, selected version and exact trust through the existing registry lock. Leases continue to protect working and loaded bytes. If a competing operation precedes activation, its selection or inclusion decision is preserved.

If unsuccessful, the kernel unregisters the candidate and checks for the latest working version. The working digest must be available, compatible and have a valid trust receipt. The return guarantee covers the selected version and kernel resources. File changes and arbitrary JS external effects are outside this boundary.

<a name="владение-запусками"></a>

## Ownership of launches

Host creates an owner by extension ID, canonical root and UUID activation. The lifetime revocation blocks old calls and approvals, removes registrations from active directories, and passes the termination of background processes to BackgroundTaskService. During unknown cleaning, recovery protection is preserved. The embedded code is included in CLI and uses a version of it.

Automation stores schedule and history by root, extension ID and task ID. Writing the current slot and the next deadline is done atomically under an interprocess lock before calling ToolExecutor. For an external package, acceptance additionally checks the current selection and receipt under the registry lock. Stopping uses the system process identity and the normal cleanup of background tasks. [SDK automation](../extensions/automations.md).
