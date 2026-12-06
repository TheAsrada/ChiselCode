<a name="графика-установщика"></a>

# Installer Graphics

The welcome and exit pages use a generated studio photo. Intermediate pages retain the standard installer headers.

| File | Purpose |
| --- | --- |
| `welcome-source.png` | Original image created by ImageGen |
| `welcome.bmp` | 656×1256 version in 24-bit format RGB BMP for NSIS; 4x size maintains clarity when scaled |
| `logo-source.png`, `logo.png`, `icon.ico` | Application logo and icon |
| `make-logo.ps1` | Preparation of an existing logo and icon; does not create an installer skin and does not run when building a release |

Materials are stored in a repository. No images are generated when packaging. The old `generate-assets.ps1` and `header.bmp` with diamonds have been removed.

<a name="замысел-изображения"></a>

## Image Intent

Image created by ImageGen on September 23, 2026. Contents of the initial assignment: photographic branding for the ChiselCode Windows installer, without interface mockup. Vertical composition approximately 164:314; a polished steel chisel with a downward cutting edge stands diagonally against a dark graphite monolith. Dark blue background, restrained blue backlight and blue reflection on the metal, visible traces of processing and texture of the stone. The upper quarter is free for possible branding. The silhouette should be readable at 164×314. No text, letters, interface, watermarks, diamonds, neon grids, diagrams or people.

For BMP only scaling and format conversion were used. Text, shapes, and decorations were not added programmatically.

[Project documentation](../../docs/en/README.md) · [Development](../../docs/development.md)
