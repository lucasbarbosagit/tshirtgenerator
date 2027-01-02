# Estampaí

A t-shirt art generator. Pick a style, write your text, add your photos and export print-ready files for the front and back of the shirt. Everything runs in the browser, with no server.

![Estampaí home screen](docs/home.jpg)

The page opens with finished shirts on a rail. Shuffle until you like one, lock what you want to keep (figure, phrase or color), and open it in the editor. *Descobrir* is the second way in, for people who do not know what a style is called: pick a mood, or meet each style and where it comes from:

![Estampaí discovery page](docs/gallery.jpg)

In the editor, the left side is what you can put on the shirt and the right side adjusts what you selected:

![Estampaí editor](docs/editor.jpg)

## Why it exists

Most people who want a custom shirt don't know which styles exist or what makes a print work. Estampaí does that part for them: it is a system for creating unique, personalized shirts from a curated set of styles.

- **Curated styles** — each style starts from what people are actually wearing and buying. The references are already studied and turned into layouts, typefaces, colors and images that belong together, so nobody starts from a blank page or an endless search.
- **Design rules built in** — hierarchy, contrast, alignment, shape and negative space are part of every layout. The goal is that any result is good enough to print.
- **New ideas on every click** — generating again shows combinations you might not have thought of, and each one is a starting point you can make your own.

### Compared with an AI image generator

| | AI image generator | Estampaí |
|---|---|---|
| **Cost** | Every attempt uses credits or tokens | Generating is free and unlimited, with no AI call |
| **Starting point** | Endless options; you find the references and write the prompt | Styles already selected and formatted |
| **Result** | Usually one flat image | Separate layers: text, images and icons |
| **Changes** | Asking again costs more and can alter the rest of the art | Change one piece and the others stay exactly as they were |
| **Print** | Limited by the size of the generated image | SVG and large PNG files, with real sizes in cm and print warnings |

AI still has a place as a source of artwork: the archangels, for example, were drawn with it, then cut out and prepared to work as layers.

## Styles

Styles live in groups. Asking for a group by name ("streetwear", "retrô") brings six designs from different styles inside it, and asking for a figure ("anjo") brings only the styles that have it.

### Streetwear

#### Neo-brutalism

Seven compositions with heavy typography, solid color blocks and one large halftone figure that often breaks out of its frame and over the title: a marble head, an eye, a skull, praying hands or a steel chain. Suggested phrases mix serious, English and a few funny ones, and the small text is a fact about the figure. In one of them an old computer complains in half script, half heavy letters, with a face on its screen; it can also show one of the images or your own photo.

![Neo-brutalism designs on shirts](docs/neo-brutalism.jpg)

#### Engraving

Made for the back of the shirt: a tall serif or blackletter title, an archangel in front of one huge word, a botanical flower, a moth or praying hands, a script line across it and a small paragraph below. Ten layouts, from a full back print to a small mark between the shoulders: letters in an arch around a flower, a title that echoes in outlines, a title split above and below the figure, or a round seal with the text all the way around. The wings of the archangels take the accent color of the design. Suggested phrases come in four tones: serious, faith, English and funny.

![Engraving designs on oversized, washed and white shirts](docs/engraving.jpg)

#### Gothic

Lettering grown from whatever word you type, with blades, roots and thorns, or set in blackletter, with a rose, a bat, a skull, a gargoyle with glowing eyes, a raven, a fallen angel, a spirit board whose title is your own word or one of three anime gothic girls that change color with the palette. Nine layouts, including a title in two arcs around the figure, a full moon behind it and three takes on a one-color ink stain with a handwritten line, and suggested phrases in English, Latin or Portuguese that match each drawing.

![Gothic designs on shirts](docs/gothic.jpg)

#### Glitch

A broken signal: the figure is torn into strips that slip sideways, with two colors out of register behind it and a base that drips. Marble heads, a skull, a heart, praying hands, a sports car or the three anime girls, or your own photo, in four layouts: a wide title over the face, a tall title cut by the figure, a slanted title with seals and a barcode, and a framed poster with the title on its side. The tears are drawn from the seed, so no two designs break the same way, and their strength can be changed.

![Glitch designs on shirts](docs/glitch.jpg)

#### Bootleg

A 90s rap tee tribute: 1 to 5 photos with the background removed, a warped 3D name and a script phrase. The name can also be a worn varsity slab with a double outline, over a chiseled Roman phrase.

The same photo with different colors, lettering and backgrounds:

![Bootleg designs made from one photo](docs/bootleg.jpg)

### Retro

A place signed in brush script over a sunset triangle with palm trees, or over a neon sports car by the sea. Places come from Brazil (Ubatuba, Copacabana) or abroad, in English (Miami, Malibu). A 70s style exists in the code but is paused until every result is good enough, so it does not show up in the gallery.

![Retro designs on shirts](docs/eighties.jpg)

### Text only

Type a word or a sentence and it becomes the art. Seven layouts, including a dictionary entry, a stack of outlines and a blackletter title crossed by a script line, share the same rules: one dominant element, two fonts and two colors at most, equal margins. The app only suggests layouts and typefaces that suit the length of the text, and the dictionary layout splits Portuguese words into syllables.

![Text-only designs on shirts](docs/text-only.jpg)

### From scratch

An empty shirt: add texts, images and icons as layers and arrange them.

## Editing and preview

Every piece is a layer. Select one or several, move and resize them, and see how far they can go:

![Editing two layers together, with the art limit around them](docs/layers.jpg)

Then see the shirt on a person in the street, with the light and folds of the photo on the print:

![The same design on a person in the street](docs/look.jpg)

## Features

- **Shuffler with locks** — one click (or the space bar) draws a new shirt from any approved style. Locks filter the draw instead of forcing it, so a locked color or figure never produces a combination the style would not make on its own
- **Discovery page** — *Descobrir* opens with six moods (*Sombrio*, *Engraçado*, *De museu*...) that cut across styles, for people who do not know what a style is called, followed by each style with a big example, three different ones and one line on where it comes from
- **Gallery** — filter by style, search, or ask for more like one you picked
- **Describe it in words** — the gallery search understands style, colors, images, texts and placement in Portuguese, using keywords and no AI
- **Shirt photos** — nine colors in regular and oversized, plus a white raglan with black sleeves, all front and back
- **Dark ink on white** — every style is redrawn for white shirts
- **Any color** — a color picker next to the ready-made palettes in every style
- **Typeface picker** — each option is drawn in its own letters. Engraving and gothic share one collection: the ones that suit the art come first, any other can be used, and the app points out when a choice leaves the style and offers one that fits
- **Worn looks** — the shirt on a person in the street, front or back, with the light and folds of the photo on the print, and a button to save it. There are photos of the black, white, washed and oversized washed shirts; other shirts use the closest one
- **3D shirt** — turn it around, see it in nine fabric colors or as a raglan and save a 2000 px mockup photo
- **Editor in two sides** — layouts, texts, figures, uploads and the shirt on the left; layers and the settings of the selected piece on the right. The work table is neutral and the art has no light or shadow on it, so colors are easy to judge
- **Ready-made lettering** — 13 letterings drawn with the title of your design. One of them can take the place of the title, following any layout and adapting its ink to what is behind it, or be added as a loose piece
- **Mockups** — the shirt on a model, a look in the street or the 3D shirt, all in one place
- **Front and back** — front only, back only, back with a chest logo, or art on both sides
- **Seeds** — the same number always brings back the same visual choices
- **Layers** — every piece of every style can be moved, resized, rotated, recolored, dragged into a new order, hidden or removed (and brought back), and you can add your own texts, images and icons on top. Select several (Shift + click, or *Selecionar várias*) to move and resize them together; a dashed frame shows how far pieces can go, in cm
- **Editable art** — click any text or icon on the shirt to change it
- **Print check** — warns when something leaves the print area, blends into the fabric or has too little resolution
- **Print area** — pick the print shop limit (A4, A3, 32 × 46 cm or your own), see the real size in cm and shrink the art to fit
- **Pinned choices** — keep the color or layout while generating new options
- **Your photos** — converted to halftone or cut out on the device, never uploaded
- **Loose subjects** — compositions with a floating image remove the background of your photo on their own, including drawings on a flat color; black hair on a black background gets its outline completed
- **Cutout brush** — restore or erase parts of the photo when the automatic cutout misses
- **A link for each design** — the whole design travels compressed in the address, with no server and no account. Whoever opens it sees the shirt and can edit a copy. Designs with an uploaded photo cannot be linked, because the photo never leaves the browser
- **History and favorites** — last 14 designs plus all favorites, saved in the browser
- **Undo and redo** — up to 50 steps
- **Download by purpose** — *Para imprimir* saves the art alone as a transparent PNG at up to 300 DPI, tagged with its size in cm so it opens at the right measure; *Para postar* saves a photo of the shirt on a model. SVG and fixed PNG sizes (1200, 2400 or 3600 px) are under *Outros formatos*. One file per printed side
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

