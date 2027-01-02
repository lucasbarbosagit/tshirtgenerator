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
import { ICON_IDS } from "../print/icons";
import { TREATMENTS, type Treatment } from "../print/tone";
import { asSubject, type StyleModule } from "../styleModule";
import {
  find,
  labelOf,
  onlyAsked,
  type Vocabulary,
} from "../vocabulary";
import {
  BACKDROPS,
  COMPOSITION_ROTATION,
  COMPOSITIONS,
  DEFAULT_ICONS,
  DEFAULT_TEXTS,
  getCutPhoto,
  getPalette,
  hasFace,
  isWeakPair,
  needsCutout,
  PALETTES,
  pickCopy,
  pickDesign,
  pickNote,
  PIN_KEYS,
  SUBJECTS,
  TEXT_LIMITS,
  type BrutalDesign,
  type CompositionId,
} from "./design";
import { SCREENS } from "./computer";
import {
  BRUTAL_IMAGES,
  getImageFile,
  IMAGE_ROTATION,
  type BrutalImage,
} from "./images";
import { renderBrutal } from "./renderBrutal";
import { BRUTAL_FONTS } from "./type";

// Textos padrao de versoes anteriores, trocados pelos atuais ao carregar.
const OLD_NOTE =
  "Estrutura exposta. Sem acabamento, sem desculpa. O que sustenta também aparece.";
const OLD_LABELS = ["Atenção", "Mundo", "Adiante"];

const COLOR_WORDS: Vocabulary = [
  ["mono", /\b(preto e branco|pb|p&b|monocromatic[oa]|branc[oa]s?|osso|bege)\b/],
  ["laranja", /\blaranjas?\b/],
  ["acido", /\b(verdes?|limao|neon|amarel[oa]s?|acid[oa])\b/],
  ["vermelho", /\bvermelh[oa]s?\b/],
  ["violeta", /\b(rox[oa]s?|violetas?|lilas)\b/],
  ["ciano", /\b(azul|azuis|ciano|turquesa)\b/],
];

export const COMPOSITION_WORDS: Vocabulary<CompositionId> = [
  ["monolito", /\bmonolito\b/],
  ["poster", /\b(posters?|cartaz|cartazes|revista)\b/],
  ["grade", /\b(grade|mosaico|quadros?)\b/],
  ["tela", /\b(computador(es)?|pc|monitor(es)?|tela|internet)\b/],
  ["eco", /\b(eco|repetid[oa]s?|repetindo)\b/],
  ["torre", /\bvertical\b/],
  ["alerta", /\b(alertas?|avisos?|perigo)\b/],
];

export const TREATMENT_WORDS: Vocabulary<Treatment> = [
  ["dots", /\b(pontos|reticula|halftone)\b/],
  ["lines", /\b(linhas|listras)\b/],
  ["pixels", /\b(xerox|pixels?|pixelad[oa])\b/],
  ["none", /\bsem (efeito|reticula|filtro|pontos)\b/],
];

/** Figuras que outros estilos tambem tem: sozinhas nao escolhem este. */
const FIGURE_WORDS: Vocabulary<BrutalImage> = [
  ["goddess", /\b(deusas?|musas?)\b/],
  ["verus", /\b(estatuas?|esculturas?|bustos?|marmore|greg[oa]s?|roman[oa]s?|imperador(es)?)\b/],
  ["heart", /\b(coracao|coracoes)\b/],
  ["hands", /\b(maos?|oracao|orando|rezando|orar|rezar)\b/],
];

const TREATMENT_LABELS: Record<Treatment, string> = {
  dots: "Impressão em pontos",
  lines: "Impressão em linhas",
  pixels: "Impressão xerox",
  none: "Imagem sem efeito",
};

