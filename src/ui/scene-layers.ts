import type { SceneLayer, ScenePoint } from "../extension-sdk/themes.js";
import { sceneNoise } from "./home-backdrops.js";

export type ControlBounds = {
  left: number;
  top?: number;
  right: number;
  bottom: number;
};
type Rect = { left: number; top: number; right: number; bottom: number };
type Plot = (x: number, y: number, alpha: number, color?: string) => void;

/** All coordinates below are square Braille dots (2 × 4 per cell). */
export function drawLayers(
  layers: readonly SceneLayer[],
  seconds: number,
  width: number,
  height: number,
  controls: Rect,
  plot: Plot,
) {
  const regions = {
    full: { left: 0, top: 0, right: width, bottom: height },
    above: { left: 0, top: 0, right: width, bottom: controls.top },
    below: { left: 0, top: controls.bottom, right: width, bottom: height },
    left: { left: 0, top: 0, right: controls.left, bottom: height },
    right: { left: controls.right, top: 0, right: width, bottom: height },
  };
  for (const layer of layers) {
    const { left, top, right, bottom } = regions[layer.area ?? "full"];
    if (left >= right || top >= bottom) continue;
    const [w, h] = layer.size;
    const scale = Math.min((right - left) / w, (bottom - top) / h);
    const sx = layer.fit === "stretch" ? (right - left) / w : scale;
    const sy = layer.fit === "stretch" ? (bottom - top) / h : scale;
    const ox = left + (right - left - w * sx) * (layer.align?.[0] ?? 0.5);
    const oy = top + (bottom - top - h * sy) * (layer.align?.[1] ?? 0.5);
    for (const shape of layer.shapes) {
      const motion = shape.motion;
      const phase = motion
        ? 2 *
          Math.PI *
          ((seconds * 1000) / motion.periodMs + (motion.phase ?? 0))
        : 0;
      const wave = Math.sin(phase);
      const alpha =
        (shape.opacity ?? 1) *
        (1 - (motion?.pulse ?? 0) * (0.5 - 0.5 * Math.cos(phase)));
      const tx = ox + sx * wave * (motion?.shift?.[0] ?? 0);
      const ty = oy + sy * wave * (motion?.shift?.[1] ?? 0);
      const point = ([x, y]: ScenePoint): ScenePoint => [
        tx + x * sx,
        ty + y * sy,
      ];
      const paint = (x: number, y: number, a: number) => {
        if (
          x >= controls.left &&
          x < controls.right &&
          y >= controls.top &&
          y < controls.bottom
        )
          return;
        plot(x, y, a * alpha, shape.color);
      };
      const clip = { left, top, right, bottom };
      if (shape.kind === "ellipse") {
        ellipse(
          clip,
          paint,
          ...point(shape.center),
          shape.radius[0] * sx,
          shape.radius[1] * sy,
          1,
          shape.soft,
        );
      } else if (shape.kind === "particles") {
        for (let i = 0; i < shape.count; i++) {
          const seed = i + (shape.seed ?? 0);
          const age =
            (sceneNoise(seed, 31) +
              ((seconds * 1000) / shape.lifetimeMs) *
                (0.72 + 0.56 * sceneNoise(seed, 53))) %
            1;
          const x =
            shape.from[0] +
            shape.size[0] * sceneNoise(seed, 7) +
            age * shape.travel[0];
          const y =
            shape.from[1] +
            shape.size[1] * sceneNoise(seed, 17) +
            age * shape.travel[1];
          const radius = Math.max(
            0.75,
            (shape.radius ?? 0.5) * scale * (0.65 + 0.7 * sceneNoise(seed, 29)),
          );
          ellipse(
            clip,
            paint,
            tx + x * sx,
            ty + y * sy,
            radius,
            radius,
            Math.sin(age * Math.PI) ** 0.6,
          );
        }
      } else if (shape.kind === "polygon") {
        polygon(clip, paint, shape.points.map(point));
      } else {
        const radius = Math.max(0.55, ((shape.width ?? 1) * scale) / 2);
        let [x, y] = point(shape.points[0]!);
        ellipse(clip, paint, x, y, radius, radius, 1);
        for (const next of shape.points.slice(1)) {
          const [u, v] = point(next);
          const length = Math.hypot(u - x, v - y);
          if (!length) continue;
          const dx = (radius * (y - v)) / length,
            dy = (radius * (u - x)) / length;
          polygon(clip, paint, [
            [x + dx, y + dy],
            [x - dx, y - dy],
            [u - dx, v - dy],
            [u + dx, v + dy],
          ]);
          ellipse(clip, paint, u, v, radius, radius, 1);
          x = u;
          y = v;
        }
      }
    }
  }
}

type Paint = (x: number, y: number, a: number) => void;
function ellipse(
  { left, top, right, bottom }: Rect,
  paint: Paint,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  opacity: number,
  soft = false,
) {
  rx = Math.max(0.75, rx);
  ry = Math.max(0.75, ry);
  for (
    let y = Math.max(top, Math.floor(cy - ry));
    y < Math.min(bottom, cy + ry);
    y++
  ) {
    const dy = ((y + 0.5 - cy) / ry) ** 2;
    if (dy > 1) continue;
    const span = rx * Math.sqrt(1 - dy);
    for (
      let x = Math.max(left, Math.ceil(cx - span - 0.5));
      x < Math.min(right, cx + span - 0.5);
      x++
    ) {
      const light = soft ? (1 - dy - ((x + 0.5 - cx) / rx) ** 2) ** 2 : 1;
      paint(x, y, opacity * light);
    }
  }
}

/** Even-odd scanline fill. Offscreen coordinates never extend the raster loops. */
function polygon(
  { left, top, right, bottom }: Rect,
  paint: Paint,
  points: readonly ScenePoint[],
) {
  const ys = points.map((p) => p[1]);
  const start = Math.max(top, Math.floor(Math.min(...ys)));
  const end = Math.min(bottom, Math.max(...ys));
  const intersections: number[] = [];
  for (let y = start; y < end; y++) {
    intersections.length = 0;
    let [x0, y0] = points.at(-1)!;
    for (const [x1, y1] of points) {
      if (y0 > y + 0.5 !== y1 > y + 0.5)
        intersections.push(x0 + ((y + 0.5 - y0) * (x1 - x0)) / (y1 - y0));
      x0 = x1;
      y0 = y1;
    }
    intersections.sort((a, b) => a - b);
    for (let i = 1; i < intersections.length; i += 2) {
      const limit = Math.min(right, intersections[i]! - 0.5);
      for (
        let x = Math.max(left, Math.ceil(intersections[i - 1]! - 0.5));
        x < limit;
        x++
      )
        paint(x, y, 1);
    }
  }
}
