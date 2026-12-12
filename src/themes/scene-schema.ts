import { z } from "zod";

export const rgb = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const name = z.string().regex(/^[A-Za-z0-9_-]{1,32}$/);
export const objectColors = z
  .record(name, rgb)
  .refine(
    (colors) => Object.keys(colors).length <= 64,
    "В палитре фона допускается до 64 имён.",
  );
const unit = z.number().min(0).max(1);
const coordinate = z.number().min(-2048).max(2048);
const point = z.tuple([coordinate, coordinate]);
const length = z.number().min(0.1).max(1024);
const size = z.tuple([length, length]);
const period = z.int().min(400).max(120000);
const paint = {
  color: z.union([rgb, name]).optional(),
  opacity: unit.optional(),
  motion: z
    .strictObject({
      periodMs: period,
      phase: unit.optional(),
      shift: point.optional(),
      pulse: unit.optional(),
    })
    .optional(),
};
const shape = z.discriminatedUnion("kind", [
  z.strictObject({
    ...paint,
    kind: z.literal("polygon"),
    points: z.array(point).min(3).max(128),
  }),
  z.strictObject({
    ...paint,
    kind: z.literal("line"),
    points: z.array(point).min(2).max(128),
    width: length.optional(),
  }),
  z.strictObject({
    ...paint,
    kind: z.literal("ellipse"),
    center: point,
    radius: size,
    soft: z.boolean().optional(),
  }),
  z.strictObject({
    ...paint,
    kind: z.literal("particles"),
    from: point,
    size,
    travel: point,
    count: z.int().min(1).max(256),
    lifetimeMs: period,
    radius: length.optional(),
    seed: z.int().min(0).max(65535).optional(),
  }),
]);
export const sceneLayers = z
  .array(
    z.strictObject({
      area: z.enum(["above", "below", "left", "right", "full"]).optional(),
      size,
      fit: z.enum(["contain", "stretch"]).optional(),
      align: z.tuple([unit, unit]).optional(),
      shapes: z.array(shape).min(1).max(256),
    }),
  )
  .min(1)
  .max(12);
export function validateLayers(
  value: {
    layers: z.infer<typeof sceneLayers>;
    objectColors?: Record<string, string>;
  },
  context: z.RefinementCtx,
) {
  let shapes = 0,
    points = 0,
    particles = 0,
    coverage = 0;
  for (const [i, layer] of value.layers.entries()) {
    const [w, h] = layer.size;
    const cost = (width: number, height: number) =>
      Math.min(1, width / w) * Math.min(1, height / h);
    for (const [j, item] of layer.shapes.entries()) {
      shapes++;
      if (
        item.color &&
        !item.color.startsWith("#") &&
        !Object.hasOwn(value.objectColors ?? {}, item.color)
      ) {
        context.addIssue({
          code: "custom",
          path: ["layers", i, "shapes", j, "color"],
          message: `Задайте цвет ${item.color} в objectColors.`,
        });
        return;
      }
      // Bound the amount of raster work even for overlapping full-screen layers.
      if (item.kind === "particles") {
        particles += item.count;
        const diameter = 2 * (item.radius ?? 0.5);
        coverage += item.count * cost(diameter, diameter);
      } else if (item.kind === "ellipse") {
        coverage += cost(item.radius[0] * 2, item.radius[1] * 2);
      } else {
        points += item.points.length;
        if (item.kind === "line") {
          const diameter = item.width ?? 1;
          coverage +=
            item.points.length *
            (Math.min(1, diameter / w) + Math.min(1, diameter / h));
        } else {
          const xs = item.points.map(([x]) => x),
            ys = item.points.map(([, y]) => y);
          coverage += cost(
            Math.max(...xs) - Math.min(...xs),
            Math.max(...ys) - Math.min(...ys),
          );
        }
      }
      if (shapes > 256 || points > 2048 || particles > 512 || coverage > 16) {
        context.addIssue({
          code: "custom",
          path: ["layers", i, "shapes", j],
          message:
            "Слишком сложная сцена. Уменьшите число объектов, точек, частиц или площадь перекрытия.",
        });
        return;
      }
    }
  }
}
