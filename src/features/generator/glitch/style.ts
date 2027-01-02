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
import { find, labelOf, onlyAsked, type Vocabulary } from "../vocabulary";
import {
  fitFont,
  fitLayoutToTitle,
  pickPair,
  getFittingLayouts,
  getGlitchPalette,
  GLITCH_GIRLS,
  GLITCH_LAYOUTS,
  GLITCH_PALETTES,
  GLITCH_PIN_KEYS,
  GLITCH_SUBJECTS,
  GLITCH_TEXT_LIMITS,
  GLITCH_TONES,
  pickGlitchCopy,
  pickGlitchDesign,
  type GlitchDesign,
  type GlitchLayout,
  type GlitchSubject,
  type GlitchTone,
} from "./design";
import { renderGlitch } from "./renderGlitch";

const COLOR_WORDS: Vocabulary = [
  ["signal", /\b(cian[oa]|azul claro|rosa|pink|magenta)\b/],
  ["alert", /\b(vermelh[oa]s?|sangue)\b/],
  ["acid", /\b(verdes?|acid[oa])\b/],
  ["warning", /\b(amarel[oa]s?|laranjas?)\b/],
  ["violet", /\b(rox[oa]s?|violetas?|lilas|azul|azuis)\b/],
  ["gray", /\b(cinzas?|preto e branco|pb|monocromatic[oa])\b/],
];

const LAYOUT_WORDS: Vocabulary<GlitchLayout> = [
  ["poster", /\b(poster|cartaz|moldura|na vertical|estouro)\b/],
  ["behind", /\b(titulo|nome|letra) (atras|no fundo)\b/],
  ["seals", /\b(selos?|codigo de barras|adesivos?)\b/],
  ["face", /\b(rosto|figura) grande\b/],
];

const SUBJECT_WORDS: Vocabulary<GlitchSubject> = [
  ["redhead", /\bruivas?\b/],
  ["blonde", /\bloiras?\b/],
  ["brunette", /\bmorenas?\b/],
  ["skull", /\b(caveiras?|cranios?|esqueletos?)\b/],
  ["heart", /\b(corac(ao|oes)|cardiac[oa])\b/],
  ["sport", /\b(carros?|carrao|automove(l|is)|esportivos?)\b/],
  ["hands", /\b(maos?|rezando|oracao)\b/],
  ["goddess", /\b(deusas?|grega|venus)\b/],
  ["verus", /\b(estatuas?|esculturas?|bustos?|marmore|imperador|roman[oa]|rostos?)\b/],
];
const ANY_GIRL = /\b(garotas?|mulher(es)?|anime|manga|e-?girls?)\b/;

const TONE_WORDS: Vocabulary<GlitchTone> = [
  ["english", /\b(em |de )?ingles\b/],
  ["portuguese", /\b(em |de )?portugues\b/],
];