On the home screen, `Space` shuffles and `←` / `→` move along the rail. In the editor:

| Key | Action |
|---|---|
| `G` | Generate a new design |
| `V` | Switch between front and back |
| Arrow keys | Move the focused piece (`Shift` moves 10 units) |
| `Delete` | Remove the selected layers |
| `F` | Favorite the current design |
| `R` | Go back to the look of the seed |
| `Ctrl+Z` / `Ctrl+Shift+Z` | Undo / redo |
| `+` / `-` / `0` | Zoom in, zoom out, reset zoom |
| `Esc` | Leave the mockup, the download panel or the selection |

## Project structure

React, TypeScript and Vite, with GSAP for the home screen animations. All paths are inside `src/features/generator/`.

| Path | Purpose |
|---|---|
| `brutal/`, `street/`, `typo/`, `metal/`, `glitch/`, `retro/`, `eighties/`, `bootleg/`, `blank/` | One folder per style |
| `layers/` | Texts, images and icons added by the user, and the layers panel |
| `letterings/` | Ready-made letterings and how they fit in the place of a title |
| `art.ts` | Joins the pieces of a style with the user's edits, order and masks |
| `checkArt.ts` | Print warnings |
| `styleModule.ts` | The shape every style follows |
| `styles.ts` | The list of styles |
| `stylePanel.ts`, `stylePanels.ts` | What each style puts in the editor menus, and the list of panels |
| `letters/` | Letter outlines, typesetting and warping, shared by all styles |
| `print/` | Halftone, images, photos and wear, shared by all styles |
| `home/` | Home screen and gallery: shirt rail (`ShirtStage.tsx`), shuffler (`shuffle.ts`) and request parsing (`parsePrompt.ts`), moods and style stories of the discovery page (`moods.ts`, `Discover.tsx`) |
| `share/` | The link of a design and the page it opens |
| `looks/` | Photos of people wearing the shirt, printed pixel by pixel |
| `shirt3d/` | 3D viewer, fabric textures and print placement |
| `renderArt.ts` | Single entry point that renders any style |
| `designStore.ts` | Undo, redo and history |
| `persistence.ts`, `revive.ts` | Saving to the browser and safely reading it back |
| `presets.ts` | Front and back placement and default values |
| `mockups.ts` | Shirt photos, print position on each one and which ink a fabric needs |
| `exporters.ts` | SVG and PNG export |

### Adding a style

Inside the style folder, `design.ts` holds the options and the random pick, `render*.ts` returns the art as a list of pieces, `style.ts` describes the style to the rest of the app and `*Panel.tsx` fills the editor menus.

1. Create the folder with those files, following `StyleModule`
2. Add the design type to `Designs` in `types.ts`
3. Add the module to `STYLES` and to one group of `STYLE_GROUPS` in `styles.ts`, and the panel to `STYLE_PANELS` in `stylePanels.ts`
4. Add the words that name the style to `STYLE_NAMES` in `home/parsePrompt.ts`

Layers, history, undo, export, 3D, the home screen and text editing then work on their own, and the compiler points out anything missing in steps 1 to 3. The group decides where the style shows up on the home screen, in the editor and in searches.

Fonts come from Google Fonts, so exporting neo-brutalism art with the right fonts needs an internet connection.

The 3D shirt is an original cloth simulation. Run `node scripts/bake-shirt.mjs` to rebuild `public/models/shirt.json` after changing the pattern or the folds.

## Credits

