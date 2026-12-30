import { findPalette, mixColors } from "../customColor";
import { createRandom } from "../random";
import { type PartEdit } from "../types";

export const EIGHTIES_LAYOUTS = [
  { id: "triangle", label: "Triângulo" },
  { id: "night", label: "Noite neon" },
  { id: "horizon", label: "Horizonte" },
  { id: "collage", label: "Colagem" },
] as const;
export type EightiesLayout = (typeof EIGHTIES_LAYOUTS)[number]["id"];

/** O que aparece na linha do horizonte, no Horizonte e na Noite neon. */
export const SKYLINES = [
  { id: "mountains", label: "Montanhas" },
  { id: "palms", label: "Palmeiras" },
  { id: "city", label: "Cidade" },
] as const;
export type SkylineId = (typeof SKYLINES)[number]["id"];

export const EIGHTIES_FONTS = [
  { id: "script", label: "Cursiva" },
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
const PHRASES: EightiesTexts[] = [
  copy("Saudade", "dos anos", "80"),
  copy("Rebobine", "antes de", "Devolver"),
  copy("Be kind", "please", "Rewind"),
  copy("Verão", "de", "1985"),
  copy("Sessão", "da", "Meia-noite"),
  copy("Late", "night", "Radio"),
  copy("Insira", "mais uma", "Ficha"),
  copy("Lado B", "da mesma", "Fita"),
  copy("Insert", "one more", "Coin"),
  copy("Rádio", "ligado até", "Tarde"),
  copy("Baile", "de sábado", "1987"),
];

// Lugar e ano: a palavra grande se le sozinha e a linha fecha embaixo.
const PLACES: EightiesTexts[] = [
  copy("Verão", "de 1986", "Copacabana"),
  copy("Greetings", "from", "Ipanema"),
  copy("Férias", "de 1984", "Guarujá"),
  copy("Verão", "de 1987", "Floripa"),
  copy("Férias", "de 1985", "Ubatuba"),
  copy("Verão", "de 1989", "Ipanema"),
  copy("Carnaval", "de 1985", "Salvador"),
  copy("Summer", "of 1986", "Salvador"),
  copy("Verão", "de 1988", "Búzios"),
  copy("Férias", "de 1986", "Maresias"),
  copy("Verão", "de 1984", "Fortaleza"),
  copy("Férias", "de 1987", "Recife"),
];
const COPY = [...PHRASES, ...PLACES];

/** Os cartoes de praia pedem um lugar; os outros, a frase que termina na palavra. */
const getCopies = (layout: EightiesLayout) =>
  layout === "triangle" || layout === "night" ? PLACES : PHRASES;

export const pickEightiesCopy = (turn: number, layout: EightiesLayout) => {
  const copies = getCopies(layout);
  return copies[turn % copies.length];
};

/** Texto escrito pela pessoa: a sobra da sugestao antiga sai junto. */
export function replaceBig(current: EightiesTexts, big: string): EightiesTexts {
  const old = COPY.find((item) => item.big === current.big);
  const drop = (key: "opener" | "link") =>
    old && old[key] === current[key] ? "" : current[key];
  return { big, opener: drop("opener"), link: drop("link") };
}

/** Nos cartoes de praia o nome e assinado; nos outros ele e um bloco. */
export const getFittingEightiesFont = (layout: EightiesLayout): EightiesFont =>
  layout === "triangle" || layout === "night" ? "script" : "racing";

/** Troca de composicao no painel: texto e letra acompanham, se nao estao fixos. */
export function followLayout(
  design: EightiesDesign,
  layout: EightiesLayout,
  seed: number,
): Partial<EightiesDesign> {
  const isOurs = COPY.some(
    (item) =>
      item.big === design.big &&
      item.opener === design.opener &&
      item.link === design.link,
  );
  const isFitting = getCopies(layout).some((item) => item.big === design.big);
  return {
    layout,
    ...(design.pinned.includes("font")
      ? {}
      : { font: getFittingEightiesFont(layout) }),
    ...(design.pinned.includes("text") || !isOurs || isFitting
      ? {}
      : pickEightiesCopy(seed, layout)),
  };
}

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

  const layout =
    current && keep("layout")
      ? current.layout
      : pick(EIGHTIES_LAYOUTS, rolls[1]).id;
  const texts =
    current && keep("text")
      ? current
      : pickEightiesCopy(Math.floor(rolls[0] * 9973), layout);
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
        : getFittingEightiesFont(layout),
    wear: current?.wear ?? 0,
    pinned: current?.pinned ?? [],
    offsets: {},
  };
}
