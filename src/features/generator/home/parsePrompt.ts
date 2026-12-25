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
import {
  METAL_LAYOUTS,
  METAL_PALETTES,
  METAL_TEXT_LIMITS,
  type MetalLayout,
  type MetalPinKey,
  type SubjectId,
} from "../metal/design";
import { PLACEMENTS, type Placement } from "../presets";
import {
  RETRO_LAYOUTS,
  RETRO_PALETTES,
  RETRO_TEXT_LIMITS,
  SCENES,
  type RetroLayout,
  type RetroPinKey,
  type SceneId,
} from "../retro/design";
import { SHIRT_COLORS, type ShirtColorId, type ShirtFit } from "../shirtColors";
import {
  FIGURES,
  STREET_LAYOUTS,
  STREET_PALETTES,
  STREET_TEXT_LIMITS,
  STREET_TONES,
  type FigureId,
  type StreetLayout,
  type StreetPinKey,
  type StreetTone,
} from "../street/design";
import {
  TYPO_LAYOUTS,
  TYPO_PALETTES,
  TYPO_TEXT_LIMITS,
  type TypoLayout,
  type TypoPinKey,
} from "../typo/design";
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
  scene: SceneId | null;
  retroLayout: RetroLayout | null;
  metalLayout: MetalLayout | null;
  typoLayout: TypoLayout | null;
  streetLayout: StreetLayout | null;
  figure: FigureId | null;
  tone: StreetTone | null;
  shirtColor: ShirtColorId | null;
  fit: ShirtFit | null;
  subject: SubjectId | null;
  hasWings: boolean;
  isMono: boolean;
  placement: Placement | null;
  brutalPins: PinKey[];
  bootPins: BootPinKey[];
  retroPins: RetroPinKey[];
  metalPins: MetalPinKey[];
  typoPins: TypoPinKey[];
  streetPins: StreetPinKey[];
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

const RETRO_COLORS: Vocabulary<string> = [
  ["sunset", /\b(laranjas?|vermelh[oa]s?|amarel[oa]s?|quentes?|terros[oa]s?)\b/],
  ["forest", /\b(verdes?|mata|musgo)\b/],
  ["night", /\b(rox[oa]s?|rosa|pink|neon|noite|lilas)\b/],
  ["ocean", /\b(azul|azuis|oceano)\b/],
  ["beach", /\b(turquesa|coral|ciano)\b/],
];

const METAL_COLORS: Vocabulary<string> = [
  ["blood", /\b(vermelh[oa]s?|sangue)\b/],
  ["bone", /\b(branc[oa]s?|osso|preto e branco|pb)\b/],
  ["steel", /\b(cinzas?|prata|aco)\b/],
  ["poison", /\b(verdes?|acid[oa]|neon)\b/],
  ["plague", /\b(rox[oa]s?|violetas?)\b/],
];

const TYPO_COLORS: Vocabulary<string> = [
  ["red", /\bvermelh[oa]s?\b/],
  ["butter", /\b(amarel[oa]s?|dourad[oa]s?)\b/],
  ["blue", /\b(azul|azuis)\b/],
  ["orange", /\blaranjas?\b/],
  ["pink", /\b(rosa|pink)\b/],
  ["bone", /\b(branc[oa]s?|preto e branco|pb|osso|bege)\b/],
];

const STREET_COLORS: Vocabulary<string> = [
  ["red", /\bvermelh[oa]s?\b/],
  ["gold", /\b(dourad[oa]s?|ouro|amarel[oa]s?)\b/],
  ["blue", /\b(azul|azuis)\b/],
  ["green", /\bverdes?\b/],
  ["pink", /\b(rosa|pink)\b/],
  ["mono", /\b(preto e branco|pb|p&b|uma cor|monocromatic[oa])\b/],
];

const FIGURE_WORDS: Vocabulary<FigureId> = [
  ["youth", /\b(estatuas?|esculturas?|bustos?|marmore|greg[oa]s?|roman[oa]s?)\b/],
  ["skull", /\b(caveiras?|cranios?|esqueletos?)\b/],
  ["eye", /\b(olhos?|olhar)\b/],
  ["flower", /\b(flor(es)?|dalias?|floral)\b/],
];

const STREET_LAYOUT_WORDS: Vocabulary<StreetLayout> = [
  ["nape", /\b(nuca|discret[oa]s?|pequen[oa]s?|minimalistas?)\b/],
  ["arch", /\b(arco|arquead[oa]|curv[oa]d?[oa]?)\b/],
  ["stack", /\b((so|somente|apenas) (o |um )?(texto|letras?|frases?|titulo))\b/],
];

