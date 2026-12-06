<a name="история-перехода-на-профили-провайдеров"></a>

# History of transition to provider profiles

[Materials for participants](../README.md) · [Transfer of settings](../../provider-migration.md) · [Provider contract](../../architecture/providers.md)

Historical report on architecture changes after CLI 0.6.0. Below are the original baseline and the decisions made; they do not indicate the current version or the results of new checks.

Starting point: HEAD `9efae37ad2dd9fe8782839ec91c6559fbd412533`, coincides with the last published release **v0.6.0** (September 30, 2026). Baseline: typecheck PASS; lint PASS (144 files); bun test **233 pass / 0 fail**. The original config does not have schemaVersion, it stores defaultProvider/defaultModel and private record providers. Session schemaVersion=2 stores provider; session index schemaVersion=1. Credential storage - existing credentials.enc, format changes are not planned.

<a name="что-изменилось-относительно-v060"></a>

## What has changed regarding v0.6.0

Provider Definition, Protocol Driver and Profile are separated. The directory is open to namespaced manifests; labels/env vars/endpoints/defaults/capabilities have source of truth in definitions. Generic app/CLI/UI/config/sessions/core does not select behavior named provider. SDK imports remain only in drivers. AgentRouter uses generic openai-chat. Core Runtime v2 and its tool/context/editing mechanics are preserved.

<a name="старый-config"></a>

## Old config

Read without writing, migrates in memory to schemaVersion=2. Provider openai → profile openai-default; the rest are the same. Unknown fields/providers are saved. The Global defaultModel is transferred only to the default profile if there is no own model. apiKeyRef and baseUrl are preserved. Multiple profiles have independent settings; --provider does not select a random account.

## Credentials

credentials.enc does not physically migrate. Config/session migration and provider discovery do not decrypt store. Credential lookup occurs only when runtime is selected, explicit key check/doctor/settings; recording - only when the user saves a new key. Existing apiKeyRef are not renamed. By default, the new profile corresponds to the credential record of the same name.

<a name="когда-config-переписывается-и-какие-backups"></a>

## When config is rewritten and what backups

Only real save settings (including changing UI preferences) save config v2. Before the first v2 save, the original bytes are written to config.v1.backup.json via exclusive create; The existing backup is not replaced. Config is written to a temporary file with fsync and atomic rename. Invalid config is not reset; error shows path with no content/secrets. Unknown future schemaVersion is not guessed.

<a name="старые-sessions-и-indexes"></a>

## Old sessions and indexes

v2 with provider is read in memory as v3 providerId/profileId/model. Legacy profile ID: provider ID + -default, slash namespace is replaced with a hyphen. Missing provider receives controlled unknown identity; missing profile requires explicit selection when requesting. Transcript/runtime/context/summary/undo/diffs are saved. Session unknown/removed provider is opened and shown; a new request requires an installed provider and a configured profile.

There are no mass migration project sessions at startup. Save/checkpoint/rename only rewrites the corresponding session in v3. A separate session backup is not created; atomic writes save the source in case of an error. Very old sessions from the previous config directory are still copied to project storage, preserving the original files. Session index v1 rebuild to v2 - cache; project registry/metadata remain schemaVersion=1.

<a name="старые-cli-commands"></a>

## Old CLI commands

chisel, setup, doctor, --provider, --model, --base-url, --resume, /settings and /model are supported. --provider — compatibility interface, not removed and does not receive deprecation warning. One profile is used; if there are zero, setup is suggested, if there are several, --profile is required. The new --profile and providers path/list/validate are described in the CLI docs.

<a name="deprecated-внутренний-api"></a>

## Deprecated internal API

Legacy adapter constructors, URL helpers, ProviderKind/Schema open-string aliases, non-enumerable config defaultProvider/defaultModel/providers projection and session.provider are left for compatibility. The disk stores config v2 and session v3; persisted enum is missing. Projection providers do not select an arbitrary profile if there are several accounts. Runtime does not depend on these wrappers.

<a name="архитектурные-адаптации-к-текущему-коду"></a>

## Architectural adaptations to current code

POV says AgentLoop; the current HEAD uses AgentRuntime and compatibility AgentLoop. Both receive only adapter. Context overflow recovery/cancellation require context_overflow/cancelled/transport/refusal: generic error model extended, these categories are not removed. If definition/profile does not have an effective endpoint, runtime returns invalid_endpoint: SDK default does not select a service for the user. Custom drivers are not loaded: only manifests for bundled protocols. Discovery only performs local parsing; registry deterministic ordering is performed separately.

<a name="ограничения"></a>

## Limitations

Live-model/API checks are not included in the offline test suite and require real profile/credentials. Health unsupported is not failure. The cost is approximate only for a clearly known model/definition, otherwise unknown. No marketplace, executable custom JS, watcher or OS sandbox for providers has been added.

<a name="историческое-сравнение-с-baseline"></a>

## Historical comparison with baseline

Comparison of provider refactor with runtime-v2 baseline: `evals/baselines/providers-v061-mock-summary.json` contains 21 scripted trials and metrics/environment, without raw trace for compactness; `providers-v061-comparison.json` — 21 comparable cases, 0 regressions, input token delta 0. This is conformance evidence, not a live-model quality benchmark. Historical baselines have not been rewritten.
