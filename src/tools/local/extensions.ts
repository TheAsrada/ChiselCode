import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { z } from "zod";
import {
  EXTENSION_MANIFEST,
  ExternalIdSchema,
} from "../../extensions/external/manifest.js";
import { extensionRecords } from "../../extensions/external/registry.js";
import {
  authorReference,
  packSource,
  stageUpdate,
} from "../../extensions/packages/authoring.js";
import { packageRelativePath } from "../../extensions/packages/paths.js";
import { PackageManagementService } from "../../extensions/packages/service.js";
import { cancelled } from "../../runtime/errors.js";
import { defineTool } from "../handler.js";
import type { ToolPlan } from "../types.js";

type Prepared =
  | { source: true; id: string; path: string; base: string }
  | {
      source: false;
      zip: Uint8Array;
      manifest: ReturnType<typeof packSource>["manifest"];
      update: boolean;
      base?: string;
    };
/** Authoring writes enter the same managed, atomic installer as Settings and the CLI. */
export function createExtensionHandler() {
  return defineTool(
    {
      name: "create_extension",
      description:
        'Passively check and install a self-contained extension, disabled and untrusted. Pass {"files":{"chisel-extension.json":"JSON text","index.mjs":"ESM text","README.md":"optional text"}}. Settings validates SDK registrations after explicit trust. Open a conversation to check the UI and its snapshots. For maintenance use operation:"source" with id and optional path to read an installed manifest or .mjs, then operation:"update" and baseDigest with complete files to stage a ZIP for Settings review. Load extension-creator for current SDK references.',
      effect: "library_write",
      permission: "extensions",
      parallelSafe: false,
    },
    z
      .object({
        operation: z.enum(["install", "update", "source"]).optional(),
        id: ExternalIdSchema.optional(),
        path: z.string().min(1).max(512).optional(),
        baseDigest: z
          .string()
          .regex(/^[0-9a-f]{64}$/)
          .optional(),
        files: z.record(z.string(), z.string()).optional(),
      })
      .strict(),
    async (_context, input): Promise<ToolPlan<Prepared>> => {
      if (input.operation === "source") {
        const id = ExternalIdSchema.parse(input.id),
          path = packageRelativePath(input.path ?? EXTENSION_MANIFEST);
        if (
          input.files ||
          (path !== EXTENSION_MANIFEST && !path.endsWith(".mjs"))
        )
          throw new Error("Укажите manifest или модуль .mjs.");
        const record = (await extensionRecords()).find((row) => row.id === id);
        if (!record || (input.baseDigest && record.digest !== input.baseDigest))
          throw new Error("Пакет отсутствует или выбран другой digest.");
        return {
          data: { source: true, id, path, base: record.digest },
          preview: `Передать модели исходный файл ${path} расширения ${id} (${record.digest}) и перечень файлов без выполнения кода.`,
          resources: [`extension:${id}`],
        };
      }
      if (input.path || input.id || !input.files)
        throw new Error("Передайте полное содержимое пакета в files.");
      const files = Object.entries(input.files);
      if (!files.length || files.length > 32)
        throw new Error("Supply 1–32 extension files.");
      const bytes = files.reduce(
        (total, [, content]) => total + Buffer.byteLength(content),
        0,
      );
      if (bytes > 512 * 1024)
        throw new Error("Extension authoring is limited to 512 KiB.");
      const { manifest, bytes: zip } = packSource(
        new Map(files.map(([name, content]) => [name, Buffer.from(content)])),
      );
      const update = input.operation === "update";
      return {
        data: {
          source: false as const,
          zip,
          manifest,
          update,
          base: input.baseDigest,
        },

        preview: update
          ? `Подготовить обновление ${manifest.id} • ${manifest.version} (${bytes} байт) для проверки в настройках. Без переключения версии, доверия и запуска.`
          : `Создать расширение «${manifest.displayName}» (${manifest.id})\n${files.length} файлов, ${bytes} байт. Установить выключенным, без доверия и запуска кода.`,
        resources: [`extension:${manifest.id}`],
      };
    },
    async (context, { data }) => {
      cancelled(context.signal);
      if (data.source)
        return {
          output: await authorReference(
            data.id,
            data.path,
            data.base,
            context.signal,
          ),
        };
      const directory = await mkdtemp(
        join(tmpdir(), "chisel-extension-author-"),
      );
      const packages = new PackageManagementService();
      let candidate:
        | Awaited<ReturnType<typeof packages.prepareInstall>>
        | undefined;
      try {
        const archive = join(directory, "package.zip");
        await writeFile(archive, data.zip, {
          flag: "wx",
          signal: context.signal,
        });
        if (data.update) {
          const { path, digest } = await stageUpdate(
            data.manifest.id,
            archive,
            data.zip,
            context.signal,
            data.base,
          );
          return {
            output: `Подготовлено обновление ${data.manifest.id}. Настройки → Расширения → Обновить из файла. Проверьте ZIP и подтвердите новый SHA-256. Текущая версия и настройки сохранены.\n${path}\nDigest: ${digest}`,
          };
        }
        candidate = await packages.prepareInstall(archive, {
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
