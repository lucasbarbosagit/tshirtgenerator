import { createRandom } from "../random";
import { findPalette, mixColors } from "../customColor";
import { type PartEdit } from "../types";
import { SCRIPT_FONTS, type OutlineFontId } from "../letters/outlineFonts";
import { oneOf, revivePhotoId, type Raw } from "../revive";
import { CUT_MODES, type CutMode } from "./cutModes";

export const LAYOUTS = [
  { id: "classic", label: "Clássica" },
  { id: "hero", label: "Destaque" },
  { id: "crew", label: "Lado a lado" },
  { id: "column", label: "Lateral" },
] as const;
export type BootLayout = (typeof LAYOUTS)[number]["id"];

export const SHAPES = [
  { id: "arch", label: "Arco" },
  { id: "bulge", label: "Bojo" },
  { id: "wave", label: "Onda" },
  { id: "straight", label: "Reto" },
] as const;
export type NameShape = (typeof SHAPES)[number]["id"];

export const BACKDROPS = [
  { id: "bolts", label: "Raios" },
  { id: "burst", label: "Explosão" },
  { id: "smoke", label: "Fumaça" },
  { id: "panel", label: "Painel" },
] as const;
export type Backdrop = (typeof BACKDROPS)[number]["id"];

export const PHOTO_TONES = [
  { id: "color", label: "Cor" },
  { id: "mono", label: "P&B" },
  { id: "tint", label: "Tom único" },
] as const;
export type PhotoTone = (typeof PHOTO_TONES)[number]["id"];

export const NAME_FONTS = [
  { id: "impact", label: "Alta" },
  { id: "heavy", label: "Pesada" },
  { id: "college", label: "Colegial" },
] as const satisfies readonly { id: OutlineFontId; label: string }[];
export type NameFont = (typeof NAME_FONTS)[number]["id"];

export const TRIBUTE_FONTS = [
  ...SCRIPT_FONTS,
  { id: "roman", label: "Romana" },
] as const satisfies readonly { id: OutlineFontId; label: string }[];

export const FINISHES = [
  { id: "chrome", label: "Metálico" },
  { id: "worn", label: "Gasto" },
] as const;
export type NameFinish = (typeof FINISHES)[number]["id"];

export interface BootPalette {
  id: string;
  label: string;
  /** Degrade do nome, de cima para baixo. */
  face: [string, string, string, string];
  /** Lateral do relevo, da frente para o fundo. */
  side: [string, string];
  glow: string;
  script: string;
}

export const BOOT_PALETTES: BootPalette[] = [
  { id: "chrome", label: "Cromo", face: ["#ffffff", "#c9ced6", "#f7f8fa", "#8d949f"], side: ["#6d737d", "#1d2025"], glow: "#dfe6f2", script: "#ffffff" },
  { id: "gold", label: "Ouro", face: ["#fff6c9", "#f0b429", "#ffe88a", "#a86a08"], side: ["#8a5305", "#2a1702"], glow: "#ffb81f", script: "#fff3cf" },
  { id: "fire", label: "Fogo", face: ["#ffe45c", "#ff8a1f", "#f5341d", "#a30d0d"], side: ["#7a0c0c", "#200303"], glow: "#ff4b1f", script: "#fff0e2" },
  { id: "ice", label: "Gelo", face: ["#ffffff", "#8fe3ff", "#2f8cff", "#123a9c"], side: ["#12307c", "#060d24"], glow: "#3fb2ff", script: "#eefaff" },
  { id: "pink", label: "Rosa", face: ["#fff0f8", "#ff9ccf", "#ff3f9b", "#a3125c"], side: ["#7d0f48", "#220413"], glow: "#ff5cae", script: "#ffeef7" },
  { id: "violet", label: "Roxo", face: ["#f6efff", "#c79bff", "#8a45ff", "#4312a3"], side: ["#35107f", "#0e0424"], glow: "#9a5cff", script: "#f5efff" },
];

export const getBootPalette = (id: string): BootPalette =>
  findPalette(BOOT_PALETTES, id, (color) => ({
    id: color,
    label: "Outra cor",
    face: [
      mixColors(color, "#ffffff", 0.88),
      mixColors(color, "#ffffff", 0.45),
      color,
      mixColors(color, "#000000", 0.45),
    ],
    side: [mixColors(color, "#000000", 0.55), mixColors(color, "#000000", 0.87)],
    glow: color,
    script: mixColors(color, "#ffffff", 0.92),
  }));

export const BOOT_PIN_KEYS = [
  "layout",
  "shape",
  "font",
  "finish",
  "palette",
  "backdrop",
  "tone",
] as const;
export type BootPinKey = (typeof BOOT_PIN_KEYS)[number];

export const MAX_PHOTOS = 5;
export const BOOT_TEXT_LIMITS = { name: 14, tribute: 32, detail: 28 };

export interface BootPhoto {
  id: string;
  mode: CutMode;
  /** Recorte corrigido a mao; substitui o automatico. */
  edit?: string;
}

export interface BootDesign {
  name: string;
  tribute: string;
  /** Linha pequena abaixo da frase. */
  detail: string;
  photos: BootPhoto[];
  layout: BootLayout;
  shape: NameShape;
  font: NameFont;
  finish: NameFinish;
  script: OutlineFontId;
  palette: string;
  backdrop: Backdrop;
  tone: PhotoTone;
  sparkles: boolean;
  pinned: BootPinKey[];
  offsets: Partial<Record<BootLayout, Partial<Record<string, PartEdit>>>>;
}

/** Sorteia o visual; textos e fotos da pessoa nunca mudam sozinhos. */
export function pickBootDesign(seed: number, current?: BootDesign): BootDesign {
  const random = createRandom(seed + 77);
  const pick = <T>(items: readonly T[]) =>
    items[Math.floor(random() * items.length)];
  const next = {
    layout: pick(LAYOUTS).id,
    // O arco e a marca do estilo: aparece mais que os outros.
    shape: pick([...SHAPES, SHAPES[0], SHAPES[0]]).id,
    font: pick(NAME_FONTS).id,
    palette: pick(BOOT_PALETTES).id,
    backdrop: pick(BACKDROPS).id,
    tone: pick([PHOTO_TONES[0], ...PHOTO_TONES, PHOTO_TONES[0]]).id,
  };
  const script = pick(SCRIPT_FONTS).id;
  // A colegial gasta entra depois dos outros sorteios, para nao muda-los.
  const isWorn = random() < 0.4;
  const rock = {
    font: isWorn ? ("college" as const) : next.font,
    finish: isWorn ? ("worn" as const) : ("chrome" as const),
  };
  const kept = Object.fromEntries(
    (current?.pinned ?? []).map((key) => [key, current?.[key]]),
  );
  return {
    name: current?.name ?? "Pérola",
    tribute: current?.tribute ?? "Minha joia rara",
    detail: current?.detail ?? "",
    photos: current?.photos ?? [],
    script: isWorn ? "roman" : script,
    sparkles: current?.sparkles ?? true,
    pinned: current?.pinned ?? [],
    offsets: {},
    ...next,
    ...rock,
    ...kept,
  };
}

export function revivePhoto(raw: Raw): BootPhoto | null {
  const id = revivePhotoId(raw.id);
  if (!id) return null;
  const edit = revivePhotoId(raw.edit);
  return {
    id,
    mode: oneOf(raw.mode, CUT_MODES, "person"),
    ...(edit ? { edit } : {}),
  };
}
