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
import { TREATMENTS } from "../print/tone";
import { asSubject, type StyleModule } from "../styleModule";
import { find, labelOf, onlyAsked, type Vocabulary } from "../vocabulary";
import {
  countFigureTurns,
  FIGURE_ROTATION,
  FIGURES,
  getFigureSource,
  getFittingPalettes,
  getFittingStreetLayouts,
  getStreetPalette,
  getStreetTheme,
  hasFigure,
  getStreetHook,
  pickStreetCopy,
  pickStreetDesign,
  replaceHook,
  STREET_LAYOUTS,
  STREET_PALETTES,
  STREET_PIN_KEYS,
  STREET_SCRIPTS,
  STREET_TEXT_LIMITS,
  STREET_TONES,
  type FigureId,
  type StreetDesign,
  type StreetLayout,
  type StreetTone,
} from "./design";
import { renderStreet } from "./renderStreet";

const COLOR_WORDS: Vocabulary = [
  ["red", /\bvermelh[oa]s?\b/],
  ["gold", /\b(dourad[oa]s?|ouro|amarel[oa]s?)\b/],
  ["blue", /\b(azul|azuis)\b/],
  ["green", /\bverdes?\b/],
  ["pink", /\b(rosa|pink)\b/],
  ["mono", /\b(preto e branco|pb|p&b|uma cor|monocromatic[oa])\b/],
];

export const FIGURE_WORDS: Vocabulary<FigureId> = [
  ["scribe", /\banj[oa]s? (com|lendo|escrevendo|segurando)( [a-z]+)? livros?\b/],
  ["uriel", /\b(sao |anjo |arcanjo )?uriel\b/],
  ["raphael", /\b(sao |anjo |arcanjo )?rafael\b/],
  ["michael", /\b(arcanjos?|(sao |anjo )?miguel|anj[oa]s?|querubi(m|ns))\b/],
  ["hands", /\b(maos?|oracao|orando|rezando|orar|rezar)\b/],
  ["moth", /\b(mariposas?|borboletas?|insetos?)\b/],
  ["roses", /\b(rosas|roseiras?|(uma|com|de) rosa|rosas? colorid[oa]s?)\b/],
  ["peony", /\b(peonias?|flor(es)?|floral|florid[oa]s?)\b/],
  ["youth", /\b(estatuas?|esculturas?|bustos?|marmore|greg[oa]s?|roman[oa]s?)\b/],
  ["skull", /\b(caveiras?|cranios?|esqueletos?)\b/],
  ["eye", /\b(olhos?|olhar)\b/],
  ["flower", /\bdalias?\b/],
];

const LAYOUT_WORDS: Vocabulary<StreetLayout> = [
  ["nape", /\b(nuca|discret[oa]s?|pequen[oa]s?|minimalistas?)\b/],
  ["emblem", /\b(emblemas?|brasao|brasoes|moldura|vitral|catedral|selo|circulo|redond[oa])\b/],
  ["halo", /\b(aureolas?|halos?)\b/],
  ["echo", /\b(eco|repetid[oa]s?|repetindo)\b/],
  ["portal", /\b(portal|portico|ferradura)\b/],
  ["split", /\b(dividid[oa]|em cima e embaixo)\b/],
  ["sides", /\b(laterais|lateral|(na |em )?vertical|em pe)\b/],
  ["arch", /\b(arco|arquead[oa]|curv[oa]d?[oa]?)\b/],
  ["stack", /\b((so|somente|apenas) (o |um )?(texto|letras?|frases?|titulo))\b/],
];

export const TONE_WORDS: Vocabulary<StreetTone> = [
  ["faith", /\b(fe|gospel|crista|cristao|evangelic[oa]s?|religios[oa]s?|biblic[oa]s?|biblia|versiculos?|salmos?)\b/],
  ["english", /\b(em ingles|ingles|english)\b/],
  ["humor", /\b(engracad[oa]s?|humor|zoeira|divertid[oa]s?)\b/],
  ["serious", /\b(seri[oa]s?|latim)\b/],
];

