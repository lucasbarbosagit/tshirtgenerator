import { createRandom } from "../bootleg/design";
import { type ImageId } from "../brutal/imagery";
import { type Fabric } from "../shirtColors";
import { type Offset } from "../types";

export const STREET_LAYOUTS = [
  { id: "figure", label: "Figura" },
  { id: "stack", label: "Título" },
  { id: "arch", label: "Arco" },
  { id: "nape", label: "Nuca" },
] as const;
export type StreetLayout = (typeof STREET_LAYOUTS)[number]["id"];

export const STREET_FONTS = [
  { id: "tall", label: "Serifada" },
  { id: "gothic", label: "Gótica" },
] as const;
export type StreetFont = (typeof STREET_FONTS)[number]["id"];

/** Estatuas vem de arquivo; as outras o gerador ja desenha. */
export const FIGURES = [
  { id: "youth", label: "Estátua" },
  { id: "vestal", label: "Santa" },
  { id: "angel", label: "Anjo" },
  { id: "skull", label: "Caveira" },
  { id: "eye", label: "Olho" },
  { id: "flower", label: "Flor" },
] as const;
export type FigureId = (typeof FIGURES)[number]["id"];

export function getFigureSource(
  id: FigureId,
): { file: string } | { image: ImageId } {
  return id === "youth" || id === "vestal" || id === "angel"
    ? { file: `/figures/${id}.webp` }
    : { image: id };
}

export interface StreetInks {
  main: string;
  accent: string;
}

export const STREET_PALETTES: ({ id: string; label: string } & Record<
  Fabric,
  StreetInks
>)[] = [
  { id: "red", label: "Vermelho", dark: { main: "#f2eee3", accent: "#e8301f" }, light: { main: "#17171a", accent: "#c91d17" } },
  { id: "gold", label: "Dourado", dark: { main: "#f2eee3", accent: "#dda83c" }, light: { main: "#17171a", accent: "#ad7a16" } },
  { id: "blue", label: "Azul", dark: { main: "#f2eee3", accent: "#6188ff" }, light: { main: "#17171a", accent: "#1c45cf" } },
  { id: "green", label: "Verde", dark: { main: "#f2eee3", accent: "#45b873" }, light: { main: "#17171a", accent: "#106b39" } },
  { id: "pink", label: "Rosa", dark: { main: "#f2eee3", accent: "#ff93c8" }, light: { main: "#17171a", accent: "#db3485" } },
  { id: "mono", label: "Uma cor", dark: { main: "#f2eee3", accent: "#f2eee3" }, light: { main: "#17171a", accent: "#17171a" } },
];

export const STREET_PIN_KEYS = [
  "text",
  "layout",
  "figure",
  "font",
  "palette",
] as const;
export type StreetPinKey = (typeof STREET_PIN_KEYS)[number];

export const STREET_TEXT_LIMITS = { hook: 32, cursive: 28, passage: 120 };

export interface StreetTexts {
  hook: string;
  /** Letra cursiva por cima do titulo. */
  cursive: string;
  passage: string;
}

export interface StreetDesign extends StreetTexts {
  layout: StreetLayout;
  figure: FigureId;
  photoId: string | null;
  font: StreetFont;
  palette: string;
  wear: number;
  pinned: StreetPinKey[];
  offsets: Partial<Record<StreetLayout, Partial<Record<string, Offset>>>>;
}

const copy = (hook: string, cursive: string, passage: string): StreetTexts => ({
  hook,
  cursive,
  passage,
});

