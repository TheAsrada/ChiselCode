import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { z } from "zod";
import {
  EXTENSION_MANIFEST,
  ExternalIdSchema,
} from "../../extensions/external/manifest.js";
import {
  packageDigest,
  readableAuthorFile,
} from "../../extensions/external/package.js";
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
import { FrameOptions, previewDraft } from "./extension-preview.js";

const digest = z.string().regex(/^[0-9a-f]{64}$/);
type Draft = {
  files: Record<string, string>;
  digest: string;
  id: string;
  base?: string;
};
type Prepared =
  | { source: true; id: string; path: string; base: string }
  | {
      source: false;
      zip: Uint8Array;
      manifest: ReturnType<typeof packSource>["manifest"];
      update: boolean;
      draft?: Draft;
      frame?: FrameOptions;
      path?: string;
      base?: string;
    };
/** Authoring writes enter the same managed, atomic installer as Settings and the CLI. */
export function createExtensionHandler() {
  // One bounded, private draft per tool runtime. Never persist an approval or executable state.
  let last: Draft | undefined;
  return defineTool(
    {
      name: "create_extension",
      description:
        'Load extension-creator. First preview a draft: {operation:"preview",files:{"chisel-extension.json":"JSON text","index.mjs":"ESM text","README.md":"text","theme.json":"ThemeContribution JSON"}}. Passively checks any package. Captures OpenTUI from theme.json or panel.json (AbovePrompt UiNode), never runs package JS. Review the screenshot and repeat preview with draftDigest, frame:{width,height,atMs,ascii,reduced}, and optionally changed files only or edits:[{path,before,after}] (unique literal matches in the draft). Finalize exact bytes with {operation:"install",draftDigest} (disabled, untrusted). To maintain an installed package call {operation:"source",id,path?}, then {operation:"update",id,baseDigest,draftDigest} or {operation:"update",id,baseDigest,files} with all files. ID must match manifest. Update stages a ZIP for Settings review. Fix errors under the same ID.',
      effect: "library_write",
      permission: "extensions",
      parallelSafe: false,
    },
    z
      .object({
        operation: z
          .enum(["install", "update", "source", "preview"])
          .optional(),
        id: ExternalIdSchema.optional(),
        path: z.string().min(1).max(512).optional(),
        baseDigest: digest.optional(),
        draftDigest: digest.optional(),
        frame: FrameOptions.optional(),
        edits: z
          .array(
            z.strictObject({
              path: z.string().min(1).max(512),
              before: z.string().min(1).max(65536),
              after: z.string().max(65536),
            }),
          )
          .min(1)
          .max(32)
          .optional(),
        files: z.record(z.string(), z.string()).optional(),
      })
      .strict(),
    async (_context, input): Promise<ToolPlan<Prepared>> => {
      if (
        input.edits &&
        (input.operation !== "preview" || !input.draftDigest || input.files)
      )
        throw new Error(
          "Для точечных исправлений передайте preview с draftDigest и edits без files.",
        );
      if (input.operation === "source") {
        const id = ExternalIdSchema.parse(input.id),
          path = packageRelativePath(input.path ?? EXTENSION_MANIFEST);
        if (
          input.frame ||
          input.files ||
          input.draftDigest ||
          !readableAuthorFile(path)
        )
          throw new Error(
            "Для source укажите id и при необходимости path (манифест, .mjs, README.md, theme.json, panel.json) и baseDigest.",
          );
        const record = (await extensionRecords()).find((row) => row.id === id);
        if (!record || (input.baseDigest && record.digest !== input.baseDigest))
          throw new Error("Пакет отсутствует или выбран другой digest.");
        return {
          data: { source: true, id, path, base: record.digest },
          preview: `Передать модели исходный файл ${path} расширения ${id} (${record.digest}) и перечень файлов без выполнения кода.`,
          resources: [`extension:${id}`],
        };
      }
      const preview = input.operation === "preview";
      const update = input.operation === "update";
      if (!preview && (input.path || input.frame))
        throw new Error(
          "path доступен для source и preview, frame только для preview.",
        );
      const previous = input.draftDigest ? last : undefined;
      if (input.draftDigest && previous?.digest !== input.draftDigest)
        throw new Error(
          "Черновик недоступен. Повторите preview с полным files в этом ходе.",
        );
      if (previous && input.files && !preview)
        throw new Error(
          "Для изменения черновика повторите preview с draftDigest и исправленными файлами.",
        );
      if (!previous && !input.files)
        throw new Error(
          "Передайте полный пакет в files или draftDigest последнего preview.",
        );
      const contents = { ...previous?.files, ...input.files };
      for (const { path, before, after } of input.edits ?? []) {
        const source = Object.hasOwn(contents, path)
          ? contents[path]
          : undefined;
        if (source === undefined)
          throw new Error("В черновике нет файла " + path);
        const start = source.indexOf(before);
        if (start === -1 || start !== source.lastIndexOf(before))
          throw new Error(
            "Укажите единственное точное совпадение before в " + path,
          );
        contents[path] =
          source.slice(0, start) + after + source.slice(start + before.length);
      }
      const files = Object.entries(contents);
      if (!files.length || files.length > 32)
        throw new Error("Передайте от 1 до 32 файлов расширения.");
      const bytes = files.reduce(
        (total, [, content]) => total + Buffer.byteLength(content),
        0,
      );
      if (bytes > 512 * 1024)
        throw new Error("Размер пакета превышает 512 КиБ.");
      const source = new Map(
        files.map(([name, content]) => [name, Buffer.from(content)]),
      );
      const { manifest, bytes: zip } = packSource(source);
      if (
        (input.id && input.id !== manifest.id) ||
        (previous && previous.id !== manifest.id)
      )
        throw new Error(
          "ID не совпадает с id в chisel-extension.json. Сохраните прежний ID пакета.",
        );
      if (
        previous?.base &&
        input.baseDigest &&
        previous.base !== input.baseDigest
      )
        throw new Error(
          "Черновик создан для другой версии. Повторите source и preview.",
        );
      let base = input.baseDigest ?? previous?.base;
      if (base && !update && !preview)
        throw new Error("Для baseDigest укажите operation: update.");
      if (update || base) {
        const current = (await extensionRecords()).find(
          (row) => row.id === manifest.id,
        );
        if (!current)
          throw new Error(
            "Нет выбранной версии для обновления. Проверьте id через source.",
          );
        if (base && base !== current.digest)
          throw new Error(
            "Исходная версия изменилась. Повторите source и перенесите изменения на новый baseDigest.",
          );
        base = current.digest;
      }
      const path = preview
        ? (input.path ??
          ["theme.json", "panel.json"].find((name) => source.has(name)))
        : undefined;
      if (
        path &&
        (!(path === "theme.json" || path === "panel.json") || !source.has(path))
      )
        throw new Error(
          "Для кадра нужен файл theme.json или panel.json в files.",
        );
      if (!path && input.frame)
        throw new Error(
          "Для frame включите theme.json или panel.json в files.",
        );
      if (path === "theme.json" && manifest.kind === "ui")
        throw new Error("Темы доступны стандартным расширениям без kind.");
      const hash = packageDigest(source);
      return {
        data: {
          source: false,
          zip,
          manifest,
          update,
          base,
          ...(preview
            ? {
                draft: { files: contents, digest: hash, id: manifest.id, base },
                path,
                frame: input.frame,
              }
            : {}),
        },
        preview:
          (preview
            ? `Проверить черновик ${manifest.id} • ${manifest.version} (${bytes} байт) без установки и запуска пакета.${path ? ` Снять кадр OpenTUI из ${path} и передать модели.` : ""}`
            : update
              ? `Подготовить обновление ${manifest.id} • ${manifest.version} (${bytes} байт) для проверки в настройках. Без переключения версии, доверия и запуска.`
              : `Создать расширение «${manifest.displayName}» (${manifest.id})\n${files.length} файлов, ${bytes} байт. Установить выключенным, без доверия и запуска кода.`) +
          `\nSHA-256: ${hash}`,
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
        if (data.draft) {
          const { draft, path } = data;
          const report = path
            ? await previewDraft(
                context,
                directory,
                draft.id,
                path,
                draft.files[path]!,
                data.frame ?? {},
              )
            : "Нет theme.json или panel.json. Проверены только манифест, пути, синтаксис ESM и известные импорты. Для визуальной проверки добавьте данные и повторите preview.";
          cancelled(context.signal);
          last = draft;
          return {
            output: `Проверен черновик ${draft.id}, без установки и исполнения пакета.\ndraftDigest: ${draft.digest}\n${report}\nПовторите preview с draftDigest и изменёнными файлами или завершите ${draft.base ? "update с прежним baseDigest" : "install"} с draftDigest без files.`,
          };
        }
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
