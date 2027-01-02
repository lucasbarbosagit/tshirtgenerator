import { inkForWhite } from "../customColor";
import {
  ids,
  isRecord,
  oneOf,
  reviveColor,
  reviveOffsets,
  revivePins,
  text,
} from "../revive";
import { asSubject, type StyleModule } from "../styleModule";
import { find, labelOf, onlyAsked, type Vocabulary } from "../vocabulary";
import {
  BACKDROPS,
  BOOT_PALETTES,
  BOOT_PIN_KEYS,
  BOOT_TEXT_LIMITS,
  FINISHES,
  getBootPalette,
  LAYOUTS,
  MAX_PHOTOS,
  NAME_FONTS,
  PHOTO_TONES,
  pickBootDesign,
  revivePhoto,
  SHAPES,
  TRIBUTE_FONTS,
  type Backdrop,
  type BootDesign,
} from "./design";
import { renderBootleg } from "./renderBootleg";

const COLOR_WORDS: Vocabulary = [
  ["gold", /\b(dourad[oa]s?|ouro|amarel[oa]s?)\b/],
  ["fire", /\b(vermelh[oa]s?|fogo|laranjas?)\b/],
  ["ice", /\b(azul|azuis|gelo|ciano)\b/],
  ["pink", /\b(rosa|pink)\b/],
  ["violet", /\b(rox[oa]s?|violetas?|lilas)\b/],
  ["chrome", /\b(prata|pratead[oa]s?|cromad[oa]s?|cromo|metalic[oa]s?|cinzas?|branc[oa]s?)\b/],
];

const BACKDROP_WORDS: Vocabulary<Backdrop> = [
  ["bolts", /\b(raios?|relampagos?)\b/],
  ["burst", /\b(explosao|sol|brilho)\b/],
  ["smoke", /\b(fumaca|nevoa)\b/],
  ["panel", /\b(painel|moldura)\b/],
];

export const bootlegStyle: StyleModule<BootDesign> = {
  label: "Bootleg",
  fullName: "Bootleg",
  artPrefix: "Bootleg",
  layouts: LAYOUTS,
  getLayout: (design) => design.layout,
  getSubject: ({ layout }) => asSubject("Composição", LAYOUTS, layout),
  palettes: BOOT_PALETTES,
  pinKeys: BOOT_PIN_KEYS,
  hasGlow: true,
  fields: {
    name: { label: "Nome", limit: BOOT_TEXT_LIMITS.name },
    tribute: {
      label: "Frase",
      limit: BOOT_TEXT_LIMITS.tribute,
      isSentence: true,
    },
    detail: { label: "Linha pequena", limit: BOOT_TEXT_LIMITS.detail },
  },

  pick: pickBootDesign,
  defaults: {},
  revive: (raw, base) => ({
    name: text(raw.name, base.name, BOOT_TEXT_LIMITS.name),
    tribute: text(raw.tribute, base.tribute, BOOT_TEXT_LIMITS.tribute),
    detail: text(raw.detail, base.detail, BOOT_TEXT_LIMITS.detail),
    photos: (Array.isArray(raw.photos) ? raw.photos : [])
      .filter(isRecord)
      .flatMap((photo) => revivePhoto(photo) ?? [])
      .slice(0, MAX_PHOTOS),
    layout: oneOf(raw.layout, ids(LAYOUTS), base.layout),
    shape: oneOf(raw.shape, ids(SHAPES), base.shape),
    font: oneOf(raw.font, ids(NAME_FONTS), base.font),
    finish: oneOf(raw.finish, ids(FINISHES), "chrome"),
    script: oneOf(raw.script, ids(TRIBUTE_FONTS), base.script),
    palette: reviveColor(raw.palette, BOOT_PALETTES, base.palette),
    backdrop: oneOf(raw.backdrop, ids(BACKDROPS), base.backdrop),
    tone: oneOf(raw.tone, ids(PHOTO_TONES), base.tone),
    sparkles: raw.sparkles !== false,
    pinned: revivePins(raw.pinned, BOOT_PIN_KEYS),
    offsets: reviveOffsets(raw.offsets, LAYOUTS),
  }),

  titlePart: "name",
  getPhotoId: () => null,
  getCutouts: (design) => design.photos,
  render: (design, { cutouts, ...input }) =>
    renderBootleg({ design, photos: cutouts, ...input }),
  getLogoInks: (design, fabric) => {
    const { script, glow } = getBootPalette(design.palette);
    return fabric === "light"
      ? { text: "#17171a", accent: inkForWhite(glow) }
      : { text: script, accent: glow };
  },

  prompt: {
    colors: COLOR_WORDS,
    words: [BACKDROP_WORDS],
    titleField: "name",
    phraseField: "tribute",
    shirts: [
      ["regular", "black"],
      ["oversized", "washed"],
      ["regular", "navy"],
    ],
    read: (request) => {
      const backdrop = find(request, BACKDROP_WORDS);
      const isMono = /\b(preto e branco|pb|p&b)\b/.test(request);
      return {
        choices: {
          ...onlyAsked({ backdrop }),
          ...(isMono ? { tone: "mono" as const } : {}),
        },
        pins: [...(backdrop ? ["backdrop"] : []), ...(isMono ? ["tone"] : [])],
        labels: [labelOf(BACKDROPS, backdrop)],
        notes: ["As fotos deste estilo entram no próximo passo, no editor."],
        isSubjectKnown: true,
      };
    },
    compose: (_base, wish, { seed, at }) => {
      const { title, phrase, color, choices, pins } = wish;
      return {
        ...pickBootDesign(seed),
        ...(title ? { name: title, tribute: phrase ?? "" } : {}),
        layout: at(LAYOUTS).id,
        shape: at(SHAPES).id,
        palette: color ?? at(BOOT_PALETTES).id,
        backdrop: at(BACKDROPS).id,
        ...choices,
        pinned: revivePins(pins, BOOT_PIN_KEYS),
      };
    },
  },
};
