import { SCRIPT_FONTS } from "../letters/outlineFonts";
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
  getRetroLayouts,
  getRetroPalette,
  pickRetroCopy,
  pickRetroDesign,
  RETRO_FONTS,
  RETRO_LAYOUTS,
  RETRO_PALETTES,
  RETRO_PIN_KEYS,
  RETRO_TEXT_LIMITS,
  SCENES,
  type RetroDesign,
  type RetroLayout,
  type SceneId,
} from "./design";
import { renderRetro } from "./renderRetro";

const COLOR_WORDS: Vocabulary = [
  ["sunset", /\b(laranjas?|vermelh[oa]s?|amarel[oa]s?|quentes?|terros[oa]s?)\b/],
  ["forest", /\b(verdes?|mata|musgo)\b/],
  ["night", /\b(rox[oa]s?|rosa|pink|neon|noite|lilas)\b/],
  ["ocean", /\b(azul|azuis|oceano)\b/],
  ["beach", /\b(turquesa|coral|ciano)\b/],
];

export const SCENE_WORDS: Vocabulary<SceneId> = [
  ["beetle", /\b(fusca|fusquinha|besouro)\b/],
  ["muscle", /\b(carros?|carrao|automove(l|is)|motor|v8|muscle)\b/],
  ["waves", /\b(mar|ondas?|surfe?|surfista|praias?)\b/],
  ["palms", /\b(palmeiras?|coqueiros?|ilhas?|tropical|havai)\b/],
  ["mountains", /\b(montanhas?|serras?|picos?|trilhas?)\b/],
  ["desert", /\b(desertos?|cactos?|cactus)\b/],
  ["road", /\b(estradas?|rotas?|viagem|viagens|rodovia|moto)\b/],
  ["forest", /\b(florestas?|matas?|pinheiros?|acampamento|camping|natureza)\b/],
];

// Composicoes que sairam: a arte salva abre na que ficou mais perto.
const OLD_LAYOUTS: Record<string, RetroLayout> = {
  badge: "sunset",
  stack: "rainbow",
};

const LAYOUT_WORDS: Vocabulary<RetroLayout> = [
  ["cruise", /\b(classic[oa]s?|vintage)\b/],
  ["burst", /\b(raios?|raiad[oa])\b/],
  ["drive", /\b(pista|corridas?|velocidade)\b/],
  ["rainbow", /\b(faixas?|listras?|arco[- ]iris)\b/],
  ["card", /\b(cartao|posters?|cartaz|postal)\b/],
];

export const retroStyle: StyleModule<RetroDesign> = {
  label: "Anos 70",
  fullName: "Retrô",
  artPrefix: "Retrô",
  layouts: RETRO_LAYOUTS,
  getLayout: (design) => design.layout,
  getSubject: ({ scene }) => asSubject("Cena", SCENES, scene),
  palettes: RETRO_PALETTES,
  pinKeys: RETRO_PIN_KEYS,
  fields: {
    headline: {
      label: "Título",
      limit: RETRO_TEXT_LIMITS.headline,
      pinsText: true,
    },
    tagline: {
      label: "Frase",
      limit: RETRO_TEXT_LIMITS.tagline,
      isSentence: true,
      pinsText: true,
    },
    footnote: {
      label: "Linha pequena",
      limit: RETRO_TEXT_LIMITS.footnote,
      pinsText: true,
    },
  },

  pick: pickRetroDesign,
  defaults: { wear: 1 },
  revive: (raw, base) => ({
    headline: text(raw.headline, base.headline, RETRO_TEXT_LIMITS.headline),
    tagline: text(raw.tagline, base.tagline, RETRO_TEXT_LIMITS.tagline),
    footnote: text(raw.footnote, base.footnote, RETRO_TEXT_LIMITS.footnote),
    layout: oneOf(
      OLD_LAYOUTS[String(raw.layout)] ?? raw.layout,
      ids(RETRO_LAYOUTS),
      base.layout,
    ),
    scene: oneOf(raw.scene, ids(SCENES), base.scene),
    photoId: revivePhotoId(raw.photoId),
    palette: reviveColor(raw.palette, RETRO_PALETTES, base.palette),
    font: oneOf(raw.font, ids(RETRO_FONTS), base.font),
    script: oneOf(raw.script, ids(SCRIPT_FONTS), base.script),
    wear: num(raw.wear, 1, 0, 3),
    pinned: revivePins(raw.pinned, RETRO_PIN_KEYS),
    offsets: reviveOffsets(raw.offsets, RETRO_LAYOUTS),
  }),

  withPhoto: (_design, photoId) => ({ photoId }),
  titlePart: "headline",
  getPhotoId: (design) => design.photoId,
  render: (design, input) => renderRetro({ design, ...input }),
  getLogoInks: (design, fabric) => {
    const { tones } = getRetroPalette(design.palette);
    return { text: tones[fabric === "light" ? 4 : 0], accent: tones[2] };
  },

  prompt: {
    colors: COLOR_WORDS,
    words: [SCENE_WORDS, LAYOUT_WORDS],
    titleField: "headline",
    phraseField: "tagline",
    read: (request) => {
      const scene = find(request, SCENE_WORDS);
      const layout = find(request, LAYOUT_WORDS);
      return {
        choices: onlyAsked({ scene, layout }),
        pins: [...(scene ? ["scene"] : []), ...(layout ? ["layout"] : [])],
        labels: [labelOf(SCENES, scene), labelOf(RETRO_LAYOUTS, layout)],
        isSubjectKnown: scene !== null,
      };
    },
    compose: (base, wish, { seed, at }) => {
      const { title, phrase, color, choices, pins } = wish;
      const start = title
        ? pickRetroDesign(seed, {
            ...base,
            headline: title,
            tagline: phrase ?? "",
            footnote: "",
            pinned: ["text"],
          })
        : base;
      const design: RetroDesign = {
        ...start,
        layout: at(getRetroLayouts(choices.scene ?? start.scene)),
        palette: color ?? at(RETRO_PALETTES).id,
        ...choices,
        pinned: revivePins(pins, RETRO_PIN_KEYS),
      };
      // Pediu uma composicao de carro sem dizer a cena: vai um carro.
      if (choices.layout && !choices.scene) {
        design.scene = pickRetroDesign(seed, design).scene;
      }
      return title
        ? design
        : { ...design, ...pickRetroCopy(design.scene, seed) };
    },
  },
};
