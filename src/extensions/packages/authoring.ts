import { randomUUID } from "node:crypto";
import { lstat, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { zipSync } from "fflate";
import { cancelled } from "../../runtime/errors.js";
import { SecretRedactor } from "../../security/redaction.js";
import { replaceSessionFile } from "../../sessions/atomic.js";
import {
  compatibility,
  EXTENSION_MANIFEST,
  EXTERNAL_LIMITS,
  ExtensionManifestSchema,
  ExternalIdSchema,
} from "../external/manifest.js";
import { installedSource } from "../external/package.js";
import {
  extensionRecords,
  withExtensionRegistry,
} from "../external/registry.js";
import { packageRelativePath } from "./paths.js";
import { checkPackageQuota } from "./quota.js";
import { PackageManagementService } from "./service.js";
import { inspectExtensionModule } from "./source-validation.js";
import { packageDirectory } from "./storage.js";

/** Only data, including for agent-generated packages. Never import or expand macros. */
export function validateSource(files: Map<string, Uint8Array>) {
  const decode = (name: string) =>
    new TextDecoder("utf-8", { fatal: true }).decode(files.get(name));
  const raw = files.get(EXTENSION_MANIFEST);
  if (!raw || raw.length > EXTERNAL_LIMITS.manifest)
    throw new Error("Нужен chisel-extension.json размером до 64 КиБ.");
  const manifest = ExtensionManifestSchema.parse(
    JSON.parse(decode(EXTENSION_MANIFEST)),
  );
  const incompatible = compatibility(manifest);
  if (incompatible) throw new Error(incompatible);
  if (!files.has(manifest.entry))
    throw new Error("The manifest entry is missing.");
  const seen = new Set<string>();
  for (const name of files.keys()) {
    packageRelativePath(name);
    const key = name.normalize("NFC").toLowerCase();
    if (seen.has(key)) throw new Error("Повторный путь в пакете.");
    seen.add(key);
    if (!name.endsWith(".mjs")) continue;
    const module = inspectExtensionModule(decode(name));
    if (name === manifest.entry && !module.hasDefault)
      throw new Error("The ESM entry needs a default factory export.");
    for (const dependency of module.imports) {
      if (dependency.startsWith("node:") || dependency === "bun") continue;
      if (!dependency.startsWith("./") && !dependency.startsWith("../"))
        throw new Error(
          `Bundle external dependency ${dependency} into the extension.`,
        );
      const target = join(dirname(name), dependency).replaceAll("\\", "/");
      packageRelativePath(target);
      if (!files.has(target)) throw new Error(`Missing dependency: ${target}`);
    }
  }
  return manifest;
}

export function packSource(files: Map<string, Uint8Array>) {
  const manifest = validateSource(files);
  const bytes = zipSync(Object.fromEntries(files), { level: 0 });
  if (bytes.length > 64 * 1024 * 1024)
    throw new Error("Архив превышает 64 МиБ.");
  return { bytes, manifest };
}

export async function authorReference(
  id: string,
  path = EXTENSION_MANIFEST,
  digest?: string,
  signal?: AbortSignal,
) {
  const record = (await extensionRecords()).find((row) => row.id === id);
  if (!record || (digest && record.digest !== digest))
    throw new Error("Пакет отсутствует или выбран другой digest.");
  const source = await installedSource(record, path, signal);
  return new SecretRedactor().text(JSON.stringify(source));
}

async function proposal(id: string, digest: string) {
  ExternalIdSchema.parse(id);
  if (!/^[a-f0-9]{64}$/.test(digest)) throw new Error("Некорректный digest.");
  return join(await packageDirectory(".authoring", id), digest + ".zip");
}

export async function suggestedUpdate(id: string, digest: string) {
  try {
    const path = await proposal(id, digest);
    if ((await lstat(path)).isFile()) return path;
  } catch {
    /* Missing proposals keep manual source selection available. */
  }
  return "";
}

/** The review still re-captures the ZIP and requests exact trust. No registry selection changes here. */
export async function stageUpdate(
  id: string,
  source: string,
  zip: Uint8Array,
  signal?: AbortSignal,
  baseDigest?: string,
) {
  const packages = new PackageManagementService();
  const candidate = await packages.prepareUpdate(id, source, { signal });
  try {
    const { digest, incompatible, oldDigest } = candidate.preview;
    if (incompatible || !oldDigest)
      throw new Error(incompatible ?? "Нет выбранной версии.");
    if (baseDigest && baseDigest !== oldDigest)
      throw new Error("Исходная версия изменилась. Перечитайте пакет.");
    if (oldDigest === digest) throw new Error("Эта версия уже установлена.");
    const path = await proposal(id, oldDigest);
    await withExtensionRegistry(async (registry, assertOwned) => {
      const row = registry.records.find((row) => row.id === id);
      if (!row || row.revision !== candidate.preview.expectedRevision)
        throw new Error("Пакет изменился, повторите подготовку.");
      await checkPackageQuota(zip.byteLength);
      const temp = path + "." + randomUUID();
      try {
        await writeFile(temp, zip, { flag: "wx", mode: 0o600, signal });
        cancelled(signal);
        await replaceSessionFile(temp, path, assertOwned);
      } finally {
        await rm(temp, { force: true });
      }
    });
    return { path, digest };
  } finally {
    await packages.abortCandidate(candidate);
  }
}