const TONE_WORDS: Vocabulary<StreetTone> = [
  ["faith", /\b(fe|gospel|crista|cristao|evangelic[oa]s?|religios[oa]s?|biblic[oa]s?|biblia|versiculos?|salmos?)\b/],
  ["english", /\b(em ingles|ingles|english)\b/],
  ["humor", /\b(engracad[oa]s?|humor|zoeira|divertid[oa]s?)\b/],
  ["serious", /\b(seri[oa]s?|latim)\b/],
];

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

const TYPO_LAYOUT_WORDS: Vocabulary<TypoLayout> = [
  ["entry", /\b(dicionario|verbete|significado|definicao)\b/],
  ["repeat", /\b(repetid[oa]s?|repetindo|repeticao|eco)\b/],
  ["sliced", /\b(cortad[oa]s?|fatiad[oa]s?)\b/],
  ["quiet", /\b(discret[oa]s?|minimalistas?|pequen[oa]s?|simples)\b/],
  ["giant", /\b(gigantes?|enormes?|grandes?)\b/],
  ["block", /\bblocos?\b/],
];

const METAL_LAYOUT_WORDS: Vocabulary<MetalLayout> = [
  ["tour", /\b(turne|datas|shows?|tour)\b/],
  ["logo", /\b(so o logo|so o nome|so letra|so escrito|logotipo)\b/],
  ["altar", /\baltar\b/],
  ["ritual", /\b(ritual|pentagrama)\b/],
];

const SCENE_WORDS: Vocabulary<SceneId> = [
  ["waves", /\b(mar|ondas?|surfe?|surfista|praias?)\b/],
  ["palms", /\b(palmeiras?|coqueiros?|ilhas?|tropical|havai)\b/],
  ["mountains", /\b(montanhas?|serras?|picos?|trilhas?)\b/],
  ["desert", /\b(desertos?|cactos?|cactus)\b/],
  ["road", /\b(estradas?|rotas?|viagem|viagens|rodovia|moto)\b/],
  ["forest", /\b(florestas?|matas?|pinheiros?|acampamento|camping|natureza)\b/],
];

