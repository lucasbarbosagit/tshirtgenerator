# Estampaí

A t-shirt art generator. Pick a style, write your text, use a photo or a built-in image, and export print-ready SVG or PNG files. The same seed always produces the same design.

![Estampaí preview](docs/preview.png)

---

## Features

- **Neo-brutalism style** — 6 compositions, 6 color palettes, 4 typefaces and 3 print treatments (dots, lines, xerox)
- **Bootleg style** — 1 to 5 photos with the background removed in the browser, warped 3D name, script phrase, 4 layouts, 4 backdrops and 6 palettes
- **Built-in images** — skull, building, eye, flower, chain and mountain
- **Your photo** — converted to halftone in the browser; photos never leave the device
- **Editable texts** — click any text on the shirt to change it in place
- **Typed values** — every slider also accepts a typed number
- **Piece number** — the seed is printed on every neo-brutalism composition
- **Pinned choices** — keep the text, color or composition while generating new options
- **Classic layouts** — Griffith, Bebop, Diagrama and Drake, with Merkaba and Sri Yantra geometries
- **Seed-driven RNG** — type a seed of up to 5 digits to reproduce a design
- **Art editing** — drag pieces on the shirt, rotate and scale the geometry, change accent color, palette and texts in the classic layouts
- **Undo / redo** — up to 50 steps
- **History and favorites** — last 14 designs plus all favorites, saved in the browser
- **Layer system** (classic) — visibility, lock, reorder, per-layer color/opacity/size/tracking
- **Style presets** (classic) — soft / balanced / aggressive per layout
- **Export** — SVG and PNG (1200, 2400 or 3600 px wide) with embedded fonts and optional transparent background

## Stack

- React + TypeScript + Vite
- `src/features/generator/brutal/` — neo-brutalism style: design rules, imagery, halftone, typography and compositions
- `src/features/generator/bootleg/` — bootleg style: photo cutouts, text warping and layouts
- `src/features/generator/renderer.ts` — classic layouts
- `src/features/generator/renderArt.ts` — single entry point that renders any style
- `src/features/generator/designStore.ts` — design state, undo/redo and history
- `src/features/generator/presets.ts` — default values and style presets

## Getting started

```bash
npm install
npm run dev
```

Build:

```bash
npm run build
```

## Usage

Work is saved automatically in the browser. Fonts come from Google Fonts, so exporting with the right fonts needs an internet connection.

Keyboard shortcuts:

- `G` — generate new seed
- `E` — toggle art editing (arrow keys move the focused piece, `Shift` moves 10 units)
- `F` — favorite the current design
- `P` — apply style preset (classic layouts)
- `R` — reset visual state
- `Ctrl+Z` / `Ctrl+Shift+Z` — undo / redo
- `+` / `-` / `0` — zoom in, zoom out, reset zoom (the mouse wheel also zooms)

## Credits

- Skull: based on [CRANE sec](https://commons.wikimedia.org/wiki/File:CRANE_sec.jpg) by Royonx, CC0 1.0
- Bootleg sample: *Girl with a Pearl Earring* by Johannes Vermeer, public domain
- Background removal: MODNet and U-2-Netp, Apache 2.0 (see `public/models/README.md`)
- Letter outlines: Anton, Bowlby One and Lobster (SIL OFL 1.1), Yellowtail (Apache 2.0)
