import { createRandom } from "../random";
import { findPalette, isCustomColor } from "../customColor";
import { type Fabric } from "../shirtColors";
import { type Theme } from "../letters/titleFonts";
import { type PartEdit } from "../types";

export const TYPO_LAYOUTS = [
  { id: "giant", label: "Gigante" },
  { id: "block", label: "Bloco" },
  { id: "quiet", label: "Discreta" },
  { id: "repeat", label: "Repetida" },
  { id: "sliced", label: "Cortada" },
  { id: "entry", label: "Dicionário" },
  { id: "script", label: "Cursiva" },
] as const;
export type TypoLayout = (typeof TYPO_LAYOUTS)[number]["id"];

export const TYPO_FONTS = [
  { id: "condensed", label: "Estreita" },
  { id: "grotesk", label: "Limpa" },
  { id: "wide", label: "Larga" },
  { id: "serif", label: "Clássica" },
  { id: "tall", label: "Serifada" },
  { id: "slab", label: "Cartaz" },
  { id: "heavy", label: "Pesada" },
  { id: "gothic", label: "Gótica" },
  { id: "pirate", label: "Medieval" },
] as const;
export type TypoFont = (typeof TYPO_FONTS)[number]["id"];

export interface TypoPalette {
  id: string;
  label: string;
  /** Elemento dominante. */
  main: string;
  /** Um unico detalhe por arte. */
  accent: string;
}

export const TYPO_PALETTES: TypoPalette[] = [
  { id: "bone", label: "Osso", main: "#f2eee3", accent: "#f2eee3" },
  { id: "red", label: "Osso e vermelho", main: "#f2eee3", accent: "#f0341f" },
  { id: "butter", label: "Amarelo", main: "#ffd447", accent: "#f2eee3" },
  { id: "blue", label: "Osso e azul", main: "#f2eee3", accent: "#6f8dff" },
  { id: "orange", label: "Laranja", main: "#ff6a2b", accent: "#f2eee3" },
  { id: "pink", label: "Rosa", main: "#ffa6cf", accent: "#f2eee3" },
];

const DARK_INK = "#17171a";
/** As cores claras somem no tecido branco: cada uma tem a sua versao funda. */
const DEEP: Record<string, string> = {
  "#f0341f": "#d3230f",
  "#ffd447": "#c98a00",
  "#6f8dff": "#2448d8",
  "#ff6a2b": "#e2490a",
  "#ffa6cf": "#dd3c8a",
};

export function getTypoInks(id: string, fabric: Fabric): TypoPalette {
  const palette = findPalette(TYPO_PALETTES, id, (main) => ({
    ...TYPO_PALETTES[0],
    id: main,
    label: "Outra cor",
    main,
  }));
  if (fabric === "dark") return palette;
  // Cor escolhida pela pessoa sai exatamente como ela pediu.
  if (isCustomColor(id)) return { ...palette, accent: DARK_INK };
  return {
    ...palette,
    main: DEEP[palette.main] ?? DARK_INK,
    accent: DEEP[palette.accent] ?? DARK_INK,
  };
}

export const TYPO_PIN_KEYS = ["text", "layout", "font", "palette"] as const;
export type TypoPinKey = (typeof TYPO_PIN_KEYS)[number];

export const TYPO_TEXT_LIMITS = {
  words: 80,
  caption: 40,
  grammar: 30,
  definition: 110,
};

export interface TypoTexts {
  words: string;
  caption: string;
  /** Classe da palavra e significado, usados so no Dicionario. */
  grammar: string;
  definition: string;
}

export interface TypoDesign extends TypoTexts {
  layout: TypoLayout;
  font: TypoFont;
  palette: string;
  wear: number;
  pinned: TypoPinKey[];
  offsets: Partial<Record<TypoLayout, Partial<Record<string, PartEdit>>>>;
}

const phrase = (words: string, caption = ""): TypoTexts => ({
  words,
  caption,
  grammar: "",
  definition: "",
});
const word = (
  words: string,
  caption: string,
  grammar: string,
  definition: string,
): TypoTexts => ({ words, caption, grammar, definition });

// Placas, avisos, palavras do dia a dia, latim e ingles. Nada de frase motivacional.
// Palavra e frase se alternam, para as opcoes da home virem misturadas.
const COPY: TypoTexts[] = [
  word("Gambiarra", "Provisório desde 2011", "substantivo feminino", "Conserto provisório que ninguém mais troca."),
  phrase("Ars longa", "vita brevis"),
  word("Feriado", "Volto na terça", "substantivo masculino", "Dia em que o banco fecha e a praia enche."),
  phrase("Fiado só amanhã", "A gerência"),
  phrase("Out of order", "Use the stairs"),
  word("Saudade", "Volta logo", "substantivo feminino", "Falta de alguém, de um lugar ou de um tempo que foi bom."),
  phrase("Eppur si muove", "e no entanto se move"),
  word("Overthinking", "Since 3 a.m.", "noun", "Solving at night a problem that will not exist in the morning."),
  phrase("Do not disturb", "Until Monday"),
  word("Preguiça", "Depois eu faço", "substantivo feminino", "Falta de vontade de começar. Também um bicho que dorme muito."),
  phrase("Memento mori", "lembra da morte"),
  word("Cafuné", "Só mais um pouco", "substantivo masculino", "Carinho feito com a ponta dos dedos na cabeça de alguém."),
  phrase("Volto já", "Saí às 14h"),
  word("Perrengue", "Rendeu história", "substantivo masculino", "Aperto que só tem graça depois que passa."),
  phrase("Carpe diem", "colhe o dia"),
  word("Nostalgia", "It was better in the photos", "noun", "Missing a place that has also changed since you left."),
  phrase("Nothing lasts", "not even this"),
  word("Maresia", "Enferruja tudo", "substantivo feminino", "Cheiro de mar. Também o que acaba com a bicicleta de quem mora perto dele."),
  phrase("Só mais cinco minutos", "06:55"),
  word("Boteco", "Aberto até o último", "substantivo masculino", "Bar pequeno, de mesa na calçada e copo americano."),
  phrase("Tempus fugit", "o tempo foge"),
  phrase("Veni vidi vici", "vim, vi e venci"),
  phrase("Wet paint", "Do not touch"),
  phrase("Hoje não", "Amanhã a gente vê"),
  phrase("Cuidado com o degrau"),
  phrase("Empurre", "Puxe"),
  phrase("Entrada pelos fundos", "Toque a campainha"),
];

