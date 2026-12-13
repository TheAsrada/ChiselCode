const TAU = Math.PI * 2;

export type Illuminate = (
  x: number,
  y: number,
  radius: number,
  brightness: number,
  object: string,
) => void;

export type HomeBackdrop = (
  field: {
    width: number;
    height: number;
    logoY: number;
    time: number;
    illuminate?: Illuminate;
    controls: { left: number; right: number; top: number; bottom: number };
  },
  dot: (x: number, y: number, shade: number, object: string) => void,
) => void;

export function sceneNoise(index: number, salt: number) {
  const hash = Math.imul(index + 23, 374761393) + Math.imul(salt, 668265263);
  return ((Math.imul(hash ^ (hash >>> 13), 1274126177) >>> 16) & 65535) / 65536;
}

const PLANETS = [
  { orbit: 0.13, size: 2.4, speed: 1.64, phase: 2.88 },
  { orbit: 0.22, size: 3.4, speed: 1.25, phase: 5.87 },
  { orbit: 0.31, size: 2.7, speed: 0.98, phase: 3.58 },
  { orbit: 0.39, size: 4.3, speed: 0.76, phase: 0.31 },
  { orbit: 0.47, size: 3.1, speed: 0.58, phase: 1.95 },
];

/** Silver planets on elliptical orbits, with a star field behind them. */
export const monochromeSolarSystem: HomeBackdrop = (
  { width, height, logoY, time },
  dot,
) => {
  const count = Math.min(180, Math.ceil((width * height) / 215));
  for (let star = 0; star < count; star++) {
    const x = width * sceneNoise(star, 113);
    const y = height * sceneNoise(star, 127);
    const seed = sceneNoise(star, 149);
    const twinkle =
      0.5 + 0.5 * Math.sin(time * (1.7 + seed * 2.8) + seed * TAU);
    const shade = 3 + twinkle ** 3 * (4 + seed * 15);
    dot(x, y, shade, "stars");
    if (seed > 0.93) {
      dot(x - 1, y, shade * 0.64, "stars");
      dot(x + 1, y, shade * 0.64, "stars");
      dot(x, y - 1, shade * 0.64, "stars");
      dot(x, y + 1, shade * 0.64, "stars");
    }
  }

  const centerX = width * 0.5;
  const centerY = Math.max(height * 0.16, logoY - height * 0.16);
  const orbitPoint = (radius: number, angle: number) => ({
    x: centerX + radius * width * Math.cos(angle),
    y:
      centerY +
      radius * height * (Math.sin(angle) * 1.34 - Math.cos(angle) * 0.2),
  });
  const glow = (
    x: number,
    y: number,
    radius: number,
    light: number,
    object: string,
  ) => {
    const halo = Math.ceil(radius + 2.5);
    for (let dy = -halo; dy <= halo; dy++) {
      for (let dx = -halo; dx <= halo; dx++) {
        const d = Math.hypot(dx, dy);
        const intensity =
          d <= radius
            ? light * (1 - (0.28 * d) / radius)
            : Math.max(0, 1 - (d - radius) / 2.5) * light * 0.4;
        dot(x + dx, y + dy, intensity, object);
      }
    }
  };

  glow(centerX, centerY, 5, 23, "sun");
  for (const [index, { orbit, size, speed, phase }] of PLANETS.entries()) {
    const angle = time * speed + phase;
    for (let sample = 0; sample < width * 2; sample++) {
      const along = (sample / (width * 2)) * TAU;
      const { x, y } = orbitPoint(orbit, along);
      const reflection = (0.5 + 0.5 * Math.cos(along - angle + 0.45)) ** 9;
      dot(x, y, 3.2 + reflection * 10, "orbits");
    }

    const { x, y } = orbitPoint(orbit, angle);
    glow(x, y, size, 22, `planet${index + 1}`);
    if (index === 3) {
      for (let sample = 0; sample < 30; sample++) {
        const a = (sample / 30) * TAU;
        dot(
          x + Math.cos(a) * 7.7,
          y + Math.sin(a) * 2.7 - Math.cos(a) * 2,
          16,
          "rings",
        );
      }
    }
  }
};

