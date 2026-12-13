import {
  type HomeBackdrop,
  type Illuminate,
  sceneNoise,
} from "./home-backdrops.js";

type Dot = Parameters<HomeBackdrop>[1];
const TAU = Math.PI * 2;
const bulbs = ["gold", "ruby", "ice", "gold", "ice", "ruby"];

/** Cell backgrounds approximate radial light independently of the Braille mask.
 * Keep just the brightest source at each cell to reuse the existing color ramps. */
export function createGlow(width: number, height: number) {
  const levels = new Uint8Array(width * height);
  const names = Array<string>(levels.length);
  const illuminate: Illuminate = (x, y, radius, brightness, object) => {
    for (
      let row = Math.max(0, Math.floor((y - radius) / 4));
      row < height && row * 4 < y + radius;
      row++
    ) {
      for (
        let col = Math.max(0, Math.floor((x - radius) / 2));
        col < width && col * 2 < x + radius;
        col++
      ) {
        const d2 =
          ((col * 2 + 0.5 - x) ** 2 + (row * 4 + 1.5 - y) ** 2) / radius ** 2;
        if (d2 >= 1) continue;
        const level = Math.round(brightness * (1 - d2) ** 2);
        const index = row * width + col;
        if (level > (levels[index] ?? 0)) {
          levels[index] = level;
          names[index] = object;
        }
      }
    }
  };
  return { levels, names, illuminate };
}

/** Each tier has its own snowy tips and a sagging string of stationary lights. */
function christmasTree(
  dot: Dot,
  x: number,
  ground: number,
  height: number,
  t: number,
  illuminate?: Illuminate,
) {
  const top = ground - height;
  const radius = Math.max(2, Math.round(height * 0.073));
  const crown = top + radius * 2;
  const tiers = Math.max(2, Math.min(7, Math.round(height / 16)));
  const step = (ground - crown - 2) / tiers;
  for (let dy = 0; dy < step; dy++)
    for (let dx = -1; dx <= 1; dx++) dot(x + dx, ground - dy, 12, "cabin");

  for (let k = 1; k <= tiers; k++) {
    const y = crown + step * k;
    const r = Math.round(height * 0.34 * (0.13 + (0.87 * k) / tiers));
    const spread = step * (k === 1 ? 1 : 1.45);
    for (let dx = -r; dx <= r; dx++) {
      const a = Math.abs(dx / r);
      const tip = Math.cos(dx * 1.1 + k) * Math.min(step * 0.1, 1.5);
      const edge = y - step * 0.23 * (1 - a) + tip;
      const start = y - spread * (1 - a ** 1.45);
      for (let py = Math.round(start); py <= edge; py++) {
        const grain = sceneNoise(dx + 100, py);
        if (grain < 0.18) continue;
        const light = 6 + 7 * grain + 4 * Math.sin((py - a * step + k) * 0.7);
        dot(x + dx, py, light, "fir");
      }
      dot(x + dx, edge, 15, "fir");
      if (a > 0.53 && tip < 0.4 && height > 30)
        dot(x + dx, edge - 1, 18, "frost");
    }
    const span = Math.max(2, Math.floor(r * 0.74));
    const wire = (u: number) =>
      y - step * (0.37 + u * u * 0.29 + u * (k % 2 ? 0.22 : -0.22));
    for (let dx = -span; dx <= span; dx++)
      dot(x + dx, wire(dx / span), 14, "gold");
    const count = Math.max(1, Math.round((span * 2) / (height > 80 ? 8 : 6)));
    for (let i = 0; i <= count; i++) {
      const u = (i * 2) / count - 1;
      const bx = Math.round((x + u * span) / 2) * 2;
      const by = Math.round(wire(u));
      const wave = 0.5 + 0.5 * Math.cos(t * 2.7 - u * 3 - k * 1.4);
      const light = 16 + 8 * wave;
      const color = bulbs[(i + 2 * k) % bulbs.length] ?? "gold";
      illuminate?.(bx + 0.5, by + 0.5, 6, 1 + 7 * wave ** 2, color);
      dot(bx, by, light, color);
      dot(bx, by + 1, light, color);
      if (height >= 36) {
        dot(bx + 1, by, light, color);
        dot(bx + 1, by + 1, light, color);
        if (wave > 0.65) {
          dot(bx - 1, by, light - 2, color);
          dot(bx, by - 1, light - 2, color);
          dot(bx + 1, by + 2, light - 2, color);
          dot(bx + 2, by + 1, light - 2, color);
        }
      }
    }
  }

  // A four-pointed star, with a second, shorter pair of diagonal rays.
  const shine = 0.5 + 0.5 * Math.cos(t * 2.2);
  illuminate?.(x, top + radius, radius * 2.4, 3 + 4 * shine, "star");
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const d = Math.hypot(dx, dy) / radius;
      if (
        d < 0.39 ||
        dx === 0 ||
        dy === 0 ||
        (Math.abs(dx) === Math.abs(dy) && d < 0.78)
      )
        dot(x + dx, top + radius + dy, 24 - (1 - shine) * d * 10, "star");
    }
  }
}

