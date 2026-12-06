<a name="пакеты-версии-и-локальные-источники"></a>

# Packages, versions and local sources

[Extension development](README.md) · [Manifest format](package.md) · [User commands](../extensions.md) · [Transactions and leases](../architecture/extension-packages.md)

Package manager commands are available with [0.6.27](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.27). Build the package outside the application source with packed SDK declarations. Runtime gets injected SDK v1; managed layout does not require bare import chiselcode next to package. Basic API requires 0.6.25+, optional themes - 0.6.26+. For subsequent additions, use the actual declarations and the appropriate chiselVersion.

<a name="подготовка-папки-и-zip"></a>

## Preparing the folder and ZIP

The root contains chisel-extension.json, self-contained index.mjs and assets. Do not include enclosing package/ in the archive, node_modules, install scripts or adjacent source checkout. Runtime dependencies bundled. For a regular folder, just pass its path to extensions install.

Example author-side ZIP generation via pinned fflate API; this script is not executed by the installer:

```js
import {zipSync} from "fflate";
import {readFile, writeFile} from "node:fs/promises";
const files = {};
for (const name of ["chisel-extension.json", "index.mjs", "assets/example.txt"])
  files[name] = new Uint8Array(await readFile(`package/${name}`));
await writeFile("extension.zip", zipSync(files, {level: 6}));
```

Reader ChiselCode uses bounded streaming inflate, checks central/local metadata, CRC and actual output. STORE/DEFLATE, UTF-8 or ASCII filenames are supported; encryption, ZIP64, ambiguous encoding, links/special files, duplicates/case collisions, ADS/absolute/drive/UNC/traversal are prohibited. Modes/ACL/owner does not apply.

| Limitation | Maximum |
| --- | --- |
| Compressed ZIP / expanded package | 64 MiB each |
| Manifest / entry | 64 KiB / 8 MiB |
| Regular files / all entries | 1024 / 2048 |
| Path/depth | 512 characters / 32 |
| Capture/extract/verify | 60 seconds, cooperative cancellation |
| Managed packages/runtime/staging | 1 GiB with reservation |
| Unused previous versions | 4 per id; protected versions are not preempted |

ZIP packaging is not included in digest: identical relative files give the same [package digest](package.md), regardless of the compression level. Source can be removed after captured commit. Installer does not read it again for execution.

<a name="managed-ownership-и-доверие"></a>

## Managed ownership and trust

Canonical Home/extensions contains packages/<id>/<digest>, .staging/<operationId> and .runtime/<digest>. Version metadata/ownership markers/journals/use records are located separately in .management, outside the hashed tree. Directory names assigns core; displayName/version are not destination path.

Install without trust creates disabled/untrusted selection without approvedAt. Trust refers to final installed location and exact tuple. Update does not transfer the source receipt and does not select a new digest without confirmation. Enable does not create a new receipt. Rollback rechecks the saved location/digest/receipt; if trust is lost, a new exact acknowledgment is needed.

The module and its use lease belong to the application process. In OpenTUI, explicit enable starts the reviewed standard package in allowed workspaces. Disable revokes its registrations and removes its palettes. Updates made in OpenTUI replace the active standard version after review and exact trust. If activation fails, the loader can restore an available trusted version. Version changes made in a separate CLI process are applied at the next launch. Occupied or unknown bytes remain protected until the process exits and release is confirmed.

<a name="миграция-и-ошибки"></a>

## Migration and errors

Registry schema 1 is read without issuing a new trust and without changing the manual location. The first successful mutation atomically preserves schema 2. Legacy directories do not become managed and are not deleted. To explicitly transfer to store, use candidate/update with final identity confirmation.

Stale revision/current digest gives conflict and a new preview. Unknown/future schema is not reset. Publication without registry commit does not select the package; commit with cleanup error remains committed with warning/deferred. Recover does not import JS and does not reassert trust.

CLI --json contains operationId/outcome, digest, enabled/trusted, location, restartRequired, retainedBytes/deferred and warning. Invalid/denied/conflict/error gives exit 1. Committed with cleanup warning gives exit 0: data has already been applied, cleanup separately. Status is passive; uses describes application version lease, not workspace activation.

Related topics: [author typecheck and tests](testing.md), [tools/permissions](tools-commands.md), [topics](themes.md), [report](../contributors/reports/extension-packages.md).
