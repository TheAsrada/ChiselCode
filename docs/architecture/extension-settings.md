<a name="каталог-расширений-и-операции-настроек"></a>

# Extensions directory and settings operations

[Architecture](../architecture.md) [Package management](extension-packages.md) [Desktop](desktop.md) [Declarative SDK](../extensions/settings.md)

`ExtensionManagementService` combines passive package status P3.2, manifest metadata, real builtins settings and diagnostics of existing workspace scopes. List does not call `host.open`, import the package, or ask for a model. Actual activation refers to the current application/root; registry and use records of other processes do not prove active. Full loaded digest and settings revision allow you to distinguish the running version from the deferred selection. Damage, activation failure, project narrowing and deferred removal are included in the catalog.

The preparation uses a single `PackageManagementService`. Service keeps a private prepared handle, and the client receives `ExtensionReview`: ID, version/digest, revision, compatibility and verified inventory. Review is associated with UUID operation, exact digest and current revision. Install additionally checks registry revision, update/trust/rollback/remove - per-ID CAS. The trust of an installed package changes atomically after re-inspection. The UI cannot make a commit authority from JSON.

Operations have preparing/review/committing/completed/cancelled/error and bounded progress. One requestId does not create a second capture/commit; another acknowledgment for a busy ID is rejected. Closing review causes core cancel, private staging is cleared. Review expires in 30 minutes; eight uncompleted operations are allowed simultaneously, retained DTO are limited to 64. Canceling after the start of publication does not produce a non-existent rollback: outcome is determined by P3.2 transaction.

`ExtensionSettingsStore` stores global per-ID values separately from immutable package bytes. Manifest specifies bounded declarative validation. Save under registry lock rechecks the selected digest/revision, then uses settings CAS and atomic write. Secret references are not included in DTO; new credential references are published along with metadata, old ones are deleted after commit. Unknown keys are saved, runtime snapshot displays only the current scheme. The secret received through SDK is registered in the common redaction boundary.

SDK API v1 added `settings.read/secret`; desktop SDK 1.1.0 and protocol 1.1 add compatible methods. Handshake capabilities: `extension-management`, `extension-settings`. The old engine shows the new partition is unavailable; existing methods/events/session schema are not changed.

Public methods: `extensions/list`, `prepare`, `operation`, `cancel`, `commit`, `setEnabled`, `settings/read`, `settings/save`, `builtin/read`, `builtin/save`, `lsp/action`. Input DTO pass strict schemas of the adapter. Builtin forms reuse `LspSettingsStore`, `SubagentSettingsStore`, `BackgroundSettingsStore` and their global/project revisions/ceilings. View LSP uses only existing service; the terminal menu starts the server via `prepareUiToolInvocation` and a general queue with normal permissions. Removing custom LSP commands does not change the public methods of engine/SDK; The existing `lsp/action` does not bypass the prohibition of launching without the process tool.

Desktop renderer only receives SDK DTO. Native bridge selects directory/ZIP and issues a one-time path grant for prepare; renderer does not read files, does not install packages, and does not receive credentials. Explicit restart checks active turns, children/background and client queue, saves UI draft/session, closes engine. Production handshake is not disabled. There is a separate dev-only lock selector for source candidate; the installed application ignores it.

OpenTUI stores the unsent composer draft separately from Session/model messages: protected CredentialStore content and bounded metadata under canonical Home. The main draft is restored upon startup, the session draft is restored upon opening a conversation. Package remove does not remove drafts, settings, sessions or user files.


<a name="разделы-настроек-opentui"></a>

## OpenTUI settings sections

`ExtensionManagementService` projects available contributions into the general Settings directory. The source of external package metadata is the verified manifest. The section is addressed as `extension:<manifest.id>`, the form is taken from `settings.fields`. For embedded forms, the section ID is the same as the owner ID. LSP, subagents and background tasks store metadata in their modules and use existing forms. ChatGPT adds search metadata to “Connections” and provides the service option with its own provider.

Basic navigation and search use one list. The contribution appears when the owner is enabled and taking into account the restrictions of the current project. Changing availability updates the list and closes the open section. The index contains only metadata. The package is opened by the same editor as the card, with schema checking, digest and revision, autosave and CredentialStore.

OpenTUI applies shutdown to active workspace scopes. The owner's Lifetime is canceled, registrations are removed, and resources from `ctx.add` are released in the reverse order. Commands, tools and actions received before shutdown are lost along with their previous lifetime. Built-in capabilities get a new lifetime when enabled. A standard package gets a new owner when enabled or updated in Settings. The host drains the old owner before activating the reviewed version in existing scopes, and restores the last working version when the registry permits rollback. The process retains its loaded modules and application use leases. `kind: "ui"` uses a separate staged mount.

[Package settings in OpenTUI](../assets/settings-sections/package.png) · [Search after shutdown](../assets/settings-sections/search-disabled.png) · [Package card with restart](../assets/settings-sections/restart.png) · [Form LSP after restart](../assets/settings-sections/lsp-restored.png).

<a name="каталог-opentui-и-карточка-расширения"></a>

## OpenTUI directory and expansion card

In 0.6.34 OpenTUI separates the directory from the card of the selected extension. A passive list only shows metadata; Enter and press opens `details`. Catalog, filter, card, source, review, versions and parameters - states of one `OpenTuiExtensions` inside Settings, with a common captured root and package ID. The arrows inside the card move through the actions and do not change the owner of the open form.

The list of available buttons and keyboard targets are built from the structured `MenuEntry` and `CatalogExtension.actions`. Letter package change commands have been removed; mouse and Enter go through one `invoke`, busy guard and the previous management service methods. Name, status, reason and restart warning are shown before the technical accordion. Unknown parameter fields, secrets, CAS/revision, review digest and cancellation remain the responsibility of the kernel.

Review retains the originally removed trust and separate confirmation. The trust/confirm/cancel buttons are pinned below the scrollable package check, so the long inventory doesn't hide the controls. The incompatibility and required trust checks are repeated before commit. The view does not import the package or call the model.

Selection, search and filter are retained when returning to the catalog. The request to scroll to the selected line or native editor is executed in `renderBefore`, after the native layout; a normal data update does not return the user to the top. The horizontal stripe is disabled separately from the vertical: OpenTUI 0.5.12 applies the common `scrollbarOptions` to both stripes. Incomplete input is counted in the dirty state; resize does not recreate the secret field. The generic `DialogAction` received an optional semantic signature on the right so that the directory state does not color the entire name.

The card catalog preserves the existing Desktop protocol. [Personnel and actual inspections CLI](../contributors/reports/extensions-cards.md).
