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
import { TITLE_FONTS } from "../letters/titleFonts";
import { asSubject, type StyleModule } from "../styleModule";
import {
  find,
  labelOf,
  onlyAsked,
  type Vocabulary,
} from "../vocabulary";
import {
  fitLayoutToBand,
  getFittingFonts,
  getFittingMetalLayouts,
  getFittingPalettes,
  getMetalPalette,
  getMetalPhotoId,
  GIRLS,
  isFigure,
  LOGO_FILLS,
  METAL_LAYOUTS,
  METAL_PALETTES,
  METAL_PIN_KEYS,
  METAL_TEXT_LIMITS,
  METAL_TONES,
  pickMetalCopy,
  pickMetalDesign,
  SIGILS,
  SUBJECTS,
  type MetalDesign,
  type MetalLayout,
  type MetalTone,
  type SubjectId,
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
  ["logo", /\b(so o logo|so o nome|so letra|so escrito|logotipo)\b/],
  ["icon", /\bfigura grande\b/],
  ["altar", /\baltar\b/],
  ["ritual", /\b(ritual|pentagrama)\b/],
  ["frame", /\b(em arco|arco duplo|arqueado)\b/],
  ["moon", /\b(lua|eclipse)\b/],
  ["inked", /\b(titulo|nome|letreiro) colorido\b/],
  ["crown", /\b(titulo|nome|letreiro) em cima\b/],
  ["stain", /\b(manchas?|manchad[oa]s?|silhuetas?|respingos?)\b/],
];

const SUBJECT_WORDS: Vocabulary<SubjectId> = [
  ["redhead", /\bruivas?\b/],
  ["blonde", /\bloiras?\b/],
  ["brunette", /\bmorenas?\b/],
  ["board", /\b(ouija|tabua|tabuleiro|espiritas?|espiritos?|fantasmas?)\b/],
  ["youth", /\b(estatuas?|esculturas?|bustos?|marmore)\b/],
  ["skull", /\b(caveiras?|cranios?|esqueletos?)\b/],
  ["raven", /\bcorvos?\b/],
  ["gargoyle", /\b(gargulas?|demonios?|monstros?)\b/],
  ["bat", /\b(morcegos?|vampir[oa]s?)\b/],
  ["ankh", /\b(ankh|ansata|egito|egipci[oa]s?)\b/],
  ["cross", /\b(cruz(es)?|crucifixos?)\b/],
  ["rose", /\b(rosas|(uma|com) rosa|flor(es)?|floral)\b/],
  // Por ultimo: em "caveira com asas de anjo", manda a caveira.
  ["fallen", /\b(anj[oa]s?|arcanjos?|miguel|rafael|querubi(m|ns)|lucifer)\b/],
];

const ANY_GIRL = /\b(garotas?|mulher(es)?|anime|manga|bruxas?|e-?girls?)\b/;

const TONE_WORDS: Vocabulary<MetalTone> = [
  ["english", /\b(em |de )?ingles\b/],
  ["latin", /\b(em |de )?latim\b/],
  ["portuguese", /\b(em |de )?portugues\b/],
];

/** Composicoes que sairam do estilo, em artes salvas. */
const OLD_LAYOUTS: Partial<Record<string, MetalLayout>> = { chest: "icon" };

/** Desenhos que sairam do estilo, em artes salvas. */
const OLD_SUBJECTS: Partial<Record<string, SubjectId>> = {
  eye: "bat",
  flower: "rose",
  weeper: "fallen",
  scribe: "fallen",
  michael: "fallen",
  raphael: "fallen",
  chained: "fallen",
  mourner: "fallen",
};

