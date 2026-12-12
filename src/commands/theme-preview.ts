import { writeFile } from "node:fs/promises";
import { z } from "zod";
import { ExternalIdSchema } from "../extensions/external/manifest.js";
import {
  type UiNode,
  UiNodeSchema,
  uiNodeInfo,
} from "../extensions/ui-types.js";
import { validateTheme } from "../themes/catalog.js";
import { framePng } from "../ui/preview-png.js";
import { captureHome } from "../ui/theme-preview.js";

export async function previewTheme(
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
) {
  const source = file ? Bun.file(file) : Bun.stdin;
  const parts: Uint8Array[] = [];
  let total = 0;
  for await (const part of source.stream()) {
    total += part.length;
    if (total > 512 * 1024)
      throw new Error("Превышен лимит данных для кадра (512 КиБ).");
    parts.push(part);
  }
  const data = JSON.parse(
    new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(parts)),
  );
  const theme = options.panel ? undefined : validateTheme(data);
  const panel = options.panel ? previewPanel(data) : undefined;
  const id = ExternalIdSchema.parse(options.id);
  if (options.ascii) process.env.TERM = "dumb";
  const { frame, metrics } = await captureHome(id, theme, {
    width: z.coerce.number().int().min(32).max(220).parse(options.width),
    height: z.coerce.number().int().min(12).max(64).parse(options.height),
    atMs: z.coerce.number().int().min(0).max(120000).parse(options.at),
    reduced: options.reduced,
    panel,
  });
  const text = frame.lines
    .map((line) =>
      line.spans
        .map((span) => span.text)
        .join("")
        .trimEnd(),
    )
    .join("\n");
  const png = await framePng(frame);
  if (options.png)
    await writeFile(options.png, png, { flag: "wx", mode: 0o600 });
  process.stdout.write(
    options.json
      ? JSON.stringify({ metrics, text, png: png.toString("base64") }) + "\n"
      : text + "\n",
  );
}

function previewPanel(value: UiNode) {
  if (uiNodeInfo(value).native)
    throw new Error(
      "Для panel.json передайте содержимое AbovePrompt без native.",
    );
  const node = UiNodeSchema.parse(value);
  function check(item: UiNode) {
    if (
      item.type === "image" ||
      item.type === "markdown" ||
      item.type === "code"
    )
      throw new Error("Предпросмотр panel.json не загружает медиа и разметку.");
    if (item.type === "box") item.children.forEach(check);
  }
  check(node);
  return node;
}