export const glitchStyle: StyleModule<GlitchDesign> = {
  label: "Glitch",
  fullName: "Glitch",
  artPrefix: "Glitch",
  layouts: GLITCH_LAYOUTS,
  getLayout: (design) => design.layout,
  getSubject: ({ subject }) => asSubject("Figura", GLITCH_SUBJECTS, subject),
  palettes: GLITCH_PALETTES,
  pinKeys: GLITCH_PIN_KEYS,
  fields: {
    title: { label: "Título", limit: GLITCH_TEXT_LIMITS.title, pinsText: true },
    verse: {
      label: "Frase",
      limit: GLITCH_TEXT_LIMITS.verse,
      isSentence: true,
      pinsText: true,
    },
  },
  // As sombras da figura sao meio-tons.
  hasGlow: true,

  pick: pickGlitchDesign,
  defaults: { wear: 0, force: 2 },
  revive: (raw, base) => ({
    title: text(raw.title, base.title, GLITCH_TEXT_LIMITS.title),
    verse: text(raw.verse, base.verse, GLITCH_TEXT_LIMITS.verse),
    tone: oneOf(raw.tone, ids(GLITCH_TONES), base.tone),
    layout: oneOf(raw.layout, ids(GLITCH_LAYOUTS), base.layout),
    subject: oneOf(raw.subject, ids(GLITCH_SUBJECTS), base.subject),
    photoId: revivePhotoId(raw.photoId),
    font: oneOf(raw.font, ids(TITLE_FONTS), base.font),
    palette: reviveColor(raw.palette, GLITCH_PALETTES, base.palette),
    force: Math.round(num(raw.force, 2, 1, 3)),
    wear: num(raw.wear, 0, 0, 3),
    pinned: revivePins(raw.pinned, GLITCH_PIN_KEYS),
    offsets: reviveOffsets(raw.offsets, GLITCH_LAYOUTS),
  }),

  withPhoto: (_design, photoId) => ({ photoId }),
  titlePart: "title",
  getPhotoId: ({ photoId }) => photoId,
  getTitle: ({ font }) => ({ font, theme: "glitch" }),
  render: (design, input) => renderGlitch({ design, ...input }),
  getLogoInks: (design, fabric) => {
    const { bone, accent } = getGlitchPalette(design.palette, fabric);
    return { text: bone, accent };
  },

  prompt: {
    colors: COLOR_WORDS,
    words: [LAYOUT_WORDS, SUBJECT_WORDS, [["brunette", ANY_GIRL]], TONE_WORDS],
    titleField: "title",
    phraseField: "verse",
    shirts: [
      ["oversized", "black"],
      ["oversized", "white"],
      ["oversized", "washed"],
      ["regular", "black"],
      ["regular", "white"],
      ["regular", "washed"],
    ],
    read: (request, { title }) => {
      const layout = find(request, LAYOUT_WORDS);
      const named = find(request, SUBJECT_WORDS);
      // So "garota": fica sem alfinete, e as opcoes passeiam pelas tres.
      const isAnyGirl = named === null && ANY_GIRL.test(request);
      const subject = isAnyGirl ? GLITCH_GIRLS[0] : named;
      const tone = title ? null : find(request, TONE_WORDS);
      return {
        choices: onlyAsked({ layout, subject, tone }),
        pins: [...(named ? ["subject"] : []), ...(layout ? ["layout"] : [])],
        labels: [
          isAnyGirl ? "Garota" : labelOf(GLITCH_SUBJECTS, subject),
          labelOf(GLITCH_LAYOUTS, layout),
          tone && `Frase: ${labelOf(GLITCH_TONES, tone)?.toLowerCase()}`,
        ],
        isSubjectKnown: subject !== null,
      };
    },
    compose: (base, wish, { seed, turn, at, standOut }) => {
      const { title, phrase, color, choices, pins } = wish;
      const start = title
        ? pickGlitchDesign(seed, { ...base, title, verse: phrase ?? "", pinned: ["text"] })
        : base;
      const isAnyGirl = choices.subject !== undefined && !pins.includes("subject");
      const pair = pickPair(turn);
      const subject = isAnyGirl
        ? GLITCH_GIRLS[(turn + Math.floor(turn / 3)) % GLITCH_GIRLS.length]
        : (choices.subject ?? pair.subject);
      const wanted =
        choices.layout ?? (choices.subject ? at(getFittingLayouts(subject)) : pair.layout);
      const written = title
        ? { title: start.title, verse: start.verse }
        : pickGlitchCopy(subject, choices.tone ?? start.tone, turn, wanted);
      const layout = choices.layout ?? fitLayoutToTitle(wanted, written.title);
      return {
        ...start,
        palette: color ?? at(standOut(GLITCH_PALETTES)).id,
        ...choices,
        ...written,
        subject,
        layout,
        font: fitFont(layout, start.font),
        pinned: revivePins(isAnyGirl ? [...pins, "subject"] : pins, GLITCH_PIN_KEYS),
      };
    },
  },
};