- Skull: based on [Gray190](https://commons.wikimedia.org/wiki/File:Gray190.png), an engraving by Henry Vandyke Carter for *Anatomy of the Human Body* (1918), public domain
- Gothic bat: Ernst Haeckel, *Kunstformen der Natur* (1904), [plate 67](https://commons.wikimedia.org/wiki/File:Haeckel_Chiroptera.jpg), public domain
- Gothic rose: Pierre-Joseph Redouté, *Les Roses* (1817–1824), public domain (CC0) from [The Cleveland Museum of Art](https://clevelandart.org/art/1943.139)
- Bootleg sample: *Girl with a Pearl Earring* by Johannes Vermeer, public domain
- Background removal: MODNet and U-2-Netp, Apache 2.0 (see `public/models/README.md`)
- Letter outlines: Anton, Bowlby One, Lobster, Shrikhand, Righteous, Alfa Slab One, Pirata One, Graduate and Cinzel (SIL OFL 1.1), Yellowtail (Apache 2.0)
- Engraving statue, public domain (CC0) from The Metropolitan Museum of Art: [Marble head of a youth](https://www.metmuseum.org/art/collection/search/248895)
- Engraving angel, public domain (CC0): the [Phipps-Loomis angel](https://commons.wikimedia.org/wiki/File:Phipps-Loomis_Angel,_Allegheny_Cemetery,_02.jpg) in Allegheny Cemetery
- Engraving praying hands: Albrecht Dürer, [*Praying Hands*](https://commons.wikimedia.org/wiki/File:Albrecht_D%C3%BCrer_-_Praying_Hands,_1508_-_Google_Art_Project_(cropped_4x5).jpg) (1508), public domain
- Engraving moth: [*Acherontia atropos*](https://commons.wikimedia.org/wiki/File:Acherontia_-_Print_-_Iconographia_Zoologica_-_Special_Collections_University_of_Amsterdam_-_UBAINV0274_062_01_0002.tif), Iconographia Zoologica, University of Amsterdam, public domain
- Engraving peony: [tree peony](https://commons.wikimedia.org/wiki/File:Tree_Peony-Favourite_Flowers_Garden_Greenhouse-1-0003-1.png) from *Favourite Flowers of Garden and Greenhouse*, public domain
- 80s sports car: [photo by a Wikimedia Commons contributor](https://commons.wikimedia.org/wiki/File:Tuned_Mazda_SAVANNA_RX-7_GT-R_(E-FC3S)_front.jpg), public domain (CC0), redrawn in flat inks
- Engraving roses: Pierre-Joseph Redouté, [*Rosa centifolia foliacea*](https://commons.wikimedia.org/wiki/File:Redoute_-_Rosa_centifolia_foliacea.jpg), public domain
- Retro cars, redrawn from public domain (CC0) photos: [muscle car](https://commons.wikimedia.org/wiki/File:1969_AMC_Javelin_SST_in_blue_with_black_top_and_390_V8_4-speed_at_2017_AMO_meet_1of5.jpg) and [beetle](https://commons.wikimedia.org/wiki/File:A_Volkswagen_Beetle.jpg)
- 70s wave: Katsushika Hokusai, [*Under the Wave off Kanagawa*](https://commons.wikimedia.org/wiki/File:Tsunami_by_hokusai_19th_century.jpg) (c. 1831), public domain, separated into flat inks
- Gothic raven, gargoyle and fallen angel: made with Google Gemini, split into three inks by `scripts/cut-character.py`
- Gothic spirit board: made with Google Gemini, split into inks by `scripts/cut-board.py`
- Gothic girls: AI-generated for this project, separated into three inks with `scripts/cut-character.py`
- Gothic ink stains: made from the figures above with `scripts/make-stain.py`; handwriting outlines from Homemade Apple (Apache 2.0)
- Glitch marble heads, public domain (CC0) from The Cleveland Museum of Art: [*Portrait Head of a Noble or Official*](https://clevelandart.org/art/1952.260) and [*Idealized Head*](https://clevelandart.org/art/1924.125)
- Glitch skull: [photo](https://commons.wikimedia.org/wiki/File:CRANE_sec.jpg) by Michel Royon, public domain (CC0)
- Glitch heart: [photo of an anatomical model](https://commons.wikimedia.org/wiki/File:Heart_frontally_PDA.jpg), public domain
- Neo-brutalism marble heads, heart and hands: the same sources as the glitch and engraving figures; chain and tower are 3D models computed by `scripts/make-brutal.py`
- Glitch car, hands and girls: the 80s sports car, the engraving hands and the gothic girls above. All figures prepared with `scripts/make-glitch.py`
- Glitch outlines: Dela Gothic One, Goldman and Silkscreen (SIL OFL 1.1)
- 80s outlines: Knewave, Racing Sans One and Monoton (SIL OFL 1.1)
- Engravings of the archangels Michael, Raphael and Uriel: made with Google Gemini, cut and recolored by `scripts/cut-angel.py`
- Engraving outlines: Noto Serif Display, Grenze Gotisch, Grenze, Germania One and Mr Dafoe (SIL OFL 1.1)
- Shirt photos: generated with AI; the colored ones are tinted from the white shirt
- Look photos: AI-generated by the project owner, prepared with `scripts/cut-looks.py`
- Text-only outlines: Anton, Inter Tight, DM Serif Display and Unbounded (SIL OFL 1.1)
