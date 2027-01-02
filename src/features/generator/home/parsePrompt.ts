import { type BrutalImage } from "../brutal/images";
import { COMPOSITION_WORDS, TREATMENT_WORDS } from "../brutal/style";
import { PLACEMENTS, type Placement } from "../presets";
import { SCENE_WORDS } from "../retro/style";
import { SHIRT_COLORS, type ShirtColorId, type ShirtFit } from "../shirtColors";
import { type Wish } from "../styleModule";
import { FIGURE_WORDS, TONE_WORDS } from "../street/style";
import { getStyleGroup, STYLE_GROUPS, STYLES, type StyleGroup } from "../styles";
import { type Designs, type StyleId } from "../types";
import { find, IMAGES, labelOf, type Vocabulary } from "../vocabulary";

// Entende o pedido por palavras-chave, sem IA. O resultado (`Brief`) e o mesmo
// formato que uma IA vai preencher no futuro: o resto do app nao muda.
// As palavras de cada estilo ficam no `style.ts` dele; aqui so o que vale para
// todos e a escolha do estilo.

export interface Brief<K extends StyleId = StyleId> {
  style: K;
  /** Pedido de um grupo inteiro: um por estilo que entra nas opcoes. */
  mix?: Brief[];
  group?: string;
  /** Textos e escolhas para o desenho. */
  wish: Wish<Designs[K]>;
  shirtColor: ShirtColorId | null;
  fit: ShirtFit | null;
  placement: Placement | null;
  /** O que foi entendido, para mostrar a pessoa. */
  understood: string[];
  /** Pedidos que o gerador ainda nao atende. */
  notes: string[];
}

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** "camiseta vinho", "camisa oversized azul marinho"... */
const shirtOf = (color: string) =>
  new RegExp(
    `\\b(camiseta|camisa|blusa|tecido|oversized?)s?( oversized?)? (${color})\\b`,
  );

const SHIRT_WORDS: Vocabulary<ShirtColorId> = [
  ["red", shirtOf("vermelh[oa]")],
  ["wine", shirtOf("vinho|bordo")],
  ["navy", shirtOf("(azul )?marinho|azul escur[oa]|azul")],
  ["forest", shirtOf("verde")],
  ["brown", shirtOf("marrom")],
  ["graphite", shirtOf("grafite|cinza|chumbo")],
  ["white", shirtOf("branc[oa]")],
  ["washed", /\b(lavad[oa]s?|estonad[oa]s?|washed|acid wash)\b/],
  ["black", shirtOf("pret[oa]")],
];

/** Estilo citado pelo nome ou pela epoca; o primeiro da lista vence. */
const STYLE_NAMES: Vocabulary<StyleId> = [
  ["brutal", /\b(neo[- ]?brutalis[mt][oa]?|brutalis[mt][oa]?|brutal)\b/],
  ["bootleg", /\bbootleg\b/],
  ["glitch", /\b(glitch(ado|ed)?|falha digital|distorcid[oa]s?|distorcao|corrompid[oa]s?|cyber|cyberpunk|pixelad[oa]s?|bugad[oa]s?|hacker)\b/],
  ["metal", /\b(gotic[oa]s?|metal|death|black metal|rock|banda|satanic[oa]|demonios?|demon|gargulas?|corvos?|trevas|turne|heavy|hardcore|espinhos?|anime|manga|e-?girls?)\b/],
  ["eighties", /\b(anos 80|80s|oitentista|synthwave|outrun|vaporwave|retrowave|neon|fliperama|fita cassete|vintage|anos (60|70)|setentista|por do sol|sunset|verao)\b/],
  // Por ultimo: "gotico com gravura" e gotico.
  ["street", /\bgravuras?\b/],
];
/** Nome de grupo, pelo primeiro estilo dele; um estilo citado vence. */
const GROUP_NAMES: Vocabulary<StyleId> = [
  ["brutal", /\b(street ?wear|street|estilo de rua|hype)\b/],
  ["eighties", /\bretro\b/],
];
const BOOTLEG_WORDS =
  /\b(rap|anos 90|homenagem|fotos?|nomes?|namorad[oa]|espos[oa]|marido|mae|pai|avo|filh[oa]s?|amig[oa]s?|casal|pets?|cachorr[oa]s?|gat[oa]s?|aniversario)\b/;
const TYPO_WORDS =
  /\b((so|somente|apenas) (o |um )?(texto|letras?|frases?|palavras?|escrit[oa])|tipografi(a|c[oa]s?)|lettering|frases?|verbete|dicionario|minimalistas?)\b/;

