import { findPalette, mixColors } from "../customColor";
import { createRandom } from "../random";
import { type PartEdit } from "../types";

export const EIGHTIES_LAYOUTS = [
  { id: "collage", label: "Colagem" },
  { id: "horizon", label: "Horizonte" },
  { id: "sign", label: "Letreiro" },
  { id: "brush", label: "Pincel" },
] as const;
export type EightiesLayout = (typeof EIGHTIES_LAYOUTS)[number]["id"];

/** O que aparece na linha do horizonte. */
export const SKYLINES = [
  { id: "mountains", label: "Montanhas" },
  { id: "palms", label: "Palmeiras" },
  { id: "city", label: "Cidade" },
  { id: "car", label: "Carro" },
] as const;
export type SkylineId = (typeof SKYLINES)[number]["id"];

export const EIGHTIES_FONTS = [
  { id: "racing", label: "Corrida" },
  { id: "marker", label: "Pincel" },
  { id: "tubes", label: "Neon" },
  { id: "heavy", label: "Pesada" },
] as const;
export type EightiesFont = (typeof EIGHTIES_FONTS)[number]["id"];

export interface EightiesPalette {
  id: string;
  label: string;
  /** Pincel e contornos. */
  hot: string;
  /** Linha pequena, grade e detalhes. */
  cool: string;
  /** Degrade da palavra grande, de cima para baixo. */
  fade: [string, string, string, string];
  /** Sombra solida no tecido escuro; no claro ela e quase preta. */
  shade: string;
}

export const EIGHTIES_PALETTES: EightiesPalette[] = [
  { id: "tape", label: "Fita", hot: "#ff2e7e", cool: "#19b9c3", fade: ["#ff2e7e", "#ff7f3f", "#ffcb3d", "#19b9c3"], shade: "#33145e" },
  { id: "laser", label: "Laser", hot: "#ff3ccf", cool: "#29d3ff", fade: ["#29d3ff", "#7a6bff", "#c94bff", "#ff3ccf"], shade: "#2a1170" },
  { id: "beach", label: "Calçadão", hot: "#ff6b81", cool: "#12b59b", fade: ["#ff6b81", "#ff9a6b", "#ffd36b", "#12b59b"], shade: "#0f3f57" },
  { id: "arcade", label: "Fliperama", hot: "#ff3b2f", cool: "#3f74ff", fade: ["#ffd21f", "#ff9a1f", "#ff5a2a", "#ff3b2f"], shade: "#2b1a6b" },
  { id: "slime", label: "Verde-limão", hot: "#8fdc1c", cool: "#a35bff", fade: ["#d8f03a", "#8fdc1c", "#22c07a", "#1b9bb5"], shade: "#37137a" },
];

export const getEightiesPalette = (id: string): EightiesPalette =>
  findPalette(EIGHTIES_PALETTES, id, (color) => ({
    ...EIGHTIES_PALETTES[0],
    id: color,
    label: "Outra cor",
    hot: color,
    fade: [
      color,
      mixColors(color, "#ff9a3d", 0.55),
      "#ffcb3d",
      EIGHTIES_PALETTES[0].cool,
    ],
    shade: mixColors(color, "#170a3a", 0.8),
  }));

export const EIGHTIES_PIN_KEYS = [
  "text",
  "layout",
  "skyline",
  "palette",
  "font",
] as const;
export type EightiesPinKey = (typeof EIGHTIES_PIN_KEYS)[number];

export const EIGHTIES_TEXT_LIMITS = { opener: 16, link: 24, big: 14 };

export interface EightiesTexts {
  /** Palavra de pincel, em cima. */
  opener: string;
  /** Linha pequena entre as duas. */
  link: string;
  /** Palavra ou numero gigante. */
  big: string;
}

export interface EightiesDesign extends EightiesTexts {
  layout: EightiesLayout;
  skyline: SkylineId;
  photoId: string | null;
  palette: string;
  font: EightiesFont;
  wear: number;
  pinned: EightiesPinKey[];
  offsets: Partial<Record<EightiesLayout, Partial<Record<string, PartEdit>>>>;
}

const copy = (opener: string, link: string, big: string): EightiesTexts => ({
  opener,
  link,
  big,
});

// Lidas de uma vez, na ordem: pincel, linha pequena, palavra grande.
const COPY: EightiesTexts[] = [
  copy("Saudade", "dos anos", "80"),
  copy("Rebobine", "antes de", "Devolver"),
  copy("Verão", "de", "1985"),
  copy("Sessão", "da", "Meia-noite"),
  copy("Insira", "mais uma", "Ficha"),
  copy("Lado B", "da mesma", "Fita"),
  copy("Rádio", "ligado até", "Tarde"),
  copy("Baile", "de sábado", "1987"),
];

export const pickEightiesCopy = (turn: number) => COPY[turn % COPY.length];

/** Texto escrito pela pessoa: a sobra da sugestao antiga sai junto. */
export function replaceBig(current: EightiesTexts, big: string): EightiesTexts {
  const old = COPY.find((item) => item.big === current.big);
  const drop = (key: "opener" | "link") =>
    old && old[key] === current[key] ? "" : current[key];
  return { big, opener: drop("opener"), link: drop("link") };
}

/** Os tubos de neon somem em palavra comprida: ali a letra e cheia. */
export const getFittingEightiesFonts = (
  big: string,
  layout: EightiesLayout,
): EightiesFont[] =>
  layout === "sign"
    ? [big.length <= 7 ? "tubes" : "racing"]
    : layout === "brush"
      ? ["marker"]
      : ["racing"];

export function pickEightiesDesign(
  seed: number,
  current?: EightiesDesign,
): EightiesDesign {
  const random = createRandom(seed + 1980);
  // Todos os sorteios acontecem sempre, para fixar um item nao mudar os outros.
  const rolls = Array.from({ length: 4 }, () => random());
  const pick = <T>(items: readonly T[], roll: number) =>
    items[Math.floor(roll * items.length)];
  const keep = (key: EightiesPinKey) => current?.pinned.includes(key) ?? false;

  const texts =
    current && keep("text")
      ? current
      : pickEightiesCopy(Math.floor(rolls[0] * COPY.length));
  const layout =
    current && keep("layout")
      ? current.layout
      : pick(EIGHTIES_LAYOUTS, rolls[1]).id;
  return {
    opener: texts.opener,
    link: texts.link,
    big: texts.big,
    layout,
    skyline:
      current && keep("skyline") ? current.skyline : pick(SKYLINES, rolls[2]).id,
    photoId: current?.photoId ?? null,
    palette:
      current && keep("palette")
        ? current.palette
        : pick(EIGHTIES_PALETTES, rolls[3]).id,
    font:
      current && keep("font")
        ? current.font
        : getFittingEightiesFonts(texts.big, layout)[0],
    wear: current?.wear ?? 0,
    pinned: current?.pinned ?? [],
    offsets: {},
  };
}
