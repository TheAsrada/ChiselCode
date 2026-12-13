import { encodedRgb } from "../media/png.js";

// Never rewrite the user's artifact. Re-encode a bounded copy only for a
// requested model attachment. Very noisy images fall back to text.
export async function modelCapture({
  png,
  width,
  height,
}: {
  png: Buffer;
  width: number;
  height: number;
}) {
  const limit = 256 * 1024;
  if (width * height <= 1048576 && png.length <= limit) return png;
  try {
    const { NativeImage } = await import("@opentui/core");
    const source = NativeImage.decode(png);
    try {
      for (const max of [1024, 800]) {
        const scale = Math.min(1, max / Math.max(width, height));
        const image = source.resize({
          width: Math.max(1, Math.round(width * scale)),
          height: Math.max(1, Math.round(height * scale)),
          kernel: "area",
        });
        try {
          const raw = image.raw();
          const rgba = new DataView(
            raw.data.buffer,
            raw.data.byteOffset,
            raw.data.byteLength,
          );
          const stride = 1 + 3 * raw.width;
          const pixels = Buffer.alloc(stride * raw.height);
          for (let y = 0; y < raw.height; y++) {
            let i = y * raw.stride,
              out = y * stride + 1;
            for (let x = 0; x < raw.width; x++, i += 4) {
              pixels[out++] = rgba.getUint8(i);
              pixels[out++] = rgba.getUint8(i + 1);
              pixels[out++] = rgba.getUint8(i + 2);
            }
          }
          const bytes = encodedRgb(raw.width, raw.height, pixels);
          if (bytes.length <= limit) return bytes;
          if (scale === 1 && max === 800) break;
        } finally {
          image.dispose();
        }
      }
    } finally {
      source.dispose();
    }
  } catch {
    return;
  }
}
