import {
  BACKDROPS,
  BOOT_PALETTES,
  BOOT_TEXT_LIMITS,
  type Backdrop,
  type BootPinKey,
} from "../bootleg/design";
import {
  COMPOSITIONS,
  PALETTES,
  TEXT_LIMITS,
  type CompositionId,
  type PinKey,
} from "../brutal/design";
import { type ImageId } from "../brutal/imagery";
import { type Treatment } from "../brutal/tone";
import { PLACEMENTS, type Placement } from "../presets";
import { type StyleId } from "../types";

// Entende o pedido por palavras-chave, sem IA. O resultado (`Brief`) e o mesmo
// formato que uma IA vai preencher no futuro: o resto do app nao muda.

export interface Brief {
  style: StyleId;
  title: string | null;
  phrase: string | null;
  color: string | null;
  image: ImageId | null;
  composition: CompositionId | null;
  treatment: Treatment | null;
  backdrop: Backdrop | null;
  isMono: boolean;
  placement: Placement | null;
  brutalPins: PinKey[];
  bootPins: BootPinKey[];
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

type Vocabulary<T extends string> = [T, RegExp][];

const IMAGES: Vocabulary<ImageId> = [
  ["skull", /\b(caveiras?|cranios?|esqueletos?)\b/],
  ["tower", /\b(predios?|torres?|cidades?|concreto|arquitetura|edificios?|urban[oa]s?)\b/],
  ["eye", /\b(olhos?|olhar|visao)\b/],
  ["flower", /\b(flor(es)?|dalias?|floral)\b/],
  ["chain", /\b(correntes?|elos?)\b/],
  ["peaks", /\b(montanhas?|picos?|serras?|lua)\b/],
];

const TREATMENT_LABELS: Record<Treatment, string> = {
  dots: "Impressão em pontos",
  lines: "Impressão em linhas",
  pixels: "Impressão xerox",
};

const IMAGE_LABELS: Record<ImageId, string> = {
  skull: "Caveira",
  tower: "Prédio",
  eye: "Olho",
  flower: "Flor",
  chain: "Corrente",
  peaks: "Montanha",
};

const BRUTAL_COLORS: Vocabulary<string> = [
  ["mono", /\b(preto e branco|pb|p&b|monocromatic[oa]|branc[oa]s?|osso|bege)\b/],
  ["laranja", /\blaranjas?\b/],
  ["acido", /\b(verdes?|limao|neon|amarel[oa]s?|acid[oa])\b/],
  ["vermelho", /\bvermelh[oa]s?\b/],
  ["violeta", /\b(rox[oa]s?|violetas?|lilas)\b/],
  ["ciano", /\b(azul|azuis|ciano|turquesa)\b/],
];

const BOOT_COLORS: Vocabulary<string> = [
  ["gold", /\b(dourad[oa]s?|ouro|amarel[oa]s?)\b/],
  ["fire", /\b(vermelh[oa]s?|fogo|laranjas?)\b/],
  ["ice", /\b(azul|azuis|gelo|ciano)\b/],
  ["pink", /\b(rosa|pink)\b/],
  ["violet", /\b(rox[oa]s?|violetas?|lilas)\b/],
  ["chrome", /\b(prata|pratead[oa]s?|cromad[oa]s?|cromo|metalic[oa]s?|cinzas?|branc[oa]s?)\b/],
];

const LAYOUT_WORDS: Vocabulary<CompositionId> = [
  ["monolito", /\bmonolito\b/],
  ["poster", /\b(posters?|cartaz|cartazes|revista)\b/],
  ["grade", /\b(grade|mosaico|quadros?)\b/],
  ["eco", /\b(eco|repetid[oa]s?|repetindo)\b/],
  ["torre", /\bvertical\b/],
  ["alerta", /\b(alertas?|avisos?|perigo)\b/],
];

const TREATMENTS: Vocabulary<Treatment> = [
  ["dots", /\b(pontos|reticula|halftone)\b/],
  ["lines", /\b(linhas|listras)\b/],
  ["pixels", /\b(xerox|pixels?|pixelad[oa])\b/],
];

const BACKDROP_WORDS: Vocabulary<Backdrop> = [
  ["bolts", /\b(raios?|relampagos?)\b/],
  ["burst", /\b(explosao|sol|brilho)\b/],
  ["smoke", /\b(fumaca|nevoa)\b/],
  ["panel", /\b(painel|moldura)\b/],
];

const BRUTAL_WORDS = /\b(neo[- ]?brutalis[mt][oa]?|brutalis[mt][oa]?|brutal)\b/;
const BOOTLEG_WORDS =
  /\b(bootleg|rap|anos 90|homenagem|fotos?|nomes?|namorad[oa]|espos[oa]|marido|mae|pai|avo|filh[oa]s?|amig[oa]s?|casal|pets?|cachorr[oa]s?|gat[oa]s?|aniversario)\b/;

/** Palavras que podem vir depois de "com" sem ser o assunto da imagem. */
const NOT_A_SUBJECT = new Set(
  "a o as os um uma foto fotos texto frase nome logo fundo cor cores estilo escrito escrita letra letras titulo imagem estampa minha meu desenho arte camiseta tipo algo tons tom efeito numero data preto preta".split(
    " ",
  ),
);

const FAMILY =
  "namorad[oa]|espos[oa]|marido|mãe|mae|pai|avó|avô|vó|vô|filh[oa]|amig[oa]|irm[ãa]o?|cachorr[oa]|gat[oa]";

function find<T extends string>(text: string, vocabulary: Vocabulary<T>) {
  return vocabulary.find(([, pattern]) => pattern.test(text))?.[0] ?? null;
}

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
  const written = new RegExp(
    `(?:escrit[oa]|dizendo|texto|título|titulo|nome)\\s*:?\\s+(.+?)${stop}`,
    "i",
  ).exec(rest);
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

export function parsePrompt(prompt: string): Brief {
  const { texts, rest } = extractTexts(prompt);
  let text = plain(rest);
  const understood: string[] = [];
  const notes: string[] = [];

  // "camiseta branca" fala do tecido, nao da cor da estampa.
  const whiteShirt = /\b(camiseta|camisa|blusa)s?\s+branca\b/;
  if (whiteShirt.test(text)) {
    notes.push("Por enquanto a camiseta é só preta.");
    text = text.replace(whiteShirt, " ");
  }

  const image = find(text, IMAGES);
  const style: StyleId = BRUTAL_WORDS.test(text)
    ? "brutal"
    : BOOTLEG_WORDS.test(text) && image === null
      ? "bootleg"
      : /\bbootleg\b/.test(text)
        ? "bootleg"
        : "brutal";
  const isBootleg = style === "bootleg";
  understood.push(isBootleg ? "Bootleg" : "Neo-brutalism");

  const [first, second] = texts;
  const title = tidy(
    first,
    isBootleg ? BOOT_TEXT_LIMITS.name : TEXT_LIMITS.title,
  );
  const phrase = tidy(
    second,
    isBootleg ? BOOT_TEXT_LIMITS.tribute : TEXT_LIMITS.phrase,
  );
  if (title) understood.push(`“${title}”`);
  if (phrase) understood.push(`“${phrase}”`);

  const isMono = /\b(preto e branco|pb|p&b)\b/.test(text);
  const color = find(text, isBootleg ? BOOT_COLORS : BRUTAL_COLORS);
  const palettes: { id: string; label: string }[] = isBootleg
    ? BOOT_PALETTES
    : PALETTES;
  const colorLabel = palettes.find((item) => item.id === color)?.label;
  if (colorLabel) understood.push(colorLabel);
  if (!isBootleg && color === null && /\b(rosa|pink|dourad[oa]|marrom)\b/.test(text)) {
    notes.push("Essa cor ainda não existe no neo-brutalism. Escolhi outras.");
  }

  const composition = isBootleg ? null : find(text, LAYOUT_WORDS);
  const treatment = isBootleg ? null : find(text, TREATMENTS);
  const backdrop = isBootleg ? find(text, BACKDROP_WORDS) : null;
  const placement = findPlacement(text);
  if (!isBootleg && image) understood.push(IMAGE_LABELS[image]);
  if (treatment) understood.push(TREATMENT_LABELS[treatment]);
  const label = (items: readonly { id: string; label: string }[], id: string | null) =>
    items.find((item) => item.id === id)?.label;
  for (const found of [
    label(COMPOSITIONS, composition),
    label(BACKDROPS, backdrop),
    label(PLACEMENTS, placement),
  ]) {
    if (found) understood.push(found);
  }

  if (isBootleg) {
    notes.push("As fotos deste estilo entram no próximo passo, no editor.");
  } else if (image === null) {
    const subject =
      /\b(?:(?:com|de)\s+(?:(?:um|uma|uns|umas)\s+)?|(?:um|uma)\s+)([a-z]{3,})/g;
    for (const [, word] of text.matchAll(subject)) {
      const known =
        NOT_A_SUBJECT.has(word) ||
        [BRUTAL_COLORS, LAYOUT_WORDS, TREATMENTS].some(
          (vocabulary) => find(word, vocabulary as Vocabulary<string>) !== null,
        );
      if (known) continue;
      notes.push(
        `Ainda não tenho imagem de “${word}”. No editor você pode usar a sua.`,
      );
      break;
    }
  }

  return {
    style,
    title,
    phrase,
    color,
    image,
    composition,
    treatment,
    backdrop,
    isMono,
    placement,
    brutalPins: [
      ...(title ? (["text"] as const) : []),
      ...(composition ? (["composition"] as const) : []),
      ...(image ? (["image"] as const) : []),
      ...(color ? (["palette"] as const) : []),
      ...(treatment ? (["treatment"] as const) : []),
    ],
    bootPins: [
      ...(color ? (["palette"] as const) : []),
      ...(backdrop ? (["backdrop"] as const) : []),
      ...(isMono ? (["tone"] as const) : []),
    ],
    understood,
    notes,
  };
}