/** Contour lines drift across the screen and fan out around the wordmark. */
export const obsidianWaves: HomeBackdrop = (
  { width, height, logoY, time },
  dot,
) => {
  for (let x = 0; x < width; x++) {
    const u = (x / (width - 1)) * 2 - 1;
    const side = Math.abs(u) ** 1.35;
    const bend = Math.sin(u * 4.64 - time) * 0.16;
    const ripple = Math.sin(u * 7.5 + time * 0.81) * 0.08;
    for (let line = 0; line < 16; line++) {
      const band = line / 15 - 0.5;
      const crest = Math.sin(u * (3.4 + band) + band * 5 - time * 1.4);
      const y =
        logoY +
        height *
          (0.1 +
            band * (0.63 + side * 0.42) +
            (bend + ripple + crest * 0.053) * (0.42 + side * 0.58) -
            u * 0.091);
      const ridge = (0.5 + 0.5 * Math.cos(u * 6 - time * 1.27 + band * 9)) ** 3;
      const shade = 3.2 + ridge * 8.6;
      dot(x, y, shade, "waves");
      if (line % 4 === 1) dot(x, y + 1, shade - 2, "crests");
    }
  }
};

/** Bright packets travel along straight parallel tracks. */
export const graphiteSignals: HomeBackdrop = ({ width, height, time }, dot) => {
  for (let lane = -8; lane < 20; lane++) {
    const offset = ((lane + 0.3) * height) / 15;
    const speed = 0.45 + sceneNoise(lane, 71) * 0.55;
    const phase = sceneNoise(lane, 89) - time * speed;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const progress = u * 4 + phase;
      const packet = progress - Math.floor(progress);
      const y = offset + (1 - u) * height * 0.72;
      const shade = packet < 0.3 ? 5 + 13 * (1 - packet / 0.3) ** 2 : 2.7;
      dot(x, y, shade, packet < 0.3 ? "signals" : "tracks");
      if (packet < 0.025 && lane % 3 === 0) dot(x, y + 1, shade - 3, "signals");
    }
  }
};

/** Background embers rise at different speeds, with short, fading trails. */
export const emberSparks: HomeBackdrop = ({ width, height, time }, dot) => {
  const count = Math.min(150, Math.ceil((width * height) / 130));
  for (let particle = 0; particle < count; particle++) {
    const seed = sceneNoise(particle, 53);
    const position = sceneNoise(particle, 109) + time * (0.16 + seed * 0.21);
    const age = position - Math.floor(position);
    const sway = Math.sin(age * 5 + seed * TAU);
    const x =
      width * sceneNoise(particle, 67) + (sway + age * 2) * (3 + seed * 7);
    const y = height * (1 - age);
    const opacity = Math.sin(age * Math.PI) ** 0.65;
    const tip = (7 + seed * 15) * opacity;
    dot(x, y, tip, "sparks");
    if (seed > 0.35) {
      dot(x - 1, y + 2, tip * 0.57, "trails");
      if (seed > 0.71) dot(x - 1, y + 4, tip * 0.32, "trails");
    }
  }
};

/** Two offset fans expand and dissolve, leaving granular ink along their edges. */
export const paperInk: HomeBackdrop = ({ width, height, time }, dot) => {
  for (let corner = 0; corner < 2; corner++) {
    const centerX = width * (corner ? 0.86 : 0.14);
    const centerY = height * (corner ? 0.82 : 0.12);
    for (let arc = 0; arc < 8; arc++) {
      const age = (arc / 8 + time * 0.23 + corner * 0.36) % 1;
      const spread = 0.06 + age * 0.55;
      const opacity = Math.sin(age * Math.PI) ** 0.8;
      for (let point = 0; point < width; point++) {
        const angle = (point / width - 0.5) * 2.8 + (corner ? -2.52 : 0.62);
        const grain = sceneNoise(point, arc + corner * 31);
        const warp = 1 + Math.sin(angle * 5 + arc) * 0.055;
        const x = centerX + Math.cos(angle) * width * spread * warp;
        const y = centerY + Math.sin(angle) * height * spread * warp;
        if (grain > 0.13) dot(x, y, (4 + grain * 12) * opacity, "arcs");
        if (grain > 0.78) dot(x + 1, y + 1, 7 * opacity, "drops");
      }
    }
  }
};
