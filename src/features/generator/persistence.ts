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
import { LAYOUT_PARTS } from "./parts";
import { createDefaultEdits, createInitialState } from "./presets";
import { createStore, type DesignStore } from "./designStore";
import {
  LAYOUT_NAMES,
  type DesignEdits,
  type GalleryEntry,
  type GeneratorLayer,
  type GeneratorState,
  type LayerProps,
  type Offset,
} from "./types";

// Nome antigo mantido para nao perder o historico ja salvo.
const STORAGE_KEY = "stmpd-generator:v1";
const HEX_COLOR = /^#[0-9a-f]{6}$/i;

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

function reviveProps(raw: unknown, defaults: LayerProps = {}): LayerProps {
  if (!isRecord(raw)) return defaults;
  return Object.fromEntries(
    Object.entries(defaults).map(([key, fallback]) => {
      const value = raw[key];
      if (typeof fallback === "number") {
        return [key, num(value, fallback, 0, 100)];
      }
      return [
        key,
        typeof value === "string" && HEX_COLOR.test(value) ? value : fallback,
      ];
    }),
  );
}

function reviveLayers(
  raw: unknown,
  defaults: GeneratorLayer[],
): GeneratorLayer[] {
  if (!Array.isArray(raw)) return defaults;
  const layers: GeneratorLayer[] = [];
  raw.filter(isRecord).forEach((item) => {
    const base = defaults.find((layer) => layer.id === item.id);
    if (!base || layers.some((layer) => layer.id === base.id)) return;
    layers.push({
      ...base,
      visible: item.visible !== false,
      locked: item.locked === true,
      props: reviveProps(item.props, base.props),
    });
  });
  return layers.length === defaults.length ? layers : defaults;
}

function reviveEdits(raw: unknown): DesignEdits {
  const edits = createDefaultEdits();
  if (!isRecord(raw)) return edits;

  if (isRecord(raw.offsets)) {
    for (const layout of LAYOUT_NAMES) {
      const saved = raw.offsets[layout];
      if (!isRecord(saved)) continue;
      for (const { id } of LAYOUT_PARTS[layout]) {
        const offset = saved[id];
        if (!isRecord(offset)) continue;
        edits.offsets[layout] = {
          ...edits.offsets[layout],
          [id]: {
            x: num(offset.x, 0, -400, 400),
            y: num(offset.y, 0, -480, 480),
          },
        };
      }
    }
  }

  return {
    offsets: edits.offsets,
    geometryRotation: num(raw.geometryRotation, 0, 0, 355),
    geometryScale: num(raw.geometryScale, 1, 0.4, 1.6),
    accentColor:
      typeof raw.accentColor === "string" && HEX_COLOR.test(raw.accentColor)
        ? raw.accentColor
        : null,
    cosmosPalette: oneOf(raw.cosmosPalette, [0, 1, 2, 3, 4], null),
    drakeTitle: text(raw.drakeTitle, "", 18),
    drakeDesc: text(raw.drakeDesc, "", 190),
  };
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
      }))
      .filter((photo) => photo.id !== "")
      .slice(0, MAX_PHOTOS),
    layout: oneOf(raw.layout, ids(LAYOUTS), base.layout),
    shape: oneOf(raw.shape, ids(SHAPES), base.shape),
    font: oneOf(raw.font, ids(NAME_FONTS), base.font),
    script: oneOf(raw.script, ids(SCRIPT_FONTS), base.script),
    palette: oneOf(raw.palette, ids(BOOT_PALETTES), base.palette),
    backdrop: oneOf(raw.backdrop, ids(BACKDROPS), base.backdrop),
    tone: oneOf(raw.tone, ids(PHOTO_TONES), base.tone),
    sparkles: raw.sparkles !== false,
    pinned: BOOT_PIN_KEYS.filter((key) => pinned.includes(key)),
    offsets: Object.fromEntries(
      ids(LAYOUTS).map((id) => [id, reviveOffsets(saved[id])]),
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
    note: text(raw.note, base.note, TEXT_LIMITS.note),
    seal: text(raw.seal, base.seal, TEXT_LIMITS.seal),
    labels: DEFAULT_TEXTS.labels.map((label, i) =>
      text(labels[i], label, TEXT_LIMITS.label),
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
    palette: oneOf(
      raw.palette,
      PALETTES.map((item) => item.id),
      base.palette,
    ),
    font: oneOf(raw.font, BRUTAL_FONTS, base.font),
    wear: num(raw.wear, 1, 0, 3),
    pinned: PIN_KEYS.filter((key) => pinned.includes(key)),
    offsets,
  };
}

function reviveState(raw: unknown): GeneratorState | null {
  if (!isRecord(raw)) return null;
  const base = createInitialState();
  const seed = Math.floor(num(raw.seed, base.seed, 0, 99999));
  return {
    designId: text(raw.designId, "", 60) || base.designId,
    seed,
    // Artes salvas antes dos estilos existirem sao todas classicas.
    style: oneOf(raw.style, ["brutal", "bootleg", "classic"], "classic"),
    brutal: reviveBrutal(raw.brutal, seed),
    bootleg: reviveBootleg(raw.bootleg, seed),
    geometry: oneOf(raw.geometry, ["merkaba", "sriy"], base.geometry),
    layoutIndex: Math.floor(
      num(raw.layoutIndex, 0, 0, LAYOUT_NAMES.length - 1),
    ),
    brand: text(raw.brand, base.brand, 14),
    noBrand: raw.noBrand === true,
    titleFont: oneOf(
      raw.titleFont,
      ["playfair", "bebas", "cormorant"],
      base.titleFont,
    ),
    panelBg: oneOf(raw.panelBg, ["dark", "alt", "light"], base.panelBg),
    presetIntensity: oneOf(
      raw.presetIntensity,
      ["soft", "balanced", "aggressive"],
      base.presetIntensity,
    ),
    scale: num(raw.scale, base.scale, 5, 150),
    posX: num(raw.posX, 0, -400, 400),
    posY: num(raw.posY, 0, -400, 400),
    detail: Math.round(num(raw.detail, base.detail, 1, 5)),
    layers: reviveLayers(raw.layers, base.layers),
    selectedLayerId: oneOf(
      raw.selectedLayerId,
      ["bg", "frame", "geometry", "brand", "meta"],
      base.selectedLayerId,
    ),
    edits: reviveEdits(raw.edits),
  };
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
      const isOldSave = isRecord(saved.present) && !("style" in saved.present);
      if (present && !isOldSave) return createStore(present, gallery);
      if (present) return createStore(createInitialState(), gallery);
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