// Ditados e frases de rua, sempre ligados a figura que aparece junto.
const COPY: Record<FigureId, StreetTexts[]> = {
  youth: [
    copy("Pedra dura", "tanto bate", "Água mole em pedra dura, tanto bate até que fura."),
    copy("Cara de pau", "mas de mármore", "Mármore branco, século II. Continua devendo."),
  ],
  vestal: [
    copy("Santo de casa", "não faz milagre", "Só atende com hora marcada."),
    copy("Reza forte", "todo dia às seis", "O Senhor é o meu pastor; nada me faltará. Salmos 23:1"),
  ],
  angel: [
    copy("Anjo da guarda", "de folga", "Volta na segunda. Até lá, olhe para os dois lados antes de atravessar."),
    copy("Livrai-nos", "do mal", "Pai nosso, que estais no céu, santificado seja o vosso nome."),
  ],
  skull: [
    copy("Aqui jaz", "a segunda-feira", "Faleceu às 18h, no ônibus, a caminho de casa."),
    copy("Osso duro", "de roer", "Vem de família."),
  ],
  eye: [
    copy("Olho gordo", "aqui não", "Arruda, sal grosso e pimenta na porta."),
    copy("Olho vivo", "e faro fino", "Quem avisa amigo é."),
  ],
  flower: [
    copy("Flor do asfalto", "nasceu sozinha", "Rachou a calçada da Rua Sete e ficou."),
    copy("Bem me quer", "mal me quer", "Resultado sujeito a nova contagem."),
  ],
};

export const pickStreetCopy = (figure: FigureId, seed: number) =>
  COPY[figure][seed % COPY[figure].length];

const sameTexts = (a: StreetTexts, b: StreetTexts) =>
  a.hook === b.hook && a.cursive === b.cursive && a.passage === b.passage;

/** Troca a figura; o texto acompanha enquanto for uma sugestao nossa. */
export function followFigure(design: StreetDesign, figure: FigureId, seed: number) {
  const isOurs = Object.values(COPY)
    .flat()
    .some((item) => sameTexts(item, design));
  return { figure, photoId: null, ...(isOurs ? pickStreetCopy(figure, seed) : {}) };
}

/** Titulo escrito pela pessoa: o resto da sugestao antiga sai junto. */
export function replaceHook(current: StreetTexts, hook: string): StreetTexts {
  const old = Object.values(COPY)
    .flat()
    .find((item) => item.hook === current.hook);
  const drop = (key: "cursive" | "passage") =>
    old && old[key] === current[key] ? "" : current[key];
  return { hook, cursive: drop("cursive"), passage: drop("passage") };
}

/** Composicoes que ficam boas com esse titulo. */
export function getFittingStreetLayouts(hook: string): StreetLayout[] {
  const text = hook.trim();
  return [
    "figure",
    ...(/\s/.test(text) ? (["stack"] as const) : []),
    ...(text.length <= 16 ? (["arch"] as const) : []),
    "nape",
  ];
}

export function pickStreetDesign(
  seed: number,
  current?: StreetDesign,
): StreetDesign {
  const random = createRandom(seed + 61);
  // Todos os sorteios acontecem sempre, para fixar um item nao mudar os outros.
  const rolls = Array.from({ length: 5 }, () => random());
  const pick = <T>(items: readonly T[], roll: number) =>
    items[Math.floor(roll * items.length)];
  const keep = (key: StreetPinKey) => current?.pinned.includes(key) ?? false;

  const figure =
    current && keep("figure") ? current.figure : pick(FIGURES, rolls[0]).id;
  const texts =
    current && keep("text")
      ? current
      : pickStreetCopy(figure, Math.floor(rolls[1] * 1000));
  // A composicao da nuca nao tem figura: sai menos.
  const layouts = getFittingStreetLayouts(texts.hook);
  return {
    hook: texts.hook,
    cursive: texts.cursive,
    passage: texts.passage,
    figure,
    photoId: current?.photoId ?? null,
    layout:
      current && keep("layout")
        ? current.layout
        : pick(["figure", ...layouts] as const, rolls[2]),
    font:
      current && keep("font")
        ? current.font
        : pick(["tall", "tall", "gothic"] as const, rolls[3]),
    palette:
      current && keep("palette")
        ? current.palette
        : pick(STREET_PALETTES, rolls[4]).id,
    wear: current?.wear ?? 0,
    pinned: current?.pinned ?? [],
    offsets: {},
  };
}
