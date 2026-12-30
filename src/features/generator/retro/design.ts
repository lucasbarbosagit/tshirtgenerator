import { findPalette, mixColors } from "../customColor";
import { createRandom } from "../random";
import { type OutlineFontId } from "../letters/outlineFonts";
import { type PartEdit } from "../types";

export const RETRO_LAYOUTS = [
  { id: "cruise", label: "Estampa clássica" },
  { id: "drive", label: "Pista" },
  { id: "burst", label: "Raios" },
  { id: "sunset", label: "Pôr do sol" },
  { id: "rainbow", label: "Faixas" },
  { id: "card", label: "Cartão" },
] as const;
export type RetroLayout = (typeof RETRO_LAYOUTS)[number]["id"];

export const SCENES = [
  { id: "muscle", label: "Carro esportivo" },
  { id: "beetle", label: "Besouro" },
  { id: "waves", label: "Mar" },
  { id: "palms", label: "Palmeiras" },
  { id: "mountains", label: "Montanhas" },
  { id: "desert", label: "Deserto" },
  { id: "road", label: "Estrada" },
  { id: "forest", label: "Floresta" },
] as const;
export type SceneId = (typeof SCENES)[number]["id"];

/** Carros em preto e uma cor: a forma inteira e, por cima, a parte clara. */
export const VEHICLES: Partial<
  Record<SceneId, { shape: string; light: string; ratio: number }>
> = {
  muscle: {
    shape: "/figures/muscle-shape.webp",
    light: "/figures/muscle.webp",
    ratio: 1919 / 1157,
  },
  beetle: {
    shape: "/figures/beetle-shape.webp",
    light: "/figures/beetle.webp",
    ratio: 1740 / 700,
  },
};

/** Os carros sao os mais fortes do estilo: saem mais. */
const SCENE_ROTATION: readonly SceneId[] = [
  "muscle",
  "waves",
  "beetle",
  "palms",
  "muscle",
  "mountains",
  "desert",
  "beetle",
  "road",
  "forest",
];

/** Composicoes que o sorteio usa com essa cena. */
export const getRetroLayouts = (scene: SceneId): readonly RetroLayout[] =>
  VEHICLES[scene]
    ? ["cruise", "drive", "burst"]
    : ["sunset", "rainbow", "card"];

/** Cena sorteada que combina com a composicao que a pessoa fixou. */
const getFittingScenes = (layout: RetroLayout | null) =>
  layout
    ? SCENE_ROTATION.filter((scene) => getRetroLayouts(scene).includes(layout))
    : SCENE_ROTATION;

export const RETRO_FONTS: { id: OutlineFontId; label: string }[] = [
  { id: "groovy", label: "Groovy" },
  { id: "disco", label: "Disco" },
  { id: "slab", label: "Western" },
];

export interface RetroPalette {
  id: string;
  label: string;
  /** Do mais claro ao mais escuro: ceu, faixas, sol, relevo e sombra. */
  tones: [string, string, string, string, string];
}

export const RETRO_PALETTES: RetroPalette[] = [
  { id: "sunset", label: "Pôr do sol", tones: ["#fbe8c0", "#f6b73c", "#ee7b30", "#c8432b", "#5a1f2b"] },
  { id: "beach", label: "Praia", tones: ["#fdf0d0", "#f9c667", "#f2745f", "#2a9d96", "#114b5f"] },
  { id: "forest", label: "Mata", tones: ["#f4ead0", "#e2b04a", "#d0762f", "#5f7f4a", "#26402f"] },
  { id: "night", label: "Noite", tones: ["#ffe3c9", "#ff9d6c", "#f4538a", "#8b3fa8", "#2c1a5c"] },
  { id: "ocean", label: "Oceano", tones: ["#f3efdc", "#a9d8cf", "#f0a23b", "#2f7fa8", "#173a5e"] },
];

/** Do creme ao escuro, passando pela cor escolhida no meio. */
export const getRetroPalette = (id: string): RetroPalette =>
  findPalette(RETRO_PALETTES, id, (color) => ({
    id: color,
    label: "Outra cor",
    tones: [
      mixColors(color, "#fbf0d8", 0.85),
      mixColors(color, "#fbf0d8", 0.45),
      color,
      mixColors(color, "#17171a", 0.35),
      mixColors(color, "#17171a", 0.7),
    ],
  }));

export const RETRO_PIN_KEYS = [
  "text",
  "layout",
  "scene",
  "palette",
  "font",
] as const;
export type RetroPinKey = (typeof RETRO_PIN_KEYS)[number];

export const RETRO_TEXT_LIMITS = { headline: 18, tagline: 32, footnote: 28 };

export interface RetroDesign {
  headline: string;
  tagline: string;
  footnote: string;
  layout: RetroLayout;
  scene: SceneId;
  /** Foto enviada, usada no lugar da paisagem. */
  photoId: string | null;
  palette: string;
  font: OutlineFontId;
  script: OutlineFontId;
  wear: number;
  pinned: RetroPinKey[];
  offsets: Partial<Record<RetroLayout, Partial<Record<string, PartEdit>>>>;
}

interface RetroCopy {
  headline: string;
  tagline: string;
  footnote: string;
}

