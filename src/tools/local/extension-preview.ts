import { join } from "node:path";
import { execa } from "execa";
import { z } from "zod";
import { cancelled } from "../../runtime/errors.js";
import { THEME_PREVIEW } from "../image-output.js";
import type { ToolContext } from "../types.js";

export const FrameOptions = z.strictObject({
  width: z.int().min(32).max(220).optional(),
  height: z.int().min(12).max(64).optional(),
  atMs: z.int().min(0).max(120000).optional(),
  ascii: z.boolean().optional(),
  reduced: z.boolean().optional(),
});
export type FrameOptions = z.infer<typeof FrameOptions>;

/** Re-enter only our own CLI, with a private empty cwd and JSON on stdin.
 * Do not launch the current script (tests, integrations) or resolve a user PATH command. */
export async function previewDraft(
  context: ToolContext,
  directory: string,
  id: string,
  file: string,
  input: string,
  frame: FrameOptions,
) {
  const {
    width = 120,
    height = 40,
    atMs = 0,
    ascii = false,
    reduced = false,
  } = frame;
  const entry =
    Bun.embeddedFiles.length > 0
      ? []
      : [
          import.meta.path.endsWith(".ts")
            ? join(import.meta.dir, "../../cli.ts")
            : import.meta.path,
        ];
  const result = await execa(
    process.execPath,
    [
      ...entry,
      "extensions",
      "preview",
      "--json",
      "--id",
      id,
      "--width",
      String(width),
      "--height",
      String(height),
      "--at",
      String(atMs),
      ...(ascii ? ["--ascii"] : []),
      ...(reduced ? ["--reduced"] : []),
      ...(file === "panel.json" ? ["--panel"] : []),
    ],
    {
      input,
      cwd: directory,
      extendEnv: false,
      env: {
        SYSTEMROOT: process.env.SYSTEMROOT,
        HOME: directory,
        USERPROFILE: directory,
        TEMP: directory,
        TMP: directory,
        LANG: "C.UTF-8",
        TERM: ascii ? "dumb" : "xterm-256color",
      },
      cancelSignal: context.signal,
      timeout: 15000,
      maxBuffer: 2 * 1024 * 1024,
      reject: false,
      windowsHide: true,
    },
  );
  cancelled(context.signal);
  if (result.failed) {
    let failure: unknown;
    try {
      failure = JSON.parse(result.stdout);
    } catch {
      /* No response on timeout or native loading failure. */
    }
    const reason = z.object({ reason: z.string() }).safeParse(failure);
    throw new Error(
      reason.success
        ? reason.data.reason
        : "Не удалось снять кадр OpenTUI. Проверьте установку CLI и native renderer.",
    );
  }
  const { metrics, text, png } = JSON.parse(result.stdout) as {
    metrics: {
      backdrop: boolean;
      visible: number;
      colors: number;
      changed64: number;
      changed512: number;
    };
    text: string;
    png: string;
  };
  const offered = await context.offerToolImage?.(THEME_PREVIEW, {
    mimeType: "image/png",
    bytes: Buffer.from(png, "base64"),
  });
  const report = metrics.backdrop
    ? `Фон: ${metrics.visible} непустых ячеек, ${metrics.colors} цветов. Изменилось через 64 мс: ${metrics.changed64}, через 512 мс: ${metrics.changed512}.`
    : "Фон скрыт (размер, режим движения или настройки темы).";
  return [
    `OpenTUI · ${file} · ${width}×${height} · ${atMs} мс${ascii ? " · ASCII" : ""}. ${offered ? "PNG передан для следующего запроса." : "Снимок в виде текста."}`,
    report,
    "Проверь композицию, контраст и движение. Сравни другое время или размер через preview. Кадр из JSON, регистрация и действия JS не проверены.",
    ...(offered ? [] : [text]),
  ].join("\n");
}
