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
import { IMAGE_IDS } from "../print/imagery";
import { TREATMENTS, type Treatment } from "../print/tone";
import { type StyleModule } from "../styleModule";
import {
  find,
  IMAGE_LABELS,
  labelOf,
  onlyAsked,
  type Vocabulary,
} from "../vocabulary";
import {
  BACKDROPS,
  COMPOSITIONS,
  DEFAULT_ICONS,
  DEFAULT_TEXTS,
  getCutPhoto,
  getPalette,
  needsCutout,
  PALETTES,
  isWeakPair,
  pickCopy,
  pickDesign,
  PIN_KEYS,
  SUBJECTS,
  TEXT_LIMITS,
  type BrutalDesign,
  type CompositionId,
} from "./design";
import { SCREENS } from "./computer";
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
      image: oneOf(raw.image, IMAGE_IDS, base.image),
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

  getPhotoId: (design) => design.photoId,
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
    words: [COMPOSITION_WORDS, TREATMENT_WORDS],
    titleField: "title",
    phraseField: "phrase",
    read: (request, { image }) => {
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
          image && IMAGE_LABELS[image],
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
        composition: at(COMPOSITIONS).id,
        palette: color ?? at(standOut(PALETTES)).id,
        ...choices,
        ...(choices.image ? { screen: "image" } : {}),
        pinned: revivePins(pins, PIN_KEYS),
      };
      if (design.photoId === null && isWeakPair(design.composition, design.image)) {
        if (choices.image && !choices.composition) design.composition = "poster";
        else if (!choices.image) design.image = "skull";
      }
      return title ? design : { ...design, ...pickCopy(design, seed) };
    },
  },
};