export const brutalStyle: StyleModule<BrutalDesign> = {
  label: "Neo-brutalism",
  fullName: "Neo-brutalism",
  artPrefix: "",
  layouts: COMPOSITIONS,
  getLayout: (design) => design.composition,
  getSubject: (design) =>
    hasFace(design)
      ? { name: "Figura", id: "computer", label: "Computador" }
      : asSubject("Figura", BRUTAL_IMAGES, design.image),
  palettes: PALETTES,
  pinKeys: PIN_KEYS,
  fields: {
    title: { label: "Título", limit: TEXT_LIMITS.title, pinsText: true },
    phrase: {
      label: "Frase",
      limit: TEXT_LIMITS.phrase,
      isSentence: true,
      pinsText: true,
    },
    note: { label: "Texto pequeno", limit: TEXT_LIMITS.note, rows: 3 },
    seal: { label: "Selo", limit: TEXT_LIMITS.seal },
    labels: { label: "Legendas", limit: TEXT_LIMITS.label },
    icons: { label: "Ícones", limit: 0, isIcon: true },
  },

  pick: pickDesign,
  defaults: { wear: 1, imageZoom: 1, imageX: 0, imageY: 0 },
  revive: (raw, base) => {
    const labels: unknown[] = Array.isArray(raw.labels) ? raw.labels : [];
    const icons: unknown[] = Array.isArray(raw.icons) ? raw.icons : [];
    return {
      title: text(raw.title, base.title, TEXT_LIMITS.title),
      phrase: text(raw.phrase, base.phrase, TEXT_LIMITS.phrase),
      note: text(
        raw.note === OLD_NOTE ? null : raw.note,
        base.note,
        TEXT_LIMITS.note,
      ),
      seal: text(raw.seal, base.seal, TEXT_LIMITS.seal),
      labels: DEFAULT_TEXTS.labels.map((label, i) =>
        text(
          labels[i] === OLD_LABELS[i] ? null : labels[i],
          label,
          TEXT_LIMITS.label,
        ),
      ),
      icons: DEFAULT_ICONS.map((icon, i) =>
        oneOf(icons[i], [...ICON_IDS, "none" as const], icon),
      ),
      composition: oneOf(raw.composition, ids(COMPOSITIONS), base.composition),
      image: oneOf(raw.image, ids(BRUTAL_IMAGES), base.image),
      // Arte salva antes das caras mostrava a imagem.
      screen: oneOf(raw.screen, ids(SCREENS), raw.image ? "image" : base.screen),
      photoId: revivePhotoId(raw.photoId),
      backdrop: oneOf(raw.backdrop, BACKDROPS, "auto"),
      photoEdit: revivePhotoId(raw.photoEdit),
      subject: oneOf(raw.subject, SUBJECTS, "auto"),
      imageZoom: num(raw.imageZoom, 1, 1, 4),
      imageX: num(raw.imageX, 0, -1, 1),
      imageY: num(raw.imageY, 0, -1, 1),
      treatment: oneOf(raw.treatment, TREATMENTS, base.treatment),
      palette: reviveColor(raw.palette, PALETTES, base.palette),
      font: oneOf(raw.font, BRUTAL_FONTS, base.font),
      wear: num(raw.wear, 1, 0, 3),
      pinned: revivePins(raw.pinned, PIN_KEYS),
      offsets: reviveOffsets(raw.offsets, COMPOSITIONS),
    };
  },

  withPhoto: (_design, photoId) => ({
    photoId,
    photoEdit: null,
    imageZoom: 1,
    imageX: 0,
    imageY: 0,
  }),
  titlePart: "title",
  getPhotoId: (design) =>
    design.photoId ?? (hasFace(design) ? null : getImageFile(design.image)),
  getCutouts: (design) => {
    const photo = needsCutout(design) ? getCutPhoto(design) : null;
    return photo && [photo];
  },
  render: (design, input) => renderBrutal({ design, ...input }),
  getLogoInks: (design, fabric) => {
    const { light, accent, dark } = getPalette(design.palette);
    if (fabric === "dark") return { text: light, accent };
    return { text: dark, accent: accent === light ? dark : accent };
  },

  prompt: {
    colors: COLOR_WORDS,
    words: [COMPOSITION_WORDS, TREATMENT_WORDS, FIGURE_WORDS],
    titleField: "title",
    phraseField: "phrase",
    shirts: [
      ["regular", "black"],
      ["regular", "white"],
      ["regular", "red"],
      ["oversized", "black"],
      ["regular", "navy"],
      ["oversized", "white"],
      ["regular", "forest"],
    ],
    read: (request, context) => {
      const image = context.image ?? find(request, FIGURE_WORDS);
      const composition = find(request, COMPOSITION_WORDS);
      const treatment = find(request, TREATMENT_WORDS);
      const wantsMissingColor =
        find(request, COLOR_WORDS) === null &&
        /\b(rosa|pink|dourad[oa]|marrom)\b/.test(request);
      return {
        choices: onlyAsked({ composition, treatment, image }),
        pins: [
          ...(composition ? ["composition"] : []),
          ...(image ? ["image"] : []),
          ...(treatment ? ["treatment"] : []),
        ],
        labels: [
          labelOf(BRUTAL_IMAGES, image),
          treatment && TREATMENT_LABELS[treatment],
          labelOf(COMPOSITIONS, composition),
        ],
        notes: wantsMissingColor
          ? ["Essa cor ainda não existe no neo-brutalism. Escolhi outras."]
          : [],
        isSubjectKnown: image !== null,
      };
    },
    compose: (base, wish, { seed, at, standOut }) => {
      const { title, phrase, color, choices, pins } = wish;
      const start = title
        ? pickDesign(seed, {
            ...base,
            title,
            phrase: phrase ?? "",
            pinned: ["text"],
          })
        : base;
      const design: BrutalDesign = {
        ...start,
        composition: at(COMPOSITION_ROTATION),
        image: at(IMAGE_ROTATION),
        palette: color ?? at(standOut(PALETTES)).id,
        ...choices,
        ...(choices.image ? { screen: "image" } : {}),
        pinned: revivePins(pins, PIN_KEYS),
      };
      if (design.photoId === null && isWeakPair(design.composition, design.image)) {
        if (choices.image && !choices.composition) design.composition = "eco";
        else if (!choices.image) design.image = "goddess";
      }
      // O texto pequeno fala da figura, mesmo com o titulo da pessoa.
      return title
        ? { ...design, note: pickNote(design, title) }
        : { ...design, ...pickCopy(design, seed) };
    },
  },
};
