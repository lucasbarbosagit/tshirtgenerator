import { CUT_MODES } from "./bootleg/cutModes";
import {
  BACKDROPS,
  BOOT_PALETTES,
  BOOT_PIN_KEYS,
  BOOT_TEXT_LIMITS,
  LAYOUTS,
  MAX_PHOTOS,
  NAME_FONTS,
  PHOTO_TONES,
  pickBootDesign,
  SCRIPT_FONTS,
  SHAPES,
  type BootDesign,
} from "./bootleg/design";
import {
  COMPOSITIONS,
  DEFAULT_TEXTS,
  PALETTES,
  PIN_KEYS,
  pickDesign,
  TEXT_LIMITS,
  type BrutalDesign,
} from "./brutal/design";
import { IMAGE_IDS } from "./brutal/imagery";
import { TREATMENTS } from "./brutal/tone";
import { BRUTAL_FONTS } from "./brutal/type";
import { isCustomColor } from "./customColor";
import { createStore, type DesignStore } from "./designStore";
import { SHIRT_COLORS, SHIRT_FITS } from "./shirtColors";
import {
  FIGURES,
  pickStreetDesign,
  STREET_FONTS,
  STREET_LAYOUTS,
  STREET_PALETTES,
  STREET_PIN_KEYS,
  STREET_SCRIPTS,
  STREET_TEXT_LIMITS,
  STREET_TONES,
  type StreetDesign,
} from "./street/design";
import {
  LOGO_FILLS,
  METAL_LAYOUTS,
  METAL_PALETTES,
  METAL_PIN_KEYS,
  METAL_TEXT_LIMITS,
  pickMetalDesign,
  SIGILS,
  SUBJECTS,
  type MetalDesign,
} from "./metal/design";
import { createInitialState, createSide } from "./presets";
import {
  pickRetroDesign,
  RETRO_FONTS,
  RETRO_LAYOUTS,
  RETRO_PALETTES,
  RETRO_PIN_KEYS,
  RETRO_TEXT_LIMITS,
  SCENES,
  type RetroDesign,
} from "./retro/design";
import {
  pickTypoDesign,
  TYPO_FONTS,
  TYPO_LAYOUTS,
  TYPO_PALETTES,
  TYPO_PIN_KEYS,
  TYPO_TEXT_LIMITS,
  type TypoDesign,
} from "./typo/design";
import {
  type GalleryEntry,
  type GeneratorState,
  type Offset,
  type SideDesign,
  type StyleId,
} from "./types";

// Nome antigo mantido para nao perder o historico ja salvo.
const STORAGE_KEY = "stmpd-generator:v1";

// Textos padrao de versoes anteriores, trocados pelos atuais ao carregar.
const OLD_NOTE =
  "Estrutura exposta. Sem acabamento, sem desculpa. O que sustenta também aparece.";
const OLD_LABELS = ["Atenção", "Mundo", "Adiante"];

type Raw = Record<string, unknown>;

function isRecord(value: unknown): value is Raw {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function num(value: unknown, fallback: number, min: number, max: number) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(min, Math.min(max, value))
    : fallback;
}

function oneOf<T>(value: unknown, options: readonly T[], fallback: T): T {
  return options.includes(value as T) ? (value as T) : fallback;
}

function text(value: unknown, fallback: string, maxLength: number) {
  return typeof value === "string" ? value.slice(0, maxLength) : fallback;
}

function reviveOffsets(raw: unknown): Record<string, Offset> {
  if (!isRecord(raw)) return {};
  return Object.fromEntries(
    Object.entries(raw)
      .filter((entry): entry is [string, Raw] => isRecord(entry[1]))
      .map(([part, offset]) => [
        part,
        { x: num(offset.x, 0, -400, 400), y: num(offset.y, 0, -480, 480) },
      ]),
  );
}

const ids = <T extends string>(items: readonly { id: T }[]) =>
  items.map((item) => item.id);

/** Uma das cores prontas ou a que a pessoa escolheu. */
const reviveColor = (
  raw: unknown,
  items: readonly { id: string }[],
  fallback: string,
) =>
  typeof raw === "string" && isCustomColor(raw)
    ? raw
    : oneOf(raw, ids(items), fallback);