function presents(dot: Dot, x: number, ground: number) {
  for (const [offset, w, h, paper] of [
    [0, 12, 10, "ruby"],
    [13, 10, 7, "ice"],
  ] as const) {
    const cx = x + offset;
    for (let dx = -w / 2; dx <= w / 2; dx++) {
      for (let dy = 0; dy < h; dy++) {
        const ribbon = Math.abs(dx) < 1 || dy === h - 3;
        dot(cx + dx, ground - dy, ribbon ? 23 : 19, ribbon ? "gold" : paper);
      }
    }
    for (let i = 0; i < 20; i++) {
      const a = (i * TAU) / 20;
      dot(
        cx + 4 * Math.sin(a),
        ground - h - 1 + 1.6 * Math.sin(a * 2),
        22,
        "gold",
      );
    }
  }
}

function cottage(
  dot: Dot,
  x: number,
  ground: number,
  w: number,
  t: number,
  illuminate?: Illuminate,
) {
  const roof = ground - w * 0.34;
  const peak = roof - w * 0.28;
  const chimney = x + w * 0.27;
  for (let i = 0; i < w * 0.46; i++) {
    const age = i / w;
    const drift = age * w * (0.4 + 0.17 * Math.sin(16 * age - 1.6 * t));
    dot(chimney + drift, peak - i, 11 - 20 * age, "drift");
    dot(chimney + drift + 2, peak - i, 7 - 14 * age, "drift");
  }
  for (let dy = 0; dy < w * 0.19; dy++)
    for (let dx = 0; dx < w * 0.08; dx++)
      dot(chimney + dx, peak + dy, 13, "cabin");
  for (let dx = -w / 2; dx <= w / 2; dx++) {
    const u = dx / w;
    const edge = peak + w * Math.min(0.28, Math.abs(u + 0.16) * 0.82);
    const eave = peak + w * Math.max(0, u - 0.16) * 0.82;
    if (Math.abs(u) < 0.43) {
      for (let py = ground; py >= edge; py -= 3)
        dot(x + dx, py, u < 0.18 ? 13 : 9, "cabin");
    }
    if (u > -0.16) {
      for (let py = eave; py <= edge; py++) dot(x + dx, py, 12, "drift");
      dot(x + dx, eave, 19, "frost");
    }
    dot(x + dx, edge, 21, "snow");
    dot(x + dx, edge - 1, 19, "snow");
    dot(x + dx, ground, 15, "drift");
  }
  for (const u of [-0.29, 0.28]) {
    const light = 22 + 2 * Math.sin(t * 2.4 + u * 5);
    const size = Math.max(1, Math.floor(w * 0.074));
    illuminate?.(
      x + u * w,
      ground - w * 0.18,
      size * 2.6,
      light - 15,
      "windows",
    );
    for (let dx = -size; dx <= size; dx++)
      for (let dy = -size; dy <= size; dy++)
        if ((dx && dy) || size < 3)
          dot(x + u * w + dx, ground - w * 0.18 + dy, light, "windows");
  }
  for (let dx = -w * 0.11; dx <= 0; dx++)
    dot(x + dx, ground - w * 0.23, 18, "cabin");
  for (let dy = 0; dy < w * 0.23; dy++) {
    dot(x - w * 0.11, ground - dy, 18, "cabin");
    dot(x, ground - dy, 18, "cabin");
    dot(x + w * 0.17, ground - dy, 15, "cabin");
  }
  dot(x - w * 0.03, ground - w * 0.1, 21, "gold");
  dot(x - w * 0.16, peak + w * 0.17, 24, "windows");
}

