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

/** O que o sorteio e o painel oferecem; as outras so abrem artes salvas. */
const ROTATION: readonly EightiesLayout[] = ["triangle", "triangle", "night"];
export const pickLayout = (turn: number) => ROTATION[turn % ROTATION.length];
export const getEightiesLayoutOptions = (current: EightiesLayout) =>
  EIGHTIES_LAYOUTS.filter(({ id }) => ROTATION.includes(id) || id === current);

/** Cartao de lugar: o nome assinado por cima da paisagem. */
export const isPlaceCard = (layout: EightiesLayout) =>
  layout === "triangle" || layout === "night";

/** De onde vem o lugar sugerido, e a lingua da linha pequena. */
export const EIGHTIES_TONES = [
  { id: "english", label: "Lá fora, em inglês" },
  { id: "portuguese", label: "Brasil" },
] as const;
export type EightiesTone = (typeof EIGHTIES_TONES)[number]["id"];

/** O que aparece na linha do horizonte, no Horizonte e na Noite neon. */
export const SKYLINES = [
  { id: "mountains", label: "Montanhas" },
  { id: "palms", label: "Morros" },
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
  { id: "tape", label: "Rosa e turquesa", hot: "#ff2e7e", cool: "#19b9c3", fade: ["#ff2e7e", "#ff7f3f", "#ffcb3d", "#19b9c3"], shade: "#33145e" },
  { id: "laser", label: "Magenta e azul", hot: "#ff3ccf", cool: "#29d3ff", fade: ["#29d3ff", "#7a6bff", "#c94bff", "#ff3ccf"], shade: "#2a1170" },
  { id: "beach", label: "Coral", hot: "#ff6b81", cool: "#12b59b", fade: ["#ff6b81", "#ff9a6b", "#ffd36b", "#12b59b"], shade: "#0f3f57" },
  { id: "arcade", label: "Vermelho e laranja", hot: "#ff3b2f", cool: "#3f74ff", fade: ["#ffd21f", "#ff9a1f", "#ff5a2a", "#ff3b2f"], shade: "#2b1a6b" },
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

/**
 * Cores do sorteio. No verde-limao o sol some no ceu; e no carro a coral fica
 * lavada.
 */
export const getFittingEightiesPalettes = (layout: EightiesLayout) =>
  EIGHTIES_PALETTES.filter(
    ({ id }) => id !== "slime" && (layout !== "night" || id !== "beach"),
  );

export const EIGHTIES_PIN_KEYS = [
  "text",
  "tone",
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
  tone: EightiesTone;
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
const PLACES: Record<EightiesTone, EightiesTexts[]> = {
  english: [
    copy("Summer", "of 1986", "Miami"),
    copy("Summer", "of 1984", "California"),
    copy("Summer", "of 1985", "Malibu"),
    copy("Nights", "of 1988", "Hollywood"),
    copy("Spring break", "1987", "Santa Monica"),
    copy("Summer", "of 1989", "Venice Beach"),
    copy("Miami", "1986", "Ocean Drive"),
    copy("Summer", "of 1987", "Key West"),
    copy("Aloha", "1985", "Waikiki"),
    copy("Nights", "of 1985", "Palm Beach"),
    copy("Summer", "of 1988", "San Diego"),
    copy("Spring break", "1989", "Long Beach"),
  ],
  portuguese: [
    copy("Verão", "de 1986", "Copacabana"),
    copy("Férias", "de 1984", "Guarujá"),
    copy("Verão", "de 1987", "Floripa"),
    copy("Férias", "de 1985", "Ubatuba"),
    copy("Verão", "de 1989", "Ipanema"),
    copy("Carnaval", "de 1985", "Salvador"),
    copy("Verão", "de 1988", "Búzios"),
    copy("Férias", "de 1986", "Maresias"),
    copy("Verão", "de 1984", "Fortaleza"),
    copy("Férias", "de 1987", "Recife"),
    copy("Verão", "de 1985", "Paraty"),
  ],
};
/** Praia pequena: morros atras do carro, em vez de predios altos. */
const QUIET = new Set([
  "Malibu", "Key West", "Waikiki", "Floripa", "Ubatuba", "Ipanema", "Búzios", "Maresias", "Paraty",
]);
export const getFittingSkyline = (place: string): SkylineId =>
  QUIET.has(place) ? "palms" : "city";

const ALL_PLACES = Object.values(PLACES).flat();
const COPY = [...PHRASES, ...ALL_PLACES];

/** Lugar citado no pedido, sem acento e em minusculas. */
export const findPlace = (request: string) => {
  const plain = (name: string) =>
    name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  for (const { id: tone } of EIGHTIES_TONES) {
    const place = PLACES[tone].find(({ big }) =>
      new RegExp(`\\b${plain(big)}\\b`).test(request),
    );
    if (place) return { ...place, tone };
  }
  return null;
};

/** Os cartoes de praia pedem um lugar; os outros, a frase que termina na palavra. */
const getCopies = (layout: EightiesLayout, tone: EightiesTone) =>
  isPlaceCard(layout) ? PLACES[tone] : PHRASES;

export const pickEightiesCopy = (
  turn: number,
  layout: EightiesLayout,
  tone: EightiesTone,
) => {
  const copies = getCopies(layout, tone);
  return copies[turn % copies.length];
};

/** Lugar do tipo pedido; repetir o mesmo tipo traz o seguinte. */
export function suggestPlace(
  { layout, big, skyline, pinned }: EightiesDesign,
  tone: EightiesTone,
) {
  const shown = getCopies(layout, tone).findIndex((item) => item.big === big);
  const next = pickEightiesCopy(shown + 1, layout, tone);
  return {
    tone,
    ...next,
    skyline: pinned.includes("skyline") ? skyline : getFittingSkyline(next.big),
  };
}

/** Texto escrito pela pessoa: a sobra da sugestao antiga sai junto. */
export function replaceBig(current: EightiesTexts, big: string): EightiesTexts {
  const old = COPY.find((item) => item.big === current.big);
  const drop = (key: "opener" | "link") =>
    old && old[key] === current[key] ? "" : current[key];
  return { big, opener: drop("opener"), link: drop("link") };
}

/** Nos cartoes de praia o nome e assinado; nos outros ele e um bloco. */
export const getFittingEightiesFont = (layout: EightiesLayout): EightiesFont =>
  isPlaceCard(layout) ? "script" : "racing";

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
  const isFitting = getCopies(layout, design.tone).some((item) => item.big === design.big);
  return {
    layout,
    ...(design.pinned.includes("font")
      ? {}
      : { font: getFittingEightiesFont(layout) }),
    ...(design.pinned.includes("text") || !isOurs || isFitting
      ? {}
      : pickEightiesCopy(seed, layout, design.tone)),
  };
}

export function pickEightiesDesign(
  seed: number,
  current?: EightiesDesign,
): EightiesDesign {
  const random = createRandom(seed + 1980);
  // Todos os sorteios acontecem sempre, para fixar um item nao mudar os outros.
  const rolls = Array.from({ length: 5 }, () => random());
  const pick = <T>(items: readonly T[], roll: number) =>
    items[Math.floor(roll * items.length)];
  const keep = (key: EightiesPinKey) => current?.pinned.includes(key) ?? false;

  const layout =
    current && keep("layout")
      ? current.layout
      : pick(ROTATION, rolls[1]);
  const tone =
    current && keep("tone") ? current.tone : pick(EIGHTIES_TONES, rolls[4]).id;
  const texts =
    current && keep("text")
      ? current
      : pickEightiesCopy(Math.floor(rolls[0] * 9973), layout, tone);
  return {
    opener: texts.opener,
    link: texts.link,
    big: texts.big,
    tone,
    layout,
    skyline:
      current && keep("skyline")
        ? current.skyline
        : getFittingSkyline(texts.big),
    photoId: current?.photoId ?? null,
    palette:
      current && keep("palette")
        ? current.palette
        : pick(getFittingEightiesPalettes(layout), rolls[3]).id,
    font:
      current && keep("font")
        ? current.font
        : getFittingEightiesFont(layout),
    wear: current?.wear ?? 0,
    pinned: current?.pinned ?? [],
    offsets: {},
  };
}