function reviveBootleg(raw: unknown, seed: number): BootDesign {
  const base = pickBootDesign(seed);
  if (!isRecord(raw)) return base;
  const saved = isRecord(raw.offsets) ? raw.offsets : {};
  const pinned = Array.isArray(raw.pinned) ? raw.pinned : [];
  const photos = Array.isArray(raw.photos) ? raw.photos : [];
  return {
    name: text(raw.name, base.name, BOOT_TEXT_LIMITS.name),
    tribute: text(raw.tribute, base.tribute, BOOT_TEXT_LIMITS.tribute),
    detail: text(raw.detail, base.detail, BOOT_TEXT_LIMITS.detail),
    photos: photos
      .filter(isRecord)
      .map((photo) => ({
        id: text(photo.id, "", 60),
        mode: oneOf(photo.mode, CUT_MODES, "person"),
        ...(typeof photo.edit === "string" && photo.edit !== ""
          ? { edit: photo.edit.slice(0, 60) }
          : {}),
      }))
      .filter((photo) => photo.id !== "")
      .slice(0, MAX_PHOTOS),
    layout: oneOf(raw.layout, ids(LAYOUTS), base.layout),
    shape: oneOf(raw.shape, ids(SHAPES), base.shape),
    font: oneOf(raw.font, ids(NAME_FONTS), base.font),
    script: oneOf(raw.script, ids(SCRIPT_FONTS), base.script),
    palette: reviveColor(raw.palette, BOOT_PALETTES, base.palette),
    backdrop: oneOf(raw.backdrop, ids(BACKDROPS), base.backdrop),
    tone: oneOf(raw.tone, ids(PHOTO_TONES), base.tone),
    sparkles: raw.sparkles !== false,
    pinned: BOOT_PIN_KEYS.filter((key) => pinned.includes(key)),
    offsets: Object.fromEntries(
      ids(LAYOUTS).map((id) => [id, reviveOffsets(saved[id])]),
    ),
  };
}

function reviveRetro(raw: unknown, seed: number): RetroDesign {
  const base = pickRetroDesign(seed);
  if (!isRecord(raw)) return base;
  const saved = isRecord(raw.offsets) ? raw.offsets : {};
  const pinned = Array.isArray(raw.pinned) ? raw.pinned : [];
  return {
    headline: text(raw.headline, base.headline, RETRO_TEXT_LIMITS.headline),
    tagline: text(raw.tagline, base.tagline, RETRO_TEXT_LIMITS.tagline),
    footnote: text(raw.footnote, base.footnote, RETRO_TEXT_LIMITS.footnote),
    layout: oneOf(raw.layout, ids(RETRO_LAYOUTS), base.layout),
    scene: oneOf(raw.scene, ids(SCENES), base.scene),
    photoId: text(raw.photoId, "", 60) || null,
    palette: reviveColor(raw.palette, RETRO_PALETTES, base.palette),
    font: oneOf(raw.font, ids(RETRO_FONTS), base.font),
    script: oneOf(raw.script, ids(SCRIPT_FONTS), base.script),
    wear: num(raw.wear, 1, 0, 3),
    pinned: RETRO_PIN_KEYS.filter((key) => pinned.includes(key)),
    offsets: Object.fromEntries(
      ids(RETRO_LAYOUTS).map((id) => [id, reviveOffsets(saved[id])]),
    ),
  };
}

function reviveMetal(raw: unknown, seed: number): MetalDesign {
  const base = pickMetalDesign(seed);
  if (!isRecord(raw)) return base;
  const saved = isRecord(raw.offsets) ? raw.offsets : {};
  const pinned = Array.isArray(raw.pinned) ? raw.pinned : [];
  return {
    band: text(raw.band, base.band, METAL_TEXT_LIMITS.band),
    verse: text(raw.verse, base.verse, METAL_TEXT_LIMITS.verse),
    dates: text(raw.dates, base.dates, METAL_TEXT_LIMITS.dates),
    layout: oneOf(raw.layout, ids(METAL_LAYOUTS), base.layout),
    subject: oneOf(raw.subject, ids(SUBJECTS), base.subject),
    photoId: text(raw.photoId, "", 60) || null,
    sigil: oneOf(raw.sigil, ids(SIGILS), base.sigil),
    wings: typeof raw.wings === "boolean" ? raw.wings : base.wings,
    fill: oneOf(raw.fill, ids(LOGO_FILLS), base.fill),
    palette: reviveColor(raw.palette, METAL_PALETTES, base.palette),
    thorns: Math.round(num(raw.thorns, 2, 1, 3)),
    wear: num(raw.wear, 1, 0, 3),
    pinned: METAL_PIN_KEYS.filter((key) => pinned.includes(key)),
    offsets: Object.fromEntries(
      ids(METAL_LAYOUTS).map((id) => [id, reviveOffsets(saved[id])]),
    ),
  };
}

