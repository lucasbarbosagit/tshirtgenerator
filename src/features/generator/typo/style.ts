import {
  ids,
  num,
  oneOf,
  reviveColor,
  reviveOffsets,
  revivePins,
  text,
} from "../revive";
import { asSubject, type StyleModule } from "../styleModule";
import { find, labelOf, onlyAsked, type Vocabulary } from "../vocabulary";
import {
  getFittingFonts,
  getFittingLayouts,
  getTypoInks,
  getTypoTheme,
  pickTypoCopy,
  pickTypoDesign,
  replaceWords,
  TYPO_FONTS,
  TYPO_LAYOUTS,
  TYPO_PALETTES,
  TYPO_PIN_KEYS,
  TYPO_TEXT_LIMITS,
  type TypoDesign,
  type TypoLayout,
} from "./design";
import { renderTypo } from "./renderTypo";

const COLOR_WORDS: Vocabulary = [
  ["red", /\bvermelh[oa]s?\b/],
  ["butter", /\b(amarel[oa]s?|dourad[oa]s?)\b/],
  ["blue", /\b(azul|azuis)\b/],
  ["orange", /\blaranjas?\b/],
  ["pink", /\b(rosa|pink)\b/],
  ["bone", /\b(branc[oa]s?|preto e branco|pb|osso|bege)\b/],
];

const LAYOUT_WORDS: Vocabulary<TypoLayout> = [
  ["entry", /\b(dicionario|verbete|significado|definicao)\b/],
  ["script", /\b(cursivas?|manuscrit[oa]s?)\b/],
  ["repeat", /\b(repetid[oa]s?|repetindo|repeticao|eco)\b/],
  ["sliced", /\b(cortad[oa]s?|fatiad[oa]s?)\b/],
  ["quiet", /\b(discret[oa]s?|minimalistas?|pequen[oa]s?|simples)\b/],
  ["giant", /\b(gigantes?|enormes?|grandes?)\b/],
  ["block", /\bblocos?\b/],
];

export const typoStyle: StyleModule<TypoDesign> = {
  label: "Só texto",
  fullName: "Só texto",
  artPrefix: "Só texto",
  layouts: TYPO_LAYOUTS,
  getLayout: (design) => design.layout,
  getSubject: ({ layout }) => asSubject("Composição", TYPO_LAYOUTS, layout),
  palettes: TYPO_PALETTES,
  pinKeys: TYPO_PIN_KEYS,
  fields: {
    words: {
      label: "Palavra ou frase",
      limit: TYPO_TEXT_LIMITS.words,
      isSentence: true,
      pinsText: true,
    },
    caption: {
      label: "Linha pequena",
      limit: TYPO_TEXT_LIMITS.caption,
      isSentence: true,
      pinsText: true,
    },
    grammar: {
      label: "Classe da palavra",
      limit: TYPO_TEXT_LIMITS.grammar,
      isSentence: true,
      pinsText: true,
    },
    definition: {
      label: "Significado",
      limit: TYPO_TEXT_LIMITS.definition,
      rows: 3,
      pinsText: true,
    },
  },
  write: (design, field, value) =>
    field === "words" ? replaceWords(design, value) : null,

  pick: pickTypoDesign,
  defaults: { wear: 0 },
  revive: (raw, base) => ({
    words: text(raw.words, base.words, TYPO_TEXT_LIMITS.words),
    caption: text(raw.caption, base.caption, TYPO_TEXT_LIMITS.caption),
    grammar: text(raw.grammar, base.grammar, TYPO_TEXT_LIMITS.grammar),
    definition: text(
      raw.definition,
      base.definition,
      TYPO_TEXT_LIMITS.definition,
    ),
    layout: oneOf(raw.layout, ids(TYPO_LAYOUTS), base.layout),
    font: oneOf(raw.font, ids(TYPO_FONTS), base.font),
    palette: reviveColor(raw.palette, TYPO_PALETTES, base.palette),
    wear: num(raw.wear, 0, 0, 3),
    pinned: revivePins(raw.pinned, TYPO_PIN_KEYS),
    offsets: reviveOffsets(raw.offsets, TYPO_LAYOUTS),
  }),

  titlePart: "words",
  getPhotoId: () => null,
  // O dicionario usa letra propria, seja qual for a escolhida.
  getTitle: ({ font, words, layout }) => ({
    font: layout === "entry" ? "grotesk" : font,
    theme: getTypoTheme(words),
  }),
  render: (design, input) => renderTypo({ design, ...input }),
  getLogoInks: (design, fabric) => {
    const { main, accent } = getTypoInks(design.palette, fabric);
    return { text: main, accent };
  },

  prompt: {
    colors: COLOR_WORDS,
    words: [LAYOUT_WORDS],
    titleField: "words",
    phraseField: "definition",
    shirts: [
      ["regular", "black"],
      ["regular", "white"],
      ["regular", "red"],
      ["oversized", "washed"],
      ["regular", "forest"],
      ["oversized", "white"],
      ["regular", "navy"],
      ["regular", "brown"],
    ],
    read: (request, { image, title, phrase }) => {
      const layout = find(request, LAYOUT_WORDS);
      return {
        choices: onlyAsked({ layout }),
        pins: layout ? ["layout"] : [],
        labels: [labelOf(TYPO_LAYOUTS, layout)],
        notes: [
          ...(image ? ["Este estilo é só letra: o desenho ficou de fora."] : []),
          ...(layout === "entry" && title && !phrase
            ? ["Escreva o significado no passo Texto do editor."]
            : []),
        ],
        isSubjectKnown: true,
      };
    },
    compose: (base, wish, { seed, turn, at, standOut }) => {
      const { title, phrase, color, choices, pins } = wish;
      const wantsEntry = choices.layout === "entry";
      const texts = title
        ? {
            words: title,
            caption: wantsEntry ? "" : (phrase ?? ""),
            grammar: "",
            definition: wantsEntry ? (phrase ?? "") : "",
          }
        : pickTypoCopy(turn, choices.layout);
      const layouts = getFittingLayouts(texts);
      const layout = choices.layout ?? at(layouts);
      // Na segunda volta das composicoes a letra tambem muda.
      const fonts = getFittingFonts(texts.words, layout);
      const lap = Math.floor(turn / (choices.layout ? 1 : layouts.length));
      return {
        ...pickTypoDesign(seed, base),
        ...texts,
        layout,
        font: fonts[lap % fonts.length],
        palette: color ?? at(standOut(TYPO_PALETTES)).id,
        pinned: revivePins(pins, TYPO_PIN_KEYS),
      };
    },
  },
};
