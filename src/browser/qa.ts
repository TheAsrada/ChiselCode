import type { Page } from "playwright-core";

export type Check = {
  name: string;
  status: "passed" | "failed" | "skipped" | "uncertain";
  detail: string;
};
export const checkLabel = {
  passed: "Пройдена",
  failed: "Не пройдена",
  skipped: "Не выполнена",
  uncertain: "Неопределённо",
};
export function check(name: string, failures: number, unit: string): Check {
  return {
    name,
    status: failures ? "failed" : "passed",
    detail: `${unit} · ${failures}`,
  };
}
export async function layoutChecks(page: Page): Promise<Check[]> {
  const metrics = await page.evaluate(() => {
    const root = document.documentElement;
    const elements = Array.from(
      document.querySelectorAll("img,button,select,input,textarea"),
    ).slice(0, 201);
    let missing = 0;
    for (const node of elements.slice(0, 200)) {
      if (!node.getClientRects().length) continue;
      if (node.tagName === "IMG") {
        if (!node.hasAttribute("alt")) missing++;
      } else if (
        !node.getAttribute("aria-label") &&
        !node.getAttribute("aria-labelledby") &&
        !node.textContent?.trim() &&
        !(node as HTMLInputElement).labels?.length &&
        !node.getAttribute("title")
      )
        missing++;
    }
    return {
      x: Math.max(0, root.scrollWidth - root.clientWidth),
      y: Math.max(0, root.scrollHeight - root.clientHeight),
      missing,
      partial: elements.length > 200,
    };
  });
  return [
    check("Горизонтальное переполнение", metrics.x, "пикселей"),
    {
      name: "Вертикальная прокрутка",
      status: metrics.y ? "uncertain" : "passed",
      detail: `${metrics.y} px`,
    },
    metrics.partial && !metrics.missing
      ? {
          name: "Доступность",
          status: "uncertain",
          detail: "Проверены первые 200 элементов",
        }
      : check(
          "Доступность",
          metrics.missing,
          "возможных пропусков подписи или alt",
        ),
  ];
}

// Compare area-filtered samples, never declare a visual regression from a pixel delta.
export async function compareImages(
  before: Buffer,
  after: Buffer,
): Promise<Check> {
  const name = "Сравнение снимков";
  const { NativeImage } = await import("@opentui/core");
  const sample = (png: Buffer) => {
    const source = NativeImage.decode(png);
    try {
      const small = source.resize({ width: 96, height: 64, kernel: "area" });
      try {
        return Buffer.from(small.raw().data);
      } finally {
        small.dispose();
      }
    } finally {
      source.dispose();
    }
  };
  if (!before.subarray(16, 24).equals(after.subarray(16, 24)))
    return { name, status: "skipped", detail: "Разные размеры снимков" };
  const a = sample(before),
    b = sample(after);
  let changed = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (
      Math.abs(a.readUInt8(i) - b.readUInt8(i)) +
        Math.abs(a.readUInt8(i + 1) - b.readUInt8(i + 1)) +
        Math.abs(a.readUInt8(i + 2) - b.readUInt8(i + 2)) >
      72
    )
      changed++;
  }
  const percent = (100 * changed) / (a.length / 4);
  return {
    name,
    status: percent > 1 ? "uncertain" : "passed",
    detail: `Изменено ${percent.toFixed(2)}% областей${percent > 1 ? " · проверьте визуально" : ""}`,
  };
}