function reviveTypo(raw: unknown, seed: number): TypoDesign {
  const base = pickTypoDesign(seed);
  if (!isRecord(raw)) return base;
  const saved = isRecord(raw.offsets) ? raw.offsets : {};
  const pinned = Array.isArray(raw.pinned) ? raw.pinned : [];
  return {
    words: text(raw.words, base.words, TYPO_TEXT_LIMITS.words),
    caption: text(raw.caption, base.caption, TYPO_TEXT_LIMITS.caption),
    grammar: text(raw.grammar, base.grammar, TYPO_TEXT_LIMITS.grammar),
    definition: text(
      raw.definition,
      base.definition,
      TYPO_TEXT_LIMITS.definition,
    ),
    layout: oneOf(raw.layout, ids(TYPO_LAYOUTS), base.layout),
    font: oneOf(raw.font, ids(TYPO_FONTS), base.font),
    palette: reviveColor(raw.palette, TYPO_PALETTES, base.palette),
    wear: num(raw.wear, 0, 0, 3),
    pinned: TYPO_PIN_KEYS.filter((key) => pinned.includes(key)),
    offsets: Object.fromEntries(
      ids(TYPO_LAYOUTS).map((id) => [id, reviveOffsets(saved[id])]),
    ),
  };
}

function reviveStreet(raw: unknown, seed: number): StreetDesign {
  const base = pickStreetDesign(seed);
  if (!isRecord(raw)) return base;
  const saved = isRecord(raw.offsets) ? raw.offsets : {};
  const pinned = Array.isArray(raw.pinned) ? raw.pinned : [];
  return {
    hook: text(raw.hook, base.hook, STREET_TEXT_LIMITS.hook),
    cursive: text(raw.cursive, base.cursive, STREET_TEXT_LIMITS.cursive),
    passage: text(raw.passage, base.passage, STREET_TEXT_LIMITS.passage),
    layout: oneOf(raw.layout, ids(STREET_LAYOUTS), base.layout),
    figure: oneOf(raw.figure, ids(FIGURES), base.figure),
    photoId: text(raw.photoId, "", 60) || null,
    tone: oneOf(raw.tone, ids(STREET_TONES), base.tone),
    font: oneOf(raw.font, ids(STREET_FONTS), base.font),
    script: oneOf(raw.script, ids(STREET_SCRIPTS), base.script),
    palette: reviveColor(raw.palette, STREET_PALETTES, base.palette),
    wear: num(raw.wear, 0, 0, 3),
    pinned: STREET_PIN_KEYS.filter((key) => pinned.includes(key)),
    offsets: Object.fromEntries(
      ids(STREET_LAYOUTS).map((id) => [id, reviveOffsets(saved[id])]),
    ),
  };
}