function sky(
  dot: Dot,
  width: number,
  top: number,
  t: number,
  illuminate?: Illuminate,
) {
  const r = Math.min(14, Math.floor(top * 0.32));
  const moonX = width * 0.86;
  const moonY = top * 0.52;
  // Two ribbons of polar light recede behind the crescent.
  for (let x = 0; x < width; x++) {
    const u = x / width;
    for (let band = 0; band < 2; band++) {
      const phase = u * 10 + t * 0.26 + band * 1.7;
      const y =
        top *
        (0.56 +
          0.21 * Math.sin(phase) +
          0.08 * Math.sin(phase * 2.2 - t * 0.5));
      const glow =
        Math.sin(u * Math.PI) ** 0.7 *
        (6 + 4 * Math.cos(phase * 1.6 - t * 0.6));
      const length = top * (0.18 + sceneNoise(x, 19) * 0.26);
      for (let i = 0; i < length; i++) {
        if ((x - moonX) ** 2 + (y - i - moonY) ** 2 > r * r)
          dot(x, y - i, glow * (1 - i / length), band ? "violet" : "aurora");
      }
    }
  }
  // A single shooting star crosses the left sky between long quiet intervals.
  const flight = (t + 0.6) % 12;
  if (flight < 2 && top > 16) {
    for (let i = 0; i < 32; i++) {
      const progress = flight - i * 0.014;
      if (progress > 0)
        dot(
          width * (0.37 - progress * 0.14),
          top * (0.12 + progress * 0.35),
          24 * Math.sin((flight * Math.PI) / 2) * (1 - i / 32) ** 2,
          "star",
        );
    }
  }
  if (r < 2) return;
  illuminate?.(moonX, moonY, r * 1.9, 2.4, "moon");
  for (let dy = -r; dy <= r; dy++)
    for (let dx = -r; dx <= r; dx++)
      if (
        Math.hypot(dx, dy) <= r &&
        Math.hypot(dx - r * 0.43, dy + r * 0.3) > r * 0.91
      )
        dot(moonX + dx, moonY + dy, 21, "moon");
}

export const newYear: HomeBackdrop = (
  { width, height, controls, time, illuminate },
  dot,
) => {
  const below = height - controls.bottom;
  const ground = height - Math.min(16, Math.floor(below * 0.22));
  const gap = ground - controls.bottom;
  // Fit the cone against the bottom left corner of the actual editor.
  const treeHeight = Math.floor(
    Math.min(
      148,
      width * 0.48,
      ground - 6,
      Math.max(gap - 2, (controls.left - 16) / 0.72 + gap / 2),
    ),
  );
  const treeX = Math.round(
    treeHeight < gap ? width * 0.18 : treeHeight * 0.35 + 5,
  );
  const houseWidth = Math.floor(
    Math.min(
      68,
      width * 0.24,
      Math.max(gap * 1.38, width - controls.right - 8),
    ),
  );
  const houseX =
    width - (houseWidth * 0.64 < gap ? width * 0.17 : houseWidth * 0.5 + 4);
  sky(dot, width, controls.top, time, illuminate);

  for (let px = 0; px < width; px++) {
    const u = px / width;
    for (let k = 0; k < 4; k++) {
      const hill =
        ground + below * (0.053 * k + 0.045 * Math.sin(u * 11 + k * 2) - 0.07);
      const glint = (0.5 + 0.5 * Math.cos(u * 22 + time * 1.3 + k * 2)) ** 12;
      dot(px, hill, 13 - k * 2 + 6 * glint, "drift");
      if (sceneNoise(px, k) > 0.73) dot(px, hill + 2, 7, "drift");
    }
  }
  for (let i = 0; i < width / 8; i++) {
    const px = i * 8 + Math.floor(sceneNoise(i, 54) * 6);
    if (
      Math.abs(px - treeX) < treeHeight * 0.38 ||
      Math.abs(px - houseX) < houseWidth * 0.58
    )
      continue;
    const size = gap * (0.14 + 0.61 * sceneNoise(i, 39));
    for (let dy = 0; dy < size; dy++) {
      const spread = dy * (0.09 + 0.16 * (((dy * 4) / size) % 1));
      for (let dx = -spread; dx <= spread; dx++)
        dot(px + dx, ground - size + dy - 4, 5 + (size / gap) * 7, "forest");
    }
  }
  if (treeHeight >= 10)
    christmasTree(dot, treeX, ground, treeHeight, time, illuminate);
  if (treeHeight >= 56 && gap >= 18)
    presents(dot, treeX + Math.round(treeHeight * 0.28), ground + 4);
  if (houseWidth >= 14)
    cottage(dot, houseX, ground, houseWidth, time, illuminate);
  const wind = Math.sin(time * 0.44) * 6;
  const count = Math.min(390, Math.ceil((width * height) / 156));
  for (let i = 0; i < count; i++) {
    const depth = sceneNoise(i, 89);
    const phase = sceneNoise(i, 53) * TAU;
    const py = (sceneNoise(i, 131) * height + time * (3 + depth * 10)) % height;
    const sway = Math.sin(time * 0.8 + phase) * 3 + wind;
    const px = (sceneNoise(i, 21) * width + sway * depth + width) % width;
    const light = (7 + depth * 13) * Math.min(1, py / 6, (height - py) / 6);
    dot(px, py, light, "snow");
    if (depth > 0.91) {
      dot(px - 1, py, light * 0.72, "snow");
      dot(px + 1, py, light * 0.72, "snow");
      dot(px, py - 1, light * 0.72, "snow");
      dot(px, py + 1, light * 0.72, "snow");
    }
  }
};
