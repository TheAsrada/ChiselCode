import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { z } from "zod";
import {
  EXTENSION_MANIFEST,
  ExtensionManifestSchema,
} from "../../extensions/external/manifest.js";
import { packageRelativePath } from "../../extensions/packages/paths.js";
import { PackageManagementService } from "../../extensions/packages/service.js";
import { inspectExtensionModule } from "../../extensions/packages/source-validation.js";
import { cancelled } from "../../runtime/errors.js";
import { defineTool } from "../handler.js";

/** Authoring writes enter the same managed, atomic installer as Settings and the CLI. */
export function createExtensionHandler() {
  return defineTool(
    {
      name: "create_extension",
      description:
        'Passively check and install a self-contained extension, disabled and untrusted. Pass {"files":{"chisel-extension.json":"JSON text","index.mjs":"ESM text","README.md":"optional text"}}. Settings validates SDK registrations after explicit trust. Open a conversation to check the UI and its snapshots. Load extension-creator for the full SDK example.',
      effect: "library_write",
      permission: "extensions",
      parallelSafe: false,
    },
    z.object({ files: z.record(z.string(), z.string()) }).strict(),
    async (_context, input) => {
      const files = Object.entries(input.files);
      if (!files.length || files.length > 32)
        throw new Error("Supply 1–32 extension files.");
      const bytes = files.reduce(
        (total, [, content]) => total + Buffer.byteLength(content),
        0,
      );
      if (bytes > 512 * 1024)
        throw new Error("Extension authoring is limited to 512 KiB.");
      const manifest = ExtensionManifestSchema.parse(
        JSON.parse(input.files[EXTENSION_MANIFEST] ?? "null"),
      );
      if (!Object.hasOwn(input.files, manifest.entry))
        throw new Error("The manifest entry is missing.");
      for (const [name, content] of files) {
        packageRelativePath(name);
        if (name.endsWith(".mjs")) {
          // Parse without import/factory execution, then check local dependency closure.
          const module = inspectExtensionModule(content);
          if (name === manifest.entry && !module.hasDefault)
            throw new Error("The ESM entry needs a default factory export.");
          for (const dependency of module.imports) {
            if (dependency.startsWith("node:") || dependency === "bun")
              continue;
            if (!dependency.startsWith("./") && !dependency.startsWith("../"))
              throw new Error(
                `Bundle external dependency ${dependency} into the extension.`,
              );
            const target = join(dirname(name), dependency).replaceAll(
              "\\",
              "/",
            );
            packageRelativePath(target);
            if (!Object.hasOwn(input.files, target))
              throw new Error(`Missing dependency: ${target}`);
          }
        }
      }
      return {
        data: { files, manifest },
        preview: `Создать расширение «${manifest.displayName}» (${manifest.id})\n${files.length} файлов, ${bytes} байт. Установить выключенным, без доверия и запуска кода.`,
        resources: [`extension:${manifest.id}`],
      };
    },
    async (context, { data }) => {
      cancelled(context.signal);
      const directory = await mkdtemp(
        join(tmpdir(), "chisel-extension-author-"),
      );
      const packages = new PackageManagementService();
      let candidate:
        | Awaited<ReturnType<typeof packages.prepareInstall>>
        | undefined;
      try {
        for (const [name, content] of data.files) {
          cancelled(context.signal);
          const path = join(directory, name);
          await mkdir(dirname(path), { recursive: true });
          await writeFile(path, content, {
            flag: "wx",
            signal: context.signal,
          });
        }
        candidate = await packages.prepareInstall(directory, {
          signal: context.signal,
        });
        const result = await packages.commitCandidate(candidate, {
          enabled: false,
          signal: context.signal,
        });
        return {
          output: `Расширение «${data.manifest.displayName}» установлено выключенным. Откройте Настройки → Расширения → ${data.manifest.id} → Доверить и включить.\nDigest: ${candidate.preview.digest}\nКод не выполнялся; доверие не выдано.${
            data.manifest.kind === "ui"
              ? "\nПассивная проверка прошла: манифест, пути, синтаксис ESM и известные импорты. После доверия Settings покажет результат загрузки и регистрации SDK. Откройте беседу, чтобы проверить source.snapshot, отображение и действия."
              : ""
          }`,
          details: {
            extension: {
              id: result.id,
              digest: candidate.preview.digest,
              enabled: false,
              trusted: false,
            },
          },
        };
      } finally {
        await Promise.allSettled([
          ...(candidate ? [packages.abortCandidate(candidate)] : []),
          rm(directory, { recursive: true, force: true }),
        ]);
      }
    },
  );
}
