"""Rebuild the portable preview glyph coverage table on Debian (fonts-dejavu-core, Pillow)."""
import base64
import gzip
import json
from pathlib import Path
from PIL import ImageFont

root = Path(__file__).resolve().parents[1]
folder = Path("/usr/share/fonts/truetype/dejavu")
notice = Path("/usr/share/doc/fonts-dejavu-core/copyright").read_text()
license_text = notice.split("Files: *\n")[1].split("\nFiles: debian/")[0]
regular = ImageFont.truetype(str(folder / "DejaVuSansMono.ttf"), 13)
symbols = ImageFont.truetype(str(folder / "DejaVuSans.ttf"), 12)
glyphs = {}
for low, high in [(32, 127), (160, 256), (0x400, 0x460), (0x2000, 0x2070),
                  (0x2190, 0x2200), (0x2500, 0x2800), (0x2800, 0x2900)]:
    for code in range(low, high):
        char = chr(code)
        if char.isspace():
            continue
        font = symbols if 0x2600 <= code <= 0x28ff or 0x2190 <= code < 0x2200 else regular
        mask, offset = font.getmask2(char, mode="L")
        w, h = mask.size
        target = bytearray(8 * 16)
        for y in range(h):
            for x in range(w):
                tx, ty = x + (8 - w) // 2, y + offset[1]
                if 0 <= tx < 8 and 0 <= ty < 16:
                    target[ty * 8 + tx] = mask[y * w + x]
        glyphs[char] = base64.b64encode(target).decode()
asset = json.dumps({"license": license_text, "glyphs": glyphs}, ensure_ascii=False).encode()
(root / "src/ui/preview-font.json.gz").write_bytes(gzip.compress(asset, mtime=0))
