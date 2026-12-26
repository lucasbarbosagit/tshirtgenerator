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
import {
  find,
  IMAGE_LABELS,
  labelOf,
  onlyAsked,
  type Vocabulary,
} from "../vocabulary";
import {
  getMetalPalette,
  LOGO_FILLS,
  METAL_LAYOUTS,
  METAL_PALETTES,
  METAL_PIN_KEYS,
  METAL_TEXT_LIMITS,
  pickMetalCopy,
  pickMetalDesign,
  SIGILS,
  SUBJECTS,
  type MetalDesign,
  type MetalLayout,
} from "./design";
import { renderMetal } from "./renderMetal";

const COLOR_WORDS: Vocabulary = [
  ["blood", /\b(vermelh[oa]s?|sangue)\b/],
  ["bone", /\b(branc[oa]s?|osso|preto e branco|pb)\b/],
  ["steel", /\b(cinzas?|prata|aco)\b/],
  ["poison", /\b(verdes?|acid[oa]|neon)\b/],
  ["plague", /\b(rox[oa]s?|violetas?)\b/],
];

const LAYOUT_WORDS: Vocabulary<MetalLayout> = [
  ["tour", /\b(turne|datas|shows?|tour)\b/],
  ["logo", /\b(so o logo|so o nome|so letra|so escrito|logotipo)\b/],
  ["altar", /\baltar\b/],
  ["ritual", /\b(ritual|pentagrama)\b/],
];

export const metalStyle: StyleModule<MetalDesign> = {
  label: "Gótico",
  fullName: "Gótico",
  artPrefix: "Gótico",
  layouts: METAL_LAYOUTS,
  getLayout: (design) => design.layout,
  palettes: METAL_PALETTES,
  pinKeys: METAL_PIN_KEYS,
  worksOnWhite: false,
  fields: {
    band: { label: "Letreiro", limit: METAL_TEXT_LIMITS.band, pinsText: true },
    verse: {
      label: "Frase",
      limit: METAL_TEXT_LIMITS.verse,
      isSentence: true,
      pinsText: true,
    },
    dates: {
      label: "Datas, uma por linha",
      limit: METAL_TEXT_LIMITS.dates,
      rows: 7,
    },
  },

  pick: pickMetalDesign,
  defaults: { wear: 1, thorns: 2 },
  revive: (raw, base) => ({
    band: text(raw.band, base.band, METAL_TEXT_LIMITS.band),
    verse: text(raw.verse, base.verse, METAL_TEXT_LIMITS.verse),
    dates: text(raw.dates, base.dates, METAL_TEXT_LIMITS.dates),
    layout: oneOf(raw.layout, ids(METAL_LAYOUTS), base.layout),
    subject: oneOf(raw.subject, ids(SUBJECTS), base.subject),
    photoId: revivePhotoId(raw.photoId),
    sigil: oneOf(raw.sigil, ids(SIGILS), base.sigil),
    wings: typeof raw.wings === "boolean" ? raw.wings : base.wings,
    fill: oneOf(raw.fill, ids(LOGO_FILLS), base.fill),
    palette: reviveColor(raw.palette, METAL_PALETTES, base.palette),
    thorns: Math.round(num(raw.thorns, 2, 1, 3)),
    wear: num(raw.wear, 1, 0, 3),
    pinned: revivePins(raw.pinned, METAL_PIN_KEYS),
    offsets: reviveOffsets(raw.offsets, METAL_LAYOUTS),
  }),

  getPhotoId: (design) => design.photoId,
  render: (design, input) => renderMetal({ design, ...input }),
  getLogoInks: (design) => {
    const { bone, logo } = getMetalPalette(design.palette);
    return { text: bone, accent: logo };
  },

  prompt: {
    colors: COLOR_WORDS,
    words: [LAYOUT_WORDS],
    titleField: "band",
    phraseField: "verse",
    read: (request, { image }) => {
      const layout = find(request, LAYOUT_WORDS);
      const subject =
        image === "skull" || image === "eye" || image === "flower"
          ? image
          : null;
      const hasWings = /\basas?\b/.test(request);
      return {
        choices: {
          ...onlyAsked({ layout, subject }),
          ...(hasWings ? { wings: true } : {}),
        },
        pins: [...(subject ? ["subject"] : []), ...(layout ? ["layout"] : [])],
        labels: [
          subject && IMAGE_LABELS[subject],
          hasWings && "Asas",
          labelOf(METAL_LAYOUTS, layout),
        ],
        isSubjectKnown: subject !== null,
      };
    },
    compose: (base, wish, { seed, at, standOut }) => {
      const { title, phrase, color, choices, pins } = wish;
      const start = title
        ? pickMetalDesign(seed, {
            ...base,
            band: title,
            verse: phrase ?? "",
            pinned: ["text"],
          })
        : base;
      const design: MetalDesign = {
        ...start,
        layout: at(METAL_LAYOUTS).id,
        palette: color ?? at(standOut(METAL_PALETTES)).id,
        ...choices,
        pinned: revivePins(pins, METAL_PIN_KEYS),
      };
      return title
        ? design
        : { ...design, ...pickMetalCopy(design.subject, seed) };
    },
  },
};
