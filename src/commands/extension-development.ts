import { mkdir, mkdtemp, rm, watch, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import type { Command } from "commander";
import template from "../../examples/extensions/aurora/chisel-extension.json" with {
  type: "json",
};
import main from "../../examples/extensions/aurora/index.mjs" with {
  type: "text",
};
import lights from "../../examples/extensions/aurora/lights.mjs" with {
  type: "text",
};
import { safeExtensionText } from "../extensions/external/loader.js";
import {
  EXTENSION_MANIFEST,
  ExternalIdSchema,
} from "../extensions/external/manifest.js";
import { readAuthorSource } from "../extensions/external/package.js";
import {
  authorReference,
  packSource,
  stageUpdate,
} from "../extensions/packages/authoring.js";
import { inside } from "../extensions/packages/paths.js";
import { PackageManagementService } from "../extensions/packages/service.js";
import { sdkReference } from "../extensions/sdk-reference.js";
import { packageAction } from "./extension-package-output.js";

async function develop(path: string) {
  const source = resolve(path);
  const changes = watch(source, { recursive: true });
  async function check() {
    try {
      const { bytes, manifest } = packSource(await readAuthorSource(source));
      const temp = await mkdtemp(join(tmpdir(), "chisel-dev-"));
      try {
        const zip = join(temp, "build.zip");
        await writeFile(zip, bytes, { flag: "wx" });
        const staged = await stageUpdate(manifest.id, zip, bytes);
        console.log(
          `${manifest.id} · ${staged.digest} · Настройки → Расширения → Обновить из файла\n${staged.path}`,
        );
      } finally {
        await rm(temp, { recursive: true, force: true });
      }
    } catch (error) {
      console.error(
        safeExtensionText(
          error instanceof Error ? error.message : "Ошибка проверки.",
        ),
      );
    }
  }
  console.log("Проверка изменений включена. Ctrl+C завершает наблюдение.");
  await check();
  for await (const _event of changes) await check();
}

export function registerDevelopment(program: Command, extensions: Command) {
  extensions
    .command("preview [file]")
    .description(
      "Кадр главной OpenTUI из theme.json или stdin без запуска расширения",
    )
    .option("--id <id>", "ID пакета", "preview.theme")
    .option("--width <columns>", "Ширина терминала", "120")
    .option("--height <rows>", "Высота терминала", "40")
    .option("--at <ms>", "Время от начала анимации", "0")
    .option("--reduced", "Минимум движения")
    .option("--ascii", "Запасные кадры ASCII")
    .option("--panel", "UiNode над редактором на палитре Monochrome")
    .option("--png <path>", "Записать новый PNG")
    .option("--json", "Вернуть кадр, PNG и измерения в JSON")
    .action(
      packageAction(
        program,
        async (
          file: string | undefined,
          options: {
            id: string;
            width: string;
            height: string;
            at: string;
            reduced?: boolean;
            ascii?: boolean;
            panel?: boolean;
            png?: string;
            json?: boolean;
          },
        ) => {
          const { previewTheme } = await import("./theme-preview.js");
          await previewTheme(file, {
            ...options,
            json: options.json || program.opts().json,
          });
        },
      ),
    );
  extensions
    .command("source <id> [file]")
    .description(
      "Показать манифест, модуль, README.md, theme.json или panel.json без запуска",
    )
    .action(
      packageAction(program, async (id: string, path?: string) => {
        console.log(await authorReference(id, path));
      }),
    );
  extensions
    .command("sdk [topic]")
    .description("Возможности, схемы и TypeScript текущего SDK")
    .action(
      packageAction(program, async (topic?: string) => {
        console.log(sdkReference(topic));
      }),
    );
  extensions
    .command("init <directory>")
    .requiredOption("--id <id>", "Идентификатор автора и пакета")
    .option("--minimal", "Только manifest и точка входа")
    .description("Создать расширение по образцу Авроры")
    .action(
      packageAction(
        program,
        async (path: string, options: { id: string; minimal?: boolean }) => {
          const id = ExternalIdSchema.parse(options.id);
          const manifest = options.minimal
            ? {
                schemaVersion: 1,
                apiVersion: 1,
                version: "1.0.0",
                id,
                displayName: id,
                entry: "index.mjs",
              }
            : { ...template, id };
          await mkdir(path);
          await writeFile(
            join(path, EXTENSION_MANIFEST),
            JSON.stringify(manifest, null, 2) + "\n",
            { flag: "wx" },
          );
          await writeFile(
            join(path, "index.mjs"),
            options.minimal
              ? "export default ({ manifest }) => ({ ...manifest, activate(ctx) {} });\n"
              : main,
            { flag: "wx" },
          );
          if (!options.minimal)
            await writeFile(join(path, "lights.mjs"), lights, { flag: "wx" });
          console.log(resolve(path));
        },
      ),
    );
  extensions
    .command("pack <directory> <zip>")
    .description("Пассивно проверить готовый ESM и собрать ZIP")
    .action(
      packageAction(program, async (path: string, zip: string) => {
        if (!/\.zip$/i.test(zip) || inside(resolve(path), resolve(zip)))
          throw new Error("Укажите новый ZIP за пределами исходной папки.");
        const { bytes } = packSource(await readAuthorSource(path));
        await writeFile(zip, bytes, { flag: "wx", mode: 0o600 });
        const result = await new PackageManagementService().inspectSource(zip);
        console.log(
          `${result.manifest.id} · ${result.digest} · ${resolve(zip)}`,
        );
      }),
    );
  extensions
    .command("dev <directory>")
    .description(
      "Готовить изменения установленного пакета к подтверждению в OpenTUI",
    )
    .action(packageAction(program, develop));
}