const RETRO_LAYOUT_WORDS: Vocabulary<RetroLayout> = [
  ["badge", /\b(emblema|escudo|redond[oa]|selo)\b/],
  ["rainbow", /\b(faixas?|listras?|arco[- ]iris)\b/],
  ["card", /\b(cartao|posters?|cartaz|postal)\b/],
  ["stack", /\b(eco|repetid[oa]s?)\b/],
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

const METAL_WORDS =
  /\b(gotic[oa]s?|metal|death|black metal|rock|banda|satanic[oa]|demonio|demon|trevas|turne|heavy|hardcore|espinhos?)\b/;
const RETRO_WORDS =
  /\b(retro|vintage|anos (60|70|80)|setentista|por do sol|sunset|verao)\b/;
const BRUTAL_WORDS = /\b(neo[- ]?brutalis[mt][oa]?|brutalis[mt][oa]?|brutal)\b/;
const BOOTLEG_WORDS =
  /\b(bootleg|rap|anos 90|homenagem|fotos?|nomes?|namorad[oa]|espos[oa]|marido|mae|pai|avo|filh[oa]s?|amig[oa]s?|casal|pets?|cachorr[oa]s?|gat[oa]s?|aniversario)\b/;

const STREET_WORDS = /\b(street ?wear|street|estilo de rua|hype)\b/;
const RAGLAN = /\braglan\b/;
const OVERSIZED = /\b(over ?sized?|largona|largad[oa])\b/;

const TYPO_WORDS =
  /\b((so|somente|apenas) (o |um )?(texto|letras?|frases?|palavras?|escrit[oa])|tipografi(a|c[oa]s?)|lettering|frases?|verbete|dicionario|minimalistas?)\b/;

/** Palavras que podem vir depois de "com" sem ser o assunto da imagem. */
const NOT_A_SUBJECT = new Set(
  "a o as os um uma sol foto fotos texto frase nome logo fundo cor cores estilo escrito escrita letra letras titulo imagem estampa minha meu desenho arte camiseta tipo algo tons tom efeito numero data preto preta".split(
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

const STYLE_LABELS: Record<StyleId, string> = {
  brutal: "Neo-brutalism",
  retro: "Retrô",
  metal: "Gótico",
  street: "Streetwear",
  typo: "Só texto",
  bootleg: "Bootleg",
};

/** Estilo citado pelo nome vence; senao, vale o assunto do pedido. */
function findStyle(
  text: string,
  image: ImageId | null,
  scene: SceneId | null,
  hasTitle: boolean,
): StyleId {
  if (BRUTAL_WORDS.test(text)) return "brutal";
  if (STREET_WORDS.test(text)) return "street";
  if (/\bbootleg\b/.test(text)) return "bootleg";
  if (METAL_WORDS.test(text)) return "metal";
  if (RETRO_WORDS.test(text)) return "retro";
  const figure = find(text, FIGURE_WORDS);
  // Oversized ou frase de fe sem estilo citado, ou uma figura so daqui.
  if (
    OVERSIZED.test(text) ||
    find(text, TONE_WORDS) === "faith" ||
    (figure !== null && image === null)) {
    return "street";
  }
  if (TYPO_WORDS.test(text) && image === null) return "typo";
  if (BOOTLEG_WORDS.test(text) && image === null) return "bootleg";
  // Pediu so um texto, sem nenhum desenho: a letra e a arte.
  if (hasTitle && image === null && scene === null && !/\bcom\b/.test(text)) {
    return find(text, LAYOUT_WORDS) || find(text, TREATMENTS) ? "brutal" : "typo";
  }
  return scene !== null && image === null ? "retro" : "brutal";
}

export function parsePrompt(prompt: string): Brief {
  const { texts, rest } = extractTexts(prompt);
  let text = plain(rest);
  const understood: string[] = [];
  const notes: string[] = [];

  // "camiseta branca" fala do tecido, nao da cor da estampa.
  const shirtColor = find(text, SHIRT_WORDS);
  const fit: ShirtFit | null = RAGLAN.test(text)
    ? "raglan"
    : OVERSIZED.test(text)
      ? "oversized"
      : null;

  const image = find(text, IMAGES);
  const scene = find(text, SCENE_WORDS);
  const style = findStyle(text, image, scene, texts.length > 0);
  understood.push(STYLE_LABELS[style]);
  for (const [, pattern] of SHIRT_WORDS) text = text.replace(pattern, " ");
  if (fit) understood.push(`Camiseta ${fit}`);
  const cloth = SHIRT_COLORS.find((item) => item.id === shirtColor);
  if (cloth && shirtColor !== "white" && shirtColor !== "black" && fit !== "raglan") {
    understood.push(
      shirtColor === "washed"
        ? "Camiseta lavada"
        : `Camiseta ${cloth.label.toLowerCase()}`,
    );
  }
  if (shirtColor === "white" || fit === "raglan") {
    if (style === "brutal" || style === "typo" || style === "street") {
      if (fit !== "raglan") understood.push("Camiseta branca");
    } else {
      notes.push("Este estilo ainda não sai em camiseta branca. Mostrei na preta.");
    }
  }

  const [titleLimit, phraseLimit] = {
    brutal: [TEXT_LIMITS.title, TEXT_LIMITS.phrase],
    bootleg: [BOOT_TEXT_LIMITS.name, BOOT_TEXT_LIMITS.tribute],
    retro: [RETRO_TEXT_LIMITS.headline, RETRO_TEXT_LIMITS.tagline],
    metal: [METAL_TEXT_LIMITS.band, METAL_TEXT_LIMITS.verse],
    street: [STREET_TEXT_LIMITS.hook, STREET_TEXT_LIMITS.cursive],
    typo: [TYPO_TEXT_LIMITS.words, TYPO_TEXT_LIMITS.definition],
  }[style];
  const title = tidy(texts[0], titleLimit);
  const phrase = tidy(texts[1], phraseLimit);
  if (title) understood.push(`“${title}”`);
  if (phrase) understood.push(`“${phrase}”`);

  const isMono = /\b(preto e branco|pb|p&b)\b/.test(text);
  const colors = {
    brutal: { words: BRUTAL_COLORS, palettes: PALETTES },
    bootleg: { words: BOOT_COLORS, palettes: BOOT_PALETTES },
    retro: { words: RETRO_COLORS, palettes: RETRO_PALETTES },
    metal: { words: METAL_COLORS, palettes: METAL_PALETTES },
    typo: { words: TYPO_COLORS, palettes: TYPO_PALETTES },
    street: { words: STREET_COLORS, palettes: STREET_PALETTES },
  }[style];
  const color = find(text, colors.words);
  const palettes: { id: string; label: string }[] = colors.palettes;
  const colorLabel = palettes.find((item) => item.id === color)?.label;
  if (colorLabel) understood.push(colorLabel);
  if (style === "brutal" && color === null && /\b(rosa|pink|dourad[oa]|marrom)\b/.test(text)) {
    notes.push("Essa cor ainda não existe no neo-brutalism. Escolhi outras.");
  }

  const isBrutal = style === "brutal";
  const isRetro = style === "retro";
  const isMetal = style === "metal";
  const isTypo = style === "typo";
  const isStreet = style === "street";
  const figure = isStreet ? find(text, FIGURE_WORDS) : null;
  const streetLayout = isStreet ? find(text, STREET_LAYOUT_WORDS) : null;
  const tone = isStreet && !title ? find(text, TONE_WORDS) : null;
  const typoLayout = isTypo ? find(text, TYPO_LAYOUT_WORDS) : null;
  const metalLayout = isMetal ? find(text, METAL_LAYOUT_WORDS) : null;
  const subject =
    isMetal && (image === "skull" || image === "eye" || image === "flower")
      ? image
      : null;
  const composition = isBrutal ? find(text, LAYOUT_WORDS) : null;
  const treatment = isBrutal ? find(text, TREATMENTS) : null;
  const backdrop = style === "bootleg" ? find(text, BACKDROP_WORDS) : null;
  const retroLayout = isRetro ? find(text, RETRO_LAYOUT_WORDS) : null;
  const placement = findPlacement(text);
  if ((isBrutal || subject) && image) understood.push(IMAGE_LABELS[image]);
  const hasWings = isMetal && /\basas?\b/.test(text);
  if (hasWings) understood.push("Asas");
  if (treatment) understood.push(TREATMENT_LABELS[treatment]);
  const label = (items: readonly { id: string; label: string }[], id: string | null) =>
    items.find((item) => item.id === id)?.label;
  for (const found of [
    label(COMPOSITIONS, composition),
    label(BACKDROPS, backdrop),
    label(SCENES, isRetro ? scene : null),
    label(RETRO_LAYOUTS, retroLayout),
    label(METAL_LAYOUTS, metalLayout),
    label(TYPO_LAYOUTS, typoLayout),
    label(FIGURES, figure),
    label(STREET_LAYOUTS, streetLayout),
    tone && `Frase: ${label(STREET_TONES, tone)?.toLowerCase()}`,
    label(PLACEMENTS, placement),
  ]) {
    if (found) understood.push(found);
  }

  if (style === "bootleg") {
    notes.push("As fotos deste estilo entram no próximo passo, no editor.");
  } else if (isTypo) {
    if (image) notes.push("Este estilo é só letra: o desenho ficou de fora.");
    if (typoLayout === "entry" && title && !phrase) {
      notes.push("Escreva o significado no passo Texto do editor.");
    }
  } else if (isRetro ? scene === null : isMetal ? !subject : isStreet ? !figure : !image) {
    const subject =
      /\b(?:(?:com|de)\s+(?:(?:um|uma|uns|umas)\s+)?|(?:um|uma)\s+)([a-z]{3,})/g;
    for (const [, word] of text.matchAll(subject)) {
      const known =
        NOT_A_SUBJECT.has(word) ||
        RETRO_WORDS.test(word) ||
        METAL_WORDS.test(word) ||
        STREET_WORDS.test(word) ||
        OVERSIZED.test(word) ||
        RAGLAN.test(word) ||
        [
          TONE_WORDS,
          colors.words,
          LAYOUT_WORDS,
          TREATMENTS,
          SCENE_WORDS,
          RETRO_LAYOUT_WORDS,
          METAL_LAYOUT_WORDS,
        ].some(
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
    scene,
    retroLayout,
    metalLayout,
    typoLayout,
    streetLayout,
    figure,
    tone,
    shirtColor,
    fit,
    subject,
    hasWings,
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
    retroPins: [
      ...(title ? (["text"] as const) : []),
      ...(color ? (["palette"] as const) : []),
      ...(scene ? (["scene"] as const) : []),
      ...(retroLayout ? (["layout"] as const) : []),
    ],
    metalPins: [
      ...(title ? (["text"] as const) : []),
      ...(color ? (["palette"] as const) : []),
      ...(subject ? (["subject"] as const) : []),
      ...(metalLayout ? (["layout"] as const) : []),
    ],
    typoPins: [
      ...(title ? (["text"] as const) : []),
      ...(color ? (["palette"] as const) : []),
      ...(typoLayout ? (["layout"] as const) : []),
    ],
    streetPins: [
      ...(title ? (["text"] as const) : []),
      ...(color ? (["palette"] as const) : []),
      ...(figure ? (["figure"] as const) : []),
      ...(streetLayout ? (["layout"] as const) : []),
    ],
    understood,
    notes,
  };
}
