# STMPD Generator

A seed-based t-shirt design generator for **STMPD RCRDS**. Each seed produces a unique composition combining sacred geometry, typography, and data-driven layouts — ready to export as SVG or PNG.

![STMPD Generator preview](docs/preview.png)

---

## Features

- **4 layouts** — Griffith, Bebop, Diagrama, Drake
- **2 geometries** — Merkaba, Sri Yantra
- **Seed-driven RNG** — type a seed of up to 5 digits to reproduce a design
- **Art editing** — drag pieces on the shirt, rotate and scale the geometry, change accent color, palette and texts
- **Undo / redo** — up to 50 steps
- **History and favorites** — last 14 designs plus all favorites, saved in the browser
- **Layer system** — visibility, lock, reorder, per-layer color/opacity/size/tracking
- **Style presets** — soft / balanced / aggressive per layout
- **Export** — SVG and PNG (1200, 2400 or 3600 px wide) with embedded fonts and optional transparent background

## Stack

- React + TypeScript + Vite
- `src/features/generator/renderer.ts` — generates all art as SVG strings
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
- `P` — apply style preset
- `R` — reset visual state
- `Ctrl+Z` / `Ctrl+Shift+Z` — undo / redo
- `+` / `-` / `0` — zoom in, zoom out, reset zoom (the mouse wheel also zooms)
