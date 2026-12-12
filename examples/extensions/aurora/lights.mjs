/**
 * @param {boolean} calm
 * @returns {import("chiselcode/extension-sdk").ThemeContribution}
 */
export function lights(calm) {
  const pulse = { frames: ["·", "◦", "○", "◦"], ascii: [".", "o", "O", "o"], intervalMs: calm ? 600 : 240 };
  return {
    id: "north", name: "Северное сияние", description: "Полярная ночь и бирюзовые занавеси", variant: "dark",
    colors: {
      bg: "#070d1d", surface: "#101b31", raised: "#203352", border: "#40618a",
      text: "#ebf7ff", muted: "#9bb5d6", accent: "#67f6d5", green: "#a9f6b6",
      red: "#ff939c", yellow: "#ffde96"
    },
    appearance: {
      backdrop: curtains(calm), speed: calm ? 0.55 : 1,
      composer: { border: "accent", prompt: "green" },
      loading: pulse, generation: { ...pulse, ink: "green" },
      logo: {
        frames: ["· ─ ◆ ─ ·", "─ ◆ ─ · ─", "◆ ─ · ─ ◆", "─ · ─ ◆ ─"],
        ascii: [". - * - .", "- * - . -", "* - . - *", "- . - * -"], intervalMs: calm ? 800 : 340
      }
    }
  };
}

/** @param {boolean} calm */
function curtains(calm) {
  const count = 18, width = 156, height = 28;
  const frames = Array.from({ length: count }, (_, frame) => {
    const phase = frame * 2 * Math.PI / count;
    const rows = Array.from({ length: height }, () => Array(width).fill(" "));
    for (let x = 0; x < width; x++) {
      const t = (x - width / 2) / width;
      const wave = 12 * t + phase;
      const fold = Math.sin(2 * wave + 1.4 * Math.cos(phase + 8 * t));
      const hem = 7 + 37 * t * t + 2.8 * Math.sin(wave) + 1.6 * fold;
      const length = 4 + 2 * Math.cos(wave) + 2 * Math.sin(35 * t - phase);
      const ray = 0.54 + 0.46 * Math.cos(x * 1.71 + phase * 2 + fold * 3);
      for (let y = 0; y < height; y++) {
        const distance = hem - y;
        const intensity = Math.min(1, y / 3) * Math.max(0, 1 - distance / length) * (0.45 + 0.55 * ray);
        if (distance >= 0 && intensity > 0.12)
          rows[y][x] = intensity > 0.8 ? "▓" : intensity > 0.56 ? "▒" : intensity > 0.31 ? "░" : "┊";
        else if (distance < 0 && distance > -0.75) rows[y][x] = "·";
        else if ((x * 41 + y * 137 + x * y) % 211 === 3) rows[y][x] = "✧";
      }
    }
    return rows.map(row => row.join("")).join("\n");
  });
  const ascii = frames.map(frame => frame.replaceAll("▓", "#").replaceAll("▒", "+")
    .replaceAll("░", ":").replaceAll("┊", "|").replaceAll("·", ".").replaceAll("✧", "*"));
  return {
    frames, ascii, intervalMs: calm ? 280 : 150,
    colors: ["#9c79ff", "#49c9ff", "#4dffac", "#5bf6ec", "#b487ff"],
    brightness: 0.78, cycleMs: 18000
  };
}
