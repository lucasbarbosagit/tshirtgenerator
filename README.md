# Estampaí

A t-shirt art generator. Pick a style, write your text, add your photos and export print-ready files for the front and back of the shirt. Everything runs in the browser, with no server.

![Estampaí home screen](docs/home.png)

Type something like `Neo-brutalism vermelho com caveira, escrito "Sem freio"`, pick one of six designs and adjust it in the editor:

![Estampaí editor](docs/preview.png)

## Styles

### Neo-brutalism

Six compositions with heavy typography, halftone images and solid color blocks.

![The six neo-brutalism compositions](docs/neo-brutalism.png)

### Bootleg

A 90s rap tee tribute: 1 to 5 photos with the background removed, a warped 3D name and a script phrase.

![Bootleg style](docs/bootleg.png)

## Features

- **Describe it in words** — the home screen understands style, colors, images, texts and placement in Portuguese, using keywords and no AI
- **Front and back** — front only, back only, back with a chest logo, or art on both sides
- **Seeds** — the same number always brings back the same visual choices
- **Editable art** — click any text on the shirt to change it, or drag the pieces around
- **Pinned choices** — keep the color or layout while generating new options
- **Your photos** — converted to halftone or cut out on the device, never uploaded
- **Cutout brush** — restore or erase parts of the photo when the automatic cutout misses
- **History and favorites** — last 14 designs plus all favorites, saved in the browser
- **Undo and redo** — up to 50 steps
- **Export** — SVG and PNG (1200, 2400 or 3600 px wide), one file per printed side, with optional transparent background
- **Print-safe glows** — translucent effects become solid dots in the transparent PNG

## Getting started

```bash
npm install
npm run dev
```

Build:

```bash
npm run build
```

The build in `dist/` is a static site and can be published on any static host.

## Keyboard shortcuts

| Key | Action |
|---|---|
| `G` | Generate a new design |
| `V` | Switch between front and back |
| `E` | Toggle art editing (arrow keys move the focused piece, `Shift` moves 10 units) |
| `F` | Favorite the current design |
| `R` | Go back to the look of the seed |
| `Ctrl+Z` / `Ctrl+Shift+Z` | Undo / redo |
| `+` / `-` / `0` | Zoom in, zoom out, reset zoom |

## Project structure

React, TypeScript and Vite. All paths are inside `src/features/generator/`.

| Path | Purpose |
|---|---|
| `brutal/` | Neo-brutalism: design rules, images, halftone, typography and compositions |
| `bootleg/` | Bootleg: photo cutouts, text warping, layouts and the cutout brush |
| `home/` | Home screen: request parsing, design options and shirt cards |
| `renderArt.ts` | Single entry point that renders any style |
| `designStore.ts` | Undo, redo and history |
| `presets.ts` | Front and back placement and default values |
| `exporters.ts` | SVG and PNG export |

Fonts come from Google Fonts, so exporting neo-brutalism art with the right fonts needs an internet connection.

## Credits

- Skull: based on [Gray190](https://commons.wikimedia.org/wiki/File:Gray190.png), an engraving by Henry Vandyke Carter for *Anatomy of the Human Body* (1918), public domain
- Bootleg sample: *Girl with a Pearl Earring* by Johannes Vermeer, public domain
- Background removal: MODNet and U-2-Netp, Apache 2.0 (see `public/models/README.md`)
- Letter outlines: Anton, Bowlby One and Lobster (SIL OFL 1.1), Yellowtail (Apache 2.0)