export const metalStyle: StyleModule<MetalDesign> = {
  label: "Gótico",
  fullName: "Gótico",
  artPrefix: "Gótico",
  layouts: METAL_LAYOUTS,
  getLayout: (design) => design.layout,
  getSubject: ({ layout, subject }) =>
    layout === "logo"
      ? asSubject("Composição", METAL_LAYOUTS, layout)
      : asSubject("Figura", SUBJECTS, subject),
  palettes: METAL_PALETTES,
  pinKeys: METAL_PIN_KEYS,
  fields: {
    band: { label: "Letreiro", limit: METAL_TEXT_LIMITS.band, pinsText: true },
    verse: {
      label: "Frase",
      limit: METAL_TEXT_LIMITS.verse,
      isSentence: true,
      pinsText: true,
    },
  },

  pick: pickMetalDesign,
  defaults: { wear: 1, thorns: 2 },
  revive: (raw, base) => ({
    band: text(raw.band, base.band, METAL_TEXT_LIMITS.band),
    verse: text(raw.verse, base.verse, METAL_TEXT_LIMITS.verse),
    tone: oneOf(raw.tone, ids(METAL_TONES), base.tone),
    layout: oneOf(
      OLD_LAYOUTS[String(raw.layout)] ?? raw.layout,
      ids(METAL_LAYOUTS),
      base.layout,
    ),
    subject: oneOf(
      OLD_SUBJECTS[String(raw.subject)] ?? raw.subject,
      ids(SUBJECTS),
      base.subject,
    ),
    photoId: revivePhotoId(raw.photoId),
    sigil: oneOf(raw.sigil, ids(SIGILS), base.sigil),
    wings: typeof raw.wings === "boolean" ? raw.wings : base.wings,
    // Artes salvas antes de haver escolha usavam os espinhos.
    font: oneOf(raw.font, ids(TITLE_FONTS), "thorns"),
    fill: oneOf(raw.fill, ids(LOGO_FILLS), base.fill),
    palette: reviveColor(raw.palette, METAL_PALETTES, base.palette),
    thorns: Math.round(num(raw.thorns, 2, 1, 3)),
    wear: num(raw.wear, 1, 0, 3),
    pinned: revivePins(raw.pinned, METAL_PIN_KEYS),
    offsets: reviveOffsets(raw.offsets, METAL_LAYOUTS),
  }),

  withPhoto: ({ layout }, photoId) => (layout === "logo" ? null : { photoId }),
  titlePart: "band",
  getPhotoId: getMetalPhotoId,
  getTitle: ({ font }) => ({ font, theme: "gothic" }),
  render: (design, input) => renderMetal({ design, ...input }),
  getLogoInks: (design, fabric) => {
    const { bone, logo } = getMetalPalette(design.palette, fabric);
    return { text: bone, accent: logo };
  },

  prompt: {
    colors: COLOR_WORDS,
    words: [LAYOUT_WORDS, SUBJECT_WORDS, [["brunette", ANY_GIRL]], TONE_WORDS],
    titleField: "band",
    phraseField: "verse",
    shirts: [
      ["oversized", "black"],
      ["oversized", "white"],
      ["oversized", "washed"],
      ["regular", "black"],
      ["oversized", "wine"],
      ["regular", "washed"],
    ],
    read: (request, { title }) => {
      const layout = find(request, LAYOUT_WORDS);
      const named = find(request, SUBJECT_WORDS);
      // So "garota": fica sem alfinete, e as opcoes passeiam pelas tres.
      const isAnyGirl = named === null && ANY_GIRL.test(request);
      const subject = isAnyGirl ? GIRLS[0] : named;
      // Quem escreveu o texto nao precisa de sugestao.
      const tone = title ? null : find(request, TONE_WORDS);
      const hasWings = /\basas?\b/.test(request);
      return {
        choices: {
          ...onlyAsked({ layout, subject, tone }),
          ...(hasWings ? { wings: true } : {}),
        },
        pins: [...(named ? ["subject"] : []), ...(layout ? ["layout"] : [])],
        labels: [
          isAnyGirl ? "Garota" : labelOf(SUBJECTS, subject),
          hasWings && "Asas",
          labelOf(METAL_LAYOUTS, layout),
          tone && `Frase: ${labelOf(METAL_TONES, tone)?.toLowerCase()}`,
        ],
        isSubjectKnown: subject !== null,
      };
    },
    compose: (base, wish, { seed, turn, at, standOut }) => {
      const { title, phrase, color, choices, pins } = wish;
      const start = title
        ? pickMetalDesign(seed, {
            ...base,
            band: title,
            verse: phrase ?? "",
            pinned: ["text"],
          })
        : base;
      const isAnyGirl =
        choices.subject !== undefined && !pins.includes("subject");
      const subject = isAnyGirl
        ? // Anda um a mais por volta, para nao repetir a mesma letra e camiseta.
          GIRLS[(turn + Math.floor(turn / 3)) % GIRLS.length]
        : (choices.subject ?? start.subject);
      const written = {
        band: start.band,
        verse: start.verse,
        ...(title ? {} : pickMetalCopy(subject, choices.tone ?? start.tone, turn)),
      };
      const layouts = getFittingMetalLayouts(subject);
      const layout = choices.layout ?? fitLayoutToBand(at(layouts), written.band, subject);
      // Anda um a mais por volta: cada composicao passa por todas as letras e cores.
      const round = Math.floor(turn / layouts.length);
      const fonts = getFittingFonts(layout, subject);
      const font = fonts[(turn + round) % fonts.length];
      const palettes = standOut(getFittingPalettes(subject, layout));
      return {
        ...start,
        ...written,
        // O simbolo foi sorteado para outro desenho; atras da estatua ele some.
        ...(isFigure(subject) ? { sigil: "none" } : {}),
        font,
        palette: color ?? palettes[(turn + round) % palettes.length].id,
        ...choices,
        layout,
        subject,
        pinned: revivePins(
          isAnyGirl ? [...pins, "subject"] : pins,
          METAL_PIN_KEYS,
        ),
      };
    },
  },
};
