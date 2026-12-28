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
import { type StyleModule } from "../styleModule";
import { find, labelOf, onlyAsked, type Vocabulary } from "../vocabulary";
import {
  EIGHTIES_FONTS,
  EIGHTIES_LAYOUTS,
  EIGHTIES_PALETTES,
  EIGHTIES_PIN_KEYS,
  EIGHTIES_TEXT_LIMITS,
  getEightiesPalette,
  getFittingEightiesFont,
  pickEightiesCopy,
  pickEightiesDesign,
  replaceBig,
  SKYLINES,
  type EightiesDesign,
  type EightiesLayout,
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
  ["triangle", /\b(triangulos?|praias?|tropical|surfe?|litoral)\b/],
  ["horizon", /\b(horizonte|grade|sol)\b/],
  ["collage", /\b(colagem|confetes?)\b/],
];

const SKYLINE_WORDS: Vocabulary<SkylineId> = [
  ["palms", /\b(palmeiras?|coqueiros?)\b/],
  ["city", /\b(cidades?|predios?|urban[oa]s?)\b/],
  ["mountains", /\b(montanhas?|serras?|picos?)\b/],
];

export const eightiesStyle: StyleModule<EightiesDesign> = {
  label: "Retrô",
  variant: "Anos 80",
  fullName: "Retrô anos 80",
  artPrefix: "Anos 80",
  layouts: EIGHTIES_LAYOUTS,
  getLayout: (design) => design.layout,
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
  getPhotoId: (design) => (design.layout === "horizon" ? design.photoId : null),
  render: renderEighties,
  getLogoInks: (design, fabric) => {
    const { hot, cool } = getEightiesPalette(design.palette);
    return { text: fabric === "light" ? "#17131f" : cool, accent: hot };
  },

  prompt: {
    colors: COLOR_WORDS,
    words: [LAYOUT_WORDS, SKYLINE_WORDS],
    titleField: "big",
    phraseField: "opener",
    read: (request) => {
      const skyline = find(request, SKYLINE_WORDS);
      const asked = find(request, LAYOUT_WORDS);
      // Quem citou um desenho quer ve-lo em todas as opcoes.
      const layout = skyline && asked !== "night" ? "horizon" : asked;
      return {
        choices: onlyAsked({ layout, skyline }),
        pins: [...(layout ? ["layout"] : []), ...(skyline ? ["skyline"] : [])],
        labels: [
          labelOf(SKYLINES, skyline),
          skyline ? null : labelOf(EIGHTIES_LAYOUTS, layout),
        ],
        isSubjectKnown: skyline !== null || layout === "night",
      };
    },
    compose: (base, wish, { seed, turn, at, standOut }) => {
      const { title, phrase, color, choices, pins } = wish;
      const layout = choices.layout ?? at(EIGHTIES_LAYOUTS).id;
      const texts = title
        ? { big: title, opener: phrase ?? "", link: "" }
        : pickEightiesCopy(turn, layout);
      return {
        ...pickEightiesDesign(seed, base),
        ...texts,
        layout,
        skyline:
          choices.skyline ??
          SKYLINES[Math.floor(turn / EIGHTIES_LAYOUTS.length) % SKYLINES.length]
            .id,
        font: getFittingEightiesFont(layout),
        palette: color ?? at(standOut(EIGHTIES_PALETTES)).id,
        pinned: revivePins(pins, EIGHTIES_PIN_KEYS),
      };
    },
  },
};
