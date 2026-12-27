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
import { getFontPool, TITLE_FONTS } from "../letters/titleFonts";
import { type StyleModule } from "../styleModule";
import {
  find,
  labelOf,
  onlyAsked,
  type Vocabulary,
} from "../vocabulary";
import {
  getFittingMetalLayouts,
  getMetalPalette,
  getMetalPhotoId,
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
  TOMB_ANGELS,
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
  ["chest", /\b(no peito|pequen[oa]s?|discret[oa]s?|minimalistas?)\b/],
  ["logo", /\b(so o logo|so o nome|so letra|so escrito|logotipo)\b/],
  ["icon", /\bfigura grande\b/],
  ["altar", /\baltar\b/],
  ["ritual", /\b(ritual|pentagrama)\b/],
];

const SUBJECT_WORDS: Vocabulary<SubjectId> = [
  ["raphael", /\b(sao |anjo |arcanjo )?rafael\b/],
  ["michael", /\b(arcanjos?|(sao |anjo )?miguel|gravuras?)\b/],
  ["scribe", /\banj[oa]s? (com|lendo|escrevendo|segurando)( [a-z]+)? livros?\b/],
  ["mourner", /\banj[oa]s? d[aoe] (tumulo|lapide|cemiterio)\b/],
  ["weeper", /\b(anj[oa]s? (chorando|triste|da morte|de luto)|azrael)\b/],
  ["youth", /\b(estatuas?|esculturas?|bustos?|marmore)\b/],
  ["skull", /\b(caveiras?|cranios?|esqueletos?)\b/],
  ["bat", /\b(morcegos?|vampir[oa]s?)\b/],
  ["ankh", /\b(ankh|ansata|egito|egipci[oa]s?)\b/],
  ["cross", /\b(cruz(es)?|crucifixos?)\b/],
  ["rose", /\b(rosas|(uma|com) rosa|flor(es)?|floral)\b/],
];

const ANY_ANGEL = /\b(anj[oa]s?|querubi(m|ns))\b/;

const TONE_WORDS: Vocabulary<MetalTone> = [
  ["english", /\b(em |de )?ingles\b/],
  ["latin", /\b(em |de )?latim\b/],
  ["portuguese", /\b(em |de )?portugues\b/],
];

/** Desenhos que sairam do estilo, em artes salvas. */
const OLD_SUBJECTS: Partial<Record<string, SubjectId>> = {
  eye: "bat",
  flower: "rose",
};

export const metalStyle: StyleModule<MetalDesign> = {
  label: "Gótico",
  fullName: "Gótico",
  artPrefix: "Gótico",
  layouts: METAL_LAYOUTS,
  getLayout: (design) => design.layout,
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
    layout: oneOf(raw.layout, ids(METAL_LAYOUTS), base.layout),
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

  getPhotoId: getMetalPhotoId,
  getTitle: ({ font }) => ({ font, theme: "gothic" }),
  render: (design, input) => renderMetal({ design, ...input }),
  getLogoInks: (design, fabric) => {
    const { bone, logo } = getMetalPalette(design.palette, fabric);
    return { text: bone, accent: logo };
  },

  prompt: {
    colors: COLOR_WORDS,
    words: [LAYOUT_WORDS, SUBJECT_WORDS, [["scribe", ANY_ANGEL]], TONE_WORDS],
    titleField: "band",
    phraseField: "verse",
    shirts: [
      ["oversized", "black"],
      ["regular", "black"],
      ["oversized", "washed"],
    ],
    read: (request, { title }) => {
      const layout = find(request, LAYOUT_WORDS);
      const named = find(request, SUBJECT_WORDS);
      // So "anjo": fica sem alfinete, e as opcoes passeiam pelas tres estatuas.
      const isAnyAngel = named === null && ANY_ANGEL.test(request);
      const subject = isAnyAngel ? TOMB_ANGELS[0] : named;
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
          isAnyAngel ? "Anjo" : labelOf(SUBJECTS, subject),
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
      const isAnyAngel =
        choices.subject !== undefined && !pins.includes("subject");
      const subject = isAnyAngel
        ? // Anda um a mais por volta, para nao repetir a mesma letra e camiseta.
          TOMB_ANGELS[(turn + Math.floor(turn / 3)) % TOMB_ANGELS.length]
        : (choices.subject ?? start.subject);
      const design: MetalDesign = {
        ...start,
        layout: at(getFittingMetalLayouts(subject)),
        // O simbolo foi sorteado para outro desenho; atras da estatua ele some.
        ...(isFigure(subject) ? { sigil: "none" } : {}),
        font: at(getFontPool("gothic")),
        palette: color ?? at(standOut(METAL_PALETTES)).id,
        ...choices,
        subject,
        pinned: revivePins(
          isAnyAngel ? [...pins, "subject"] : pins,
          METAL_PIN_KEYS,
        ),
      };
      return title
        ? design
        : { ...design, ...pickMetalCopy(design.subject, design.tone, turn) };
    },
  },
};