function reviveBrutal(raw: unknown, seed: number): BrutalDesign {
  const base = pickDesign(seed);
  if (!isRecord(raw)) return base;
  const offsets: BrutalDesign["offsets"] = {};
  if (isRecord(raw.offsets)) {
    for (const { id } of COMPOSITIONS) {
      offsets[id] = reviveOffsets(raw.offsets[id]);
    }
  }
  const pinned = Array.isArray(raw.pinned) ? raw.pinned : [];
  const labels = Array.isArray(raw.labels) ? raw.labels : [];
  return {
    title: text(raw.title, base.title, TEXT_LIMITS.title),
    phrase: text(raw.phrase, base.phrase, TEXT_LIMITS.phrase),
    note: text(
      raw.note === OLD_NOTE ? null : raw.note,
      base.note,
      TEXT_LIMITS.note,
    ),
    seal: text(raw.seal, base.seal, TEXT_LIMITS.seal),
    labels: DEFAULT_TEXTS.labels.map((label, i) =>
      text(
        labels[i] === OLD_LABELS[i] ? null : labels[i],
        label,
        TEXT_LIMITS.label,
      ),
    ),
    composition: oneOf(
      raw.composition,
      COMPOSITIONS.map((item) => item.id),
      base.composition,
    ),
    image: oneOf(raw.image, IMAGE_IDS, base.image),
    photoId: text(raw.photoId, "", 60) || null,
    imageZoom: num(raw.imageZoom, 1, 1, 4),
    imageX: num(raw.imageX, 0, -1, 1),
    imageY: num(raw.imageY, 0, -1, 1),
    treatment: oneOf(raw.treatment, TREATMENTS, base.treatment),
    palette: reviveColor(raw.palette, PALETTES, base.palette),
    font: oneOf(raw.font, BRUTAL_FONTS, base.font),
    wear: num(raw.wear, 1, 0, 3),
    pinned: PIN_KEYS.filter((key) => pinned.includes(key)),
    offsets,
  };
}

function reviveSide(raw: Raw, fallback: SideDesign): SideDesign | null {
  // Artes dos antigos layouts classicos nao existem mais no app.
  const style = oneOf<StyleId | null>(
    raw.style,
    ["brutal", "street", "typo", "metal", "retro", "bootleg"],
    null,
  );
  if (style === null) return null;
  const seed = Math.floor(num(raw.seed, fallback.seed, 0, 99999));
  return {
    kind: oneOf(raw.kind, ["art", "logo", "none"], fallback.kind),
    style,
    seed,
    brutal: reviveBrutal(raw.brutal, seed),
    bootleg: reviveBootleg(raw.bootleg, seed),
    retro: reviveRetro(raw.retro, seed),
    metal: reviveMetal(raw.metal, seed),
    typo: reviveTypo(raw.typo, seed),
    street: reviveStreet(raw.street, seed),
    scale: num(raw.scale, fallback.scale, 5, 150),
    posX: num(raw.posX, fallback.posX, -400, 400),
    posY: num(raw.posY, fallback.posY, -400, 400),
  };
}

function reviveState(raw: unknown): GeneratorState | null {
  if (!isRecord(raw)) return null;
  const base = createInitialState();
  const side = reviveSide(raw, base);
  if (!side) return null;
  const other = isRecord(raw.other) ? reviveSide(raw.other, base.other) : null;
  const state: GeneratorState = {
    ...side,
    designId: text(raw.designId, "", 60) || base.designId,
    side: raw.side === "back" ? "back" : "front",
    other: other ?? createSide(side.seed, "none"),
    brand: text(raw.brand, base.brand, 14),
    noBrand: raw.noBrand === true,
    shirtColor: oneOf(raw.shirtColor, ids(SHIRT_COLORS), "black"),
    fit: oneOf(raw.fit, ids(SHIRT_FITS), "regular"),
  };
  // Toda camiseta precisa de ao menos uma arte.
  if (state.kind !== "art" && state.other.kind !== "art") {
    return { ...state, kind: "art" };
  }
  return state;
}

export function loadStore(): DesignStore {
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "null",
    );
    if (isRecord(saved)) {
      const present = reviveState(saved.present);
      const gallery: GalleryEntry[] = [];
      for (const item of Array.isArray(saved.gallery) ? saved.gallery : []) {
        if (!isRecord(item)) continue;
        const state = reviveState(item.state);
        if (!state || gallery.some((entry) => entry.id === state.designId)) {
          continue;
        }
        gallery.push({
          id: state.designId,
          state,
          favorite: item.favorite === true,
        });
      }
      return createStore(present ?? createInitialState(), gallery);
    }
  } catch {
    // Dados ausentes ou corrompidos: comeca do zero.
  }
  return createStore(createInitialState());
}

export function saveStore({ present, gallery }: DesignStore) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ present, gallery }));
  } catch {
    // Armazenamento bloqueado ou cheio: o app segue funcionando sem salvar.
  }
}