const RAGLAN = /\braglan\b/;
const OVERSIZED = /\b(over ?sized?|largona|largad[oa])\b/;

/** Palavras que podem vir depois de "com" sem ser o assunto da imagem. */
const NOT_A_SUBJECT = new Set(
  "a o as os um uma sol foto fotos texto frase nome logo fundo cor cores estilo escrito escrita letra letras titulo imagem estampa minha meu desenho arte camiseta tipo algo tons tom efeito numero data preto preta".split(
    " ",
  ),
);

const FAMILY =
  "namorad[oa]|espos[oa]|marido|mãe|mae|pai|avó|avô|vó|vô|filh[oa]|amig[oa]|irm[ãa]o?|cachorr[oa]|gat[oa]";

const tidy = (value: string | undefined, limit: number) => {
  const clean = value?.trim().replace(/[.,;!]+$/, "") ?? "";
  return clean === "" ? null : clean.slice(0, limit).trim();
};

/** Separa o que deve ser escrito na camiseta do resto do pedido. */
function extractTexts(prompt: string) {
  const texts = [...prompt.matchAll(/["“”«»]([^"“”«»]+)["“”«»]/g)].map(
    (match) => match[1],
  );
  let rest = prompt.replace(/["“”«»][^"“”«»]+["“”«»]/g, " ");

  // "para minha mãe Lúcia", "do meu cachorro Thor": o nome vem primeiro.
  const relative = new RegExp(
    `(?:${FAMILY})\\s+(\\p{Lu}[\\p{L}]+(?:\\s+\\p{Lu}[\\p{L}]+)?)`,
    "u",
  ).exec(rest);
  if (relative) {
    texts.unshift(relative[1]);
    rest = rest.replace(relative[1], " ");
  }
  if (texts.length > 0) return { texts, rest };

  const stop = "(?=\\s+(?:com|em|na|nas|no|nos|e|de cor|cor|estilo)\\s|[,.;]|$)";
  // Em "só texto vermelho", texto e o estilo, nao o que vai escrito.
  const written = new RegExp(
    `(?:escrit[oa]|dizendo|texto|título|titulo|nome)\\s*:?\\s+(.+?)${stop}`,
    "i",
  ).exec(rest.replace(/(só|so|somente|apenas)\s+((o|um)\s+)?texto/i, " "));
  return written
    ? { texts: [written[1]], rest: rest.replace(written[1], " ") }
    : { texts, rest };
}

function findPlacement(text: string): Placement | null {
  if (/\b(frente e (nas )?costas|dois lados|ambos os lados)\b/.test(text)) {
    return "both";
  }
  if (/\bcostas\b/.test(text)) {
    return /\b(logo|peito|frente)\b/.test(text) ? "logo" : "back";
  }
  return /\bfrente\b/.test(text) ? "front" : null;
}

/** Estilo citado pelo nome vence; depois o grupo; senao, o assunto do pedido. */
function findStyle(
  text: string,
  image: BrutalImage | null,
  hasTitle: boolean,
): StyleId | StyleGroup {
  const named = find(text, STYLE_NAMES);
  if (named) return named;
  const inGroup = find(text, GROUP_NAMES);
  if (inGroup) return getStyleGroup(inGroup);
  const hasFigure = find(text, FIGURE_WORDS) !== null;
  // Oversized, frase de fe ou figura que o neo-brutalismo nao tem.
  if (
    OVERSIZED.test(text) ||
    find(text, TONE_WORDS) === "faith" ||
    (hasFigure && image === null)
  ) {
    return getStyleGroup("street");
  }
  if (image !== null) return "brutal";
  if (TYPO_WORDS.test(text)) return "typo";
  if (BOOTLEG_WORDS.test(text)) return "bootleg";
  const hasScene = find(text, SCENE_WORDS) !== null;
  // Pediu so um texto, sem nenhum desenho: a letra e a arte.
  if (hasTitle && !hasScene && !/\bcom\b/.test(text)) {
    return find(text, COMPOSITION_WORDS) || find(text, TREATMENT_WORDS)
      ? "brutal"
      : "typo";
  }
  return hasScene ? "eighties" : "brutal";
}

/** Desenho citado que nenhum estilo conhece. */
function findUnknownSubject(text: string, style: StyleId) {
  const vocabularies = [
    STYLES[style].prompt.colors,
    STYLE_NAMES,
    GROUP_NAMES,
    ...STYLE_GROUPS.flatMap(({ styles }) => styles).flatMap((id) => STYLES[id].prompt.words),
  ];
  const subject =
    /\b(?:(?:com|de)\s+(?:(?:um|uma|uns|umas)\s+)?|(?:um|uma)\s+)([a-z]{3,})/g;
  return [...text.matchAll(subject)]
    .map(([, word]) => word)
    .find(
      (word) =>
        !NOT_A_SUBJECT.has(word) &&
        !OVERSIZED.test(word) &&
        !RAGLAN.test(word) &&
        !vocabularies.some((words) => find(word, words) !== null),
    );
}

/** Pedido de um estilo, sem mais nada. */
export const createBrief = (style: StyleId): Brief => ({
  style,
  wish: { title: null, phrase: null, color: null, choices: {}, pins: [] },
  shirtColor: null,
  fit: null,
  placement: null,
  understood: [STYLES[style].fullName],
  notes: [],
});

export function parsePrompt(prompt: string): Brief {
  const { texts, rest } = extractTexts(prompt);
  const text = plain(rest);
  const found = findStyle(text, find(text, IMAGES), texts.length > 0);
  if (typeof found === "string") return readAs(found, texts, rest).brief;

  // Do grupo, entram os estilos que entenderam mais coisas do pedido.
  const readings = found.styles.map((style) => readAs(style, texts, rest));
  const best = Math.max(...readings.map(({ matches }) => matches));
  const chosen = readings.filter(({ matches }) => matches === best);
  const mix = chosen.map(({ brief }) => brief);
  if (mix.length === 1) return mix[0];
  return {
    ...mix[0],
    mix,
    group: found.label,
    understood: [
      ...new Set([
        found.label,
        // A mesma cor tem um nome em cada estilo: vale o do primeiro.
        ...chosen.flatMap(({ brief, colorLabel }, i) =>
          brief.understood.slice(1).filter((label) => i === 0 || label !== colorLabel),
        ),
      ]),
    ],
  };
}

/** Le o pedido com as palavras de um estilo. */
function readAs(style: StyleId, texts: string[], rest: string) {
  let text = plain(rest);
  const notes: string[] = [];

  // "camiseta branca" fala do tecido, nao da cor da estampa.
  const shirtColor = find(text, SHIRT_WORDS);
  const fit: ShirtFit | null = RAGLAN.test(text)
    ? "raglan"
    : OVERSIZED.test(text)
      ? "oversized"
      : null;

  const image = find(text, IMAGES);
  const { fullName, fields, palettes, pinKeys } = STYLES[style];
  const { colors, titleField, phraseField, read } = STYLES[style].prompt;
  const understood = [fullName];
  for (const [, pattern] of SHIRT_WORDS) text = text.replace(pattern, " ");
  if (fit) understood.push(`Camiseta ${fit}`);
  if (shirtColor && shirtColor !== "black" && fit !== "raglan") {
    understood.push(
      shirtColor === "washed"
        ? "Camiseta lavada"
        : `Camiseta ${labelOf(SHIRT_COLORS, shirtColor)?.toLowerCase()}`,
    );
  }

  const title = tidy(texts[0], fields[titleField].limit);
  const phrase = tidy(texts[1], fields[phraseField].limit);
  if (title) understood.push(`“${title}”`);
  if (phrase) understood.push(`“${phrase}”`);
  const color = find(text, colors);
  const placement = findPlacement(text);
  const reading = read(text, { image, title, phrase });
  const colorLabel = labelOf(palettes, color);
  const known = [colorLabel, ...reading.labels].filter(
    (label): label is string => Boolean(label),
  );
  understood.push(...known);
  const where = labelOf(PLACEMENTS, placement);
  if (where) understood.push(where);

  notes.push(...(reading.notes ?? []));
  const unknown = reading.isSubjectKnown ? null : findUnknownSubject(text, style);
  if (unknown) {
    notes.push(
      `Ainda não tenho imagem de “${unknown}”. No editor você pode usar a sua.`,
    );
  }

  const brief: Brief = {
    style,
    wish: {
      title,
      phrase,
      color,
      choices: reading.choices,
      pins: [
        ...(title && pinKeys.includes("text") ? ["text"] : []),
        ...(color ? ["palette"] : []),
        ...reading.pins,
      ],
    },
    shirtColor,
    fit,
    placement,
    understood,
    notes,
  };
  return { brief, colorLabel, matches: known.length };
}
