import {
  ids,
  num,
  oneOf,
  reviveColor,
  reviveOffsets,
  revivePhotoId,
  revivePins,
  text,
} from "../revive";
import { asSubject, type StyleModule } from "../styleModule";
import { find, labelOf, onlyAsked, type Vocabulary } from "../vocabulary";
import {
  EIGHTIES_FONTS,
  EIGHTIES_LAYOUTS,
  EIGHTIES_PALETTES,
  EIGHTIES_PIN_KEYS,
  EIGHTIES_TEXT_LIMITS,
  EIGHTIES_TONES,
  findPlace,
  getEightiesPalette,
  getFittingEightiesFont,
  getFittingEightiesPalettes,
  getFittingSkyline,
  pickEightiesCopy,
  pickEightiesDesign,
  pickLayout,
  replaceBig,
  SKYLINES,
  type EightiesDesign,
  type EightiesLayout,
  type EightiesTone,
  type SkylineId,
} from "./design";
import { renderEighties } from "./renderEighties";

const COLOR_WORDS: Vocabulary = [
  ["slime", /\b(verdes?|limao)\b/],
  ["arcade", /\b(vermelh[oa]s?|laranjas?|amarel[oa]s?)\b/],
  ["laser", /\b(rox[oa]s?|violetas?|lilas|azul|azuis|ciano)\b/],
  ["tape", /\b(rosa|pink|colorid[oa]s?)\b/],
  ["beach", /\b(coral|turquesa|salmao)\b/],
];

// Composicoes que sairam: a arte salva abre na que ficou mais perto.
const OLD_LAYOUTS: Record<string, EightiesLayout> = {
  sign: "triangle",
  brush: "collage",
};

const LAYOUT_WORDS: Vocabulary<EightiesLayout> = [
  ["night", /\b(carros?|carrao|automove(l|is)|esportivos?|neon|noites?|noturn[oa]s?)\b/],
  ["triangle", /\b(triangulos?|praias?|tropical|surfe?|litoral|palmeiras?|coqueiros?)\b/],
];

const SKYLINE_WORDS: Vocabulary<SkylineId> = [
  ["palms", /\b(morros?)\b/],
  ["city", /\b(cidades?|predios?|urban[oa]s?)\b/],
  ["mountains", /\b(montanhas?|serras?|picos?)\b/],
];

const TONE_WORDS: Vocabulary<EightiesTone> = [
  ["english", /\b(ingles|gring[oa]s?|american[oa]s?|estados unidos|eua|usa|la fora)\b/],
  ["portuguese", /\b(portugues|brasil|brasileir[oa]s?|nacional)\b/],
];

/** Pedido do estilo de Anos 70, que esta em ajuste. */
const SEVENTIES = /\b(anos (60|70)|setentista|vintage)\b/;