// Lembrancas de lugares que existem, com dado de verdade na linha pequena, e um
// texto em ingles por paisagem.
const COPY: Record<SceneId, RetroCopy[]> = {
  muscle: [
    { headline: "Rio-Santos", tagline: "Curva, túnel e mar", footnote: "BR-101" },
    { headline: "Quilômetro zero", tagline: "Tanque cheio, sem pressa", footnote: "Marco da Praça da Sé" },
    { headline: "Full tank", tagline: "No map, no hurry", footnote: "Since 1969" },
    { headline: "Garagem", tagline: "Motor V8, câmbio manual", footnote: "Modelo 1969" },
    { headline: "Interlagos", tagline: "Domingo de corrida", footnote: "São Paulo, desde 1940" },
  ],
  beetle: [
    { headline: "Besouro", tagline: "Motor atrás, mala na frente", footnote: "Refrigerado a ar" },
    { headline: "Fim de semana", tagline: "Quatro pessoas e um isopor", footnote: "Litoral norte" },
    { headline: "Slow lane", tagline: "We will get there eventually", footnote: "Air cooled" },
    { headline: "Via Anchieta", tagline: "Descendo a serra em segunda", footnote: "São Paulo a Santos" },
  ],
  waves: [
    { headline: "Ubatuba", tagline: "Litoral norte paulista", footnote: "São Paulo" },
    { headline: "Itacaré", tagline: "Sul da Bahia", footnote: "Costa do cacau" },
    { headline: "High tide", tagline: "Gone surfing, back at sunset", footnote: "South Atlantic" },
    { headline: "Saquarema", tagline: "Praia de Itaúna", footnote: "Rio de Janeiro" },
  ],
  palms: [
    { headline: "Jericoacoara", tagline: "Pôr do sol na duna", footnote: "Ceará" },
    { headline: "Boipeba", tagline: "Só chega de barco", footnote: "Cairu, Bahia" },
    { headline: "Endless summer", tagline: "Sand in everything", footnote: "South Atlantic" },
    { headline: "Maragogi", tagline: "Piscinas naturais", footnote: "Alagoas" },
  ],
  mountains: [
    { headline: "Mantiqueira", tagline: "Pedra da Mina, 2.798 m", footnote: "São Paulo e Minas" },
    { headline: "Itatiaia", tagline: "Primeiro parque nacional", footnote: "Desde 1937" },
    { headline: "Above the clouds", tagline: "Two days on foot", footnote: "Bring a coat" },
    { headline: "Aparados", tagline: "Beira do cânion", footnote: "Serra gaúcha" },
  ],
  desert: [
    { headline: "Cariri", tagline: "Mandacaru em flor", footnote: "Paraíba" },
    { headline: "Sertão", tagline: "Caatinga o ano inteiro", footnote: "Nordeste do Brasil" },
    { headline: "Dry season", tagline: "No rain until December", footnote: "Bring water" },
    { headline: "Jalapão", tagline: "Estrada de areia", footnote: "Tocantins" },
  ],
  road: [
    { headline: "BR-116", tagline: "Fortaleza a Jaguarão", footnote: "Rodovia federal" },
    { headline: "BR-101", tagline: "Litoral de ponta a ponta", footnote: "Rodovia federal" },
    { headline: "Open road", tagline: "Next gas station: 90 km", footnote: "Drive safely" },
    { headline: "BR-319", tagline: "Manaus a Porto Velho", footnote: "Rodovia federal" },
  ],
  forest: [
    { headline: "Monte Verde", tagline: "Fogueira o ano todo", footnote: "Sul de Minas" },
    { headline: "Mauá", tagline: "Truta e lareira", footnote: "Serra da Mantiqueira" },
    { headline: "Off the grid", tagline: "No signal past this point", footnote: "Pine forest" },
    { headline: "Urubici", tagline: "Geada de manhã cedo", footnote: "Santa Catarina" },
  ],
};

/** Texto que combina com a paisagem; a mesma seed da sempre o mesmo. */
export function pickRetroCopy(scene: SceneId, seed: number): RetroCopy {
  const options = COPY[scene];
  return options[seed % options.length];
}

/** Troca so os textos que ainda sao sugestao; o que a pessoa escreveu fica. */
export function followScene(
  current: RetroCopy,
  scene: SceneId,
  seed: number,
): RetroCopy {
  const next = pickRetroCopy(scene, seed);
  const all = Object.values(COPY).flat();
  const follow = (field: keyof RetroCopy) =>
    all.some((copy) => copy[field] === current[field])
      ? next[field]
      : current[field];
  return {
    headline: follow("headline"),
    tagline: follow("tagline"),
    footnote: follow("footnote"),
  };
}

/** Sorteia o visual; textos escritos e fotos enviadas continuam. */
export function pickRetroDesign(
  seed: number,
  current?: RetroDesign,
): RetroDesign {
  const random = createRandom(seed + 311);
  const pick = <T>(items: readonly T[]) =>
    items[Math.floor(random() * items.length)];
  const pinned = current?.pinned ?? [];
  const keep = (key: RetroPinKey) => pinned.includes(key);
  const randomScene = pick(
    getFittingScenes(current && keep("layout") ? current.layout : null),
  );
  const keepsText = current !== undefined && keep("text");
  const scene = current && keep("scene") ? current.scene : randomScene;
  const copy = pickRetroCopy(scene, seed);

  return {
    headline: keepsText ? current.headline : copy.headline,
    tagline: keepsText ? current.tagline : copy.tagline,
    footnote: keepsText ? current.footnote : copy.footnote,
    layout:
      current && keep("layout") ? current.layout : pick(getRetroLayouts(scene)),
    scene,
    photoId: current?.photoId ?? null,
    palette:
      current && keep("palette") ? current.palette : pick(RETRO_PALETTES).id,
    font: current && keep("font") ? current.font : pick(RETRO_FONTS).id,
    script: random() < 0.5 ? "brush" : "lobster",
    wear: current?.wear ?? 1,
    pinned,
    offsets: {},
  };
}