/** As frases serias da lista; so elas pedem letra medieval. */
const SOLEMN = ["Ars longa", "Memento mori", "Carpe diem", "Tempus fugit", "Veni vidi vici", "Eppur si muove", "Nothing lasts"];

/** Texto escrito pela pessoa pode ser qualquer coisa: conta como neutro. */
export const getTypoTheme = (words: string): Theme =>
  !SOLEMN.includes(words) && COPY.some((copy) => copy.words === words)
    ? "everyday"
    : "text";

/** O Dicionario pede palavra com significado; as outras aceitam qualquer texto. */
export function pickTypoCopy(seed: number, layout?: TypoLayout) {
  const options =
    layout === "entry" ? COPY.filter((copy) => copy.definition) : COPY;
  return options[seed % options.length];
}

/**
 * Texto escrito pela pessoa: o que sobrou da sugestao anterior sai junto,
 * para a linha pequena nao falar de outra palavra.
 */
export function replaceWords(current: TypoTexts, words: string): TypoTexts {
  const old = COPY.find((copy) => copy.words === current.words);
  const drop = (key: "caption" | "grammar" | "definition") =>
    old && old[key] === current[key] ? "" : current[key];
  return {
    words,
    caption: drop("caption"),
    grammar: drop("grammar"),
    definition: drop("definition"),
  };
}

const splitWords = (text: string) => text.trim().split(/\s+/).filter(Boolean);

/**
 * Composicoes que o sorteio usa com esse texto, das mais fortes; as outras
 * continuam no editor.
 */
export function getFittingLayouts({
  words,
  definition,
}: Pick<TypoTexts, "words" | "definition">): TypoLayout[] {
  const list = splitWords(words);
  const { length } = list.join(" ");
  if (list.length <= 1) {
    return definition.trim()
      ? ["entry", "entry", "repeat"]
      : ["repeat", "script"];
  }
  if (length > 32) return ["block", "quiet"];
  return length <= 12 ? ["script", "repeat", "script"] : ["script"];
}

/** Letra larga em palavra comprida vira tira fina: ai sobram as estreitas. */
export function getFittingFonts(
  words: string,
  layout: TypoLayout,
): TypoFont[] {
  if (layout === "entry") return ["grotesk", "serif"];
  if (layout === "script") {
    if (getTypoTheme(words) === "everyday") return ["slab", "heavy"];
    return SOLEMN.includes(words) ? ["pirate", "tall", "pirate"] : ["tall", "slab"];
  }
  if (layout === "quiet") return ["grotesk", "serif", "wide"];
  const longest = Math.max(0, ...splitWords(words).map((item) => item.length));
  if (layout === "giant" && longest > 6) return ["condensed"];
  if (layout === "block") return ["condensed", "grotesk", "wide", "serif"];
  if (layout === "sliced") {
    return longest > 5 ? ["condensed"] : ["condensed", "grotesk"];
  }
  return longest > 8 ? ["condensed", "grotesk"] : ["condensed", "grotesk", "wide"];
}

export function pickTypoDesign(
  seed: number,
  current?: TypoDesign,
): TypoDesign {
  const random = createRandom(seed + 26);
  // Todos os sorteios acontecem sempre, para fixar um item nao mudar os outros.
  const [forLayout, forFont, forPalette] = [random(), random(), random()];
  const pick = <T>(items: readonly T[], roll: number) =>
    items[Math.floor(roll * items.length)];
  const keep = (key: TypoPinKey) => current?.pinned.includes(key) ?? false;

  const texts: TypoTexts =
    current && keep("text") ? current
      : pickTypoCopy(seed, current && keep("layout") ? current.layout : undefined);
  const layout =
    current && keep("layout")
      ? current.layout
      : pick(getFittingLayouts(texts), forLayout);

  return {
    words: texts.words,
    caption: texts.caption,
    grammar: texts.grammar,
    definition: texts.definition,
    layout,
    font:
      current && keep("font")
        ? current.font
        : pick(getFittingFonts(texts.words, layout), forFont),
    palette:
      current && keep("palette")
        ? current.palette
        : pick(TYPO_PALETTES, forPalette).id,
    wear: current?.wear ?? 0,
    pinned: current?.pinned ?? [],
    offsets: {},
  };
}