export const eightiesStyle: StyleModule<EightiesDesign> = {
  label: "Anos 80",
  fullName: "Retrô anos 80",
  artPrefix: "Anos 80",
  layouts: EIGHTIES_LAYOUTS,
  getLayout: (design) => design.layout,
  getSubject: ({ layout }) => asSubject("Cena", EIGHTIES_LAYOUTS, layout),
  palettes: EIGHTIES_PALETTES,
  pinKeys: EIGHTIES_PIN_KEYS,
  fields: {
    big: {
      label: "Palavra grande",
      limit: EIGHTIES_TEXT_LIMITS.big,
      pinsText: true,
    },
    opener: {
      label: "Pincel",
      limit: EIGHTIES_TEXT_LIMITS.opener,
      pinsText: true,
    },
    link: {
      label: "Linha pequena",
      limit: EIGHTIES_TEXT_LIMITS.link,
      pinsText: true,
    },
  },
  write: (design, field, value) =>
    field === "big" ? replaceBig(design, value) : null,

  pick: pickEightiesDesign,
  defaults: { wear: 0 },
  revive: (raw, base) => ({
    opener: text(raw.opener, base.opener, EIGHTIES_TEXT_LIMITS.opener),
    link: text(raw.link, base.link, EIGHTIES_TEXT_LIMITS.link),
    big: text(raw.big, base.big, EIGHTIES_TEXT_LIMITS.big),
    tone: oneOf(raw.tone, ids(EIGHTIES_TONES), base.tone),
    layout: oneOf(
      OLD_LAYOUTS[String(raw.layout)] ?? raw.layout,
      ids(EIGHTIES_LAYOUTS),
      base.layout,
    ),
    skyline: oneOf(raw.skyline, ids(SKYLINES), base.skyline),
    photoId: revivePhotoId(raw.photoId),
    palette: reviveColor(raw.palette, EIGHTIES_PALETTES, base.palette),
    font: oneOf(raw.font, ids(EIGHTIES_FONTS), base.font),
    wear: num(raw.wear, 0, 0, 3),
    pinned: revivePins(raw.pinned, EIGHTIES_PIN_KEYS),
    offsets: reviveOffsets(raw.offsets, EIGHTIES_LAYOUTS),
  }),

  // So o Horizonte tem lugar para foto, no disco do sol.
  withPhoto: ({ layout }, photoId) => (layout === "horizon" ? { photoId } : null),
  titlePart: "big",
  getPhotoId: (design) => (design.layout === "horizon" ? design.photoId : null),
  render: renderEighties,
  getLogoInks: (design, fabric) => {
    const { hot, cool } = getEightiesPalette(design.palette);
    return { text: fabric === "light" ? "#17131f" : cool, accent: hot };
  },

  prompt: {
    colors: COLOR_WORDS,
    words: [LAYOUT_WORDS, SKYLINE_WORDS, TONE_WORDS],
    titleField: "big",
    phraseField: "opener",
    shirts: [
      ["regular", "black"],
      ["regular", "white"],
      ["regular", "navy"],
      ["oversized", "washed"],
    ],
    read: (request, { title }) => {
      const skyline = find(request, SKYLINE_WORDS);
      const asked = find(request, LAYOUT_WORDS);
      // Quem citou um desenho quer ve-lo em todas as opcoes.
      const layout = skyline ? "night" : asked;
      const place = title ? null : findPlace(request);
      const tone = title || place ? null : find(request, TONE_WORDS);
      return {
        choices: { ...onlyAsked({ layout, skyline, tone }), ...place },
        pins: [
          ...(layout ? ["layout"] : []),
          ...(skyline ? ["skyline"] : []),
          ...(place ? ["text"] : []),
          ...(tone ? ["tone"] : []),
        ],
        labels: [
          labelOf(SKYLINES, skyline),
          skyline ? null : labelOf(EIGHTIES_LAYOUTS, layout),
          place ? `“${place.big}”` : labelOf(EIGHTIES_TONES, tone),
        ],
        notes: SEVENTIES.test(request)
          ? ["O estilo Anos 70 está em ajuste. Por enquanto, estas são dos Anos 80."]
          : [],
        isSubjectKnown: skyline !== null || layout === "night",
      };
    },
    compose: (base, wish, { seed, turn, at, standOut }) => {
      const { title, phrase, color, choices, pins } = wish;
      const layout = choices.layout ?? pickLayout(turn);
      const tone = choices.tone ?? at(EIGHTIES_TONES).id;
      const texts = title
        ? { big: title, opener: phrase ?? "", link: "" }
        : // Cada lingua sai uma vez sim, outra nao: o passo anda na metade.
          pickEightiesCopy(
            choices.tone ? turn : Math.floor(turn / EIGHTIES_TONES.length),
            layout,
            tone,
          );
      const palettes = standOut(getFittingEightiesPalettes(layout));
      return {
        ...pickEightiesDesign(seed, base),
        ...texts,
        tone,
        skyline: getFittingSkyline(choices.big ?? texts.big),
        ...choices,
        layout,
        font: getFittingEightiesFont(layout),
        palette: 
          // Anda um a mais por volta, para o carro nao sair sempre da mesma cor.
          color ?? palettes[((turn % 3) + Math.floor(turn / 3)) % palettes.length].id,
        pinned: revivePins(pins, EIGHTIES_PIN_KEYS),
      };
    },
  },
};