export const streetStyle: StyleModule<StreetDesign> = {
  label: "Gravura",
  fullName: "Gravura",
  artPrefix: "Gravura",
  layouts: STREET_LAYOUTS,
  getLayout: (design) => design.layout,
  getSubject: ({ layout, figure }) =>
    hasFigure(layout)
      ? asSubject("Figura", FIGURES, figure)
      : asSubject("Composição", STREET_LAYOUTS, layout),
  palettes: STREET_PALETTES,
  pinKeys: STREET_PIN_KEYS,
  fields: {
    hook: {
      label: "Título",
      limit: STREET_TEXT_LIMITS.hook,
      isSentence: true,
      pinsText: true,
    },
    cursive: {
      label: "Letra cursiva",
      limit: STREET_TEXT_LIMITS.cursive,
      isSentence: true,
      pinsText: true,
    },
    passage: {
      label: "Texto pequeno",
      limit: STREET_TEXT_LIMITS.passage,
      rows: 3,
      pinsText: true,
    },
  },
  write: (design, field, value) =>
    field === "hook" ? replaceHook(design, value) : null,

  pick: pickStreetDesign,
  defaults: { wear: 0 },
  revive: (raw, base) => ({
    hook: text(raw.hook, base.hook, STREET_TEXT_LIMITS.hook),
    cursive: text(raw.cursive, base.cursive, STREET_TEXT_LIMITS.cursive),
    passage: text(raw.passage, base.passage, STREET_TEXT_LIMITS.passage),
    layout: oneOf(raw.layout, ids(STREET_LAYOUTS), base.layout),
    figure: oneOf(raw.figure, ids(FIGURES), base.figure),
    photoId: revivePhotoId(raw.photoId),
    treatment: oneOf(raw.treatment, TREATMENTS, "dots"),
    tone: oneOf(raw.tone, ids(STREET_TONES), base.tone),
    font: oneOf(raw.font, ids(TITLE_FONTS), base.font),
    script: oneOf(raw.script, ids(STREET_SCRIPTS), base.script),
    palette: reviveColor(raw.palette, STREET_PALETTES, base.palette),
    wear: num(raw.wear, 0, 0, 3),
    pinned: revivePins(raw.pinned, STREET_PIN_KEYS),
    offsets: reviveOffsets(raw.offsets, STREET_LAYOUTS),
  }),

  withPhoto: ({ layout }, photoId) => (hasFigure(layout) ? { photoId } : null),
  titlePart: "hook",
  getPhotoId: ({ photoId, figure, layout }) => {
    if (!hasFigure(layout)) return null;
    if (photoId) return photoId;
    const source = getFigureSource(figure);
    return "file" in source ? source.file : null;
  },
  getTitle: (design) => ({ font: design.font, theme: getStreetTheme(design) }),
  render: (design, input) => renderStreet({ design, ...input }),
  getLogoInks: (design, fabric) => {
    const { main, accent } = getStreetPalette(design.palette)[fabric];
    return { text: main, accent };
  },

  prompt: {
    colors: COLOR_WORDS,
    words: [TONE_WORDS],
    titleField: "hook",
    phraseField: "cursive",
    placement: "back",
    shirts: [
      ["oversized", "black"],
      ["oversized", "white"],
      ["oversized", "forest"],
      ["regular", "washed"],
      ["oversized", "wine"],
      ["regular", "white"],
      ["oversized", "brown"],
    ],
    read: (request, { title }) => {
      const figure = find(request, FIGURE_WORDS);
      const layout = find(request, LAYOUT_WORDS);
      const tone = title ? null : find(request, TONE_WORDS);
      return {
        choices: onlyAsked({ figure, layout, tone }),
        pins: [...(figure ? ["figure"] : []), ...(layout ? ["layout"] : [])],
        labels: [
          labelOf(FIGURES, figure),
          labelOf(STREET_LAYOUTS, layout),
          tone && `Frase: ${labelOf(STREET_TONES, tone)?.toLowerCase()}`,
        ],
        isSubjectKnown: figure !== null,
      };
    },
    compose: (base, wish, { seed, turn, at, standOut }) => {
      const { title, phrase, color, choices, pins } = wish;
      const figure = choices.figure ?? at(FIGURE_ROTATION);
      const tone = choices.tone ?? "serious";
      const turns = choices.figure
        ? { phrase: turn, layout: turn }
        : countFigureTurns(figure, tone, turn);
      const texts = title
        ? { hook: title, cursive: phrase ?? "", passage: "" }
        : null;
      const hook = title ?? getStreetHook(figure, tone, turns.phrase);
      const suited = getFittingPalettes(figure);
      const fitting = getFittingStreetLayouts(hook, figure);
      // Quem citou uma figura quer ve-la em todas as opcoes.
      const layouts = choices.figure ? fitting.filter(hasFigure) : fitting;
      const layout = choices.layout ?? layouts[turns.layout % layouts.length];
      // Anda um a mais por volta, para a figura passar por todas as cores (13 nao
      // divide por 2, 3, 4 nem 6; rever se o rodizio mudar de tamanho).
      const step = turn + Math.floor(turn / FIGURE_ROTATION.length);
      const fonts = getFontPool(getStreetTheme({ layout, figure, tone, photoId: null }));
      const palettes = standOut(STREET_PALETTES.filter(({ id }) => suited.includes(id)));
      return {
        ...pickStreetDesign(seed, base),
        ...(texts ?? pickStreetCopy({ layout, figure, tone }, turns.phrase)),
        tone,
        figure,
        layout,
        font: fonts[step % fonts.length],
        palette: color ?? palettes[step % palettes.length].id,
        pinned: revivePins(pins, STREET_PIN_KEYS),
      };
    },
  },
};
