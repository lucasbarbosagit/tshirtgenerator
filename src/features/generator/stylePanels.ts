import {
  BlankModels,
  BlankWhole,
  BlankWords,
} from "./blank/BlankPanel";
import {
  BootlegModels,
  BootlegPart,
  BootlegPhotos,
  BootlegWhole,
  BootlegWords,
} from "./bootleg/BootlegPanel";
import {
  BrutalFigures,
  BrutalModels,
  BrutalPart,
  BrutalWhole,
  BrutalWords,
} from "./brutal/BrutalPanel";
import {
  EightiesFigures,
  EightiesModels,
  EightiesPart,
  EightiesWhole,
  EightiesWords,
} from "./eighties/EightiesPanel";
import {
  GlitchFigures,
  GlitchModels,
  GlitchPart,
  GlitchWhole,
  GlitchWords,
} from "./glitch/GlitchPanel";
import {
  MetalFigures,
  MetalModels,
  MetalPart,
  MetalWhole,
  MetalWords,
} from "./metal/MetalPanel";
import {
  RetroFigures,
  RetroModels,
  RetroPart,
  RetroWhole,
  RetroWords,
} from "./retro/RetroPanel";
import {
  StreetFigures,
  StreetModels,
  StreetPart,
  StreetWhole,
  StreetWords,
} from "./street/StreetPanel";
import { type StylePanel } from "./stylePanel";
import { type StyleId } from "./types";
import { TypoModels, TypoPart, TypoWhole, TypoWords } from "./typo/TypoPanel";

export const STYLE_PANELS: Record<StyleId, StylePanel> = {
  brutal: {
    Models: BrutalModels,
    Words: BrutalWords,
    Figures: BrutalFigures,
    Whole: BrutalWhole,
    Part: BrutalPart,
    figureParts: /^(image|detail|computer)$/,
  },
  street: {
    Models: StreetModels,
    Words: StreetWords,
    Figures: StreetFigures,
    Whole: StreetWhole,
    Part: StreetPart,
    figureParts: /^figure$/,
  },
  typo: { Models: TypoModels, Words: TypoWords, Whole: TypoWhole, Part: TypoPart },
  metal: {
    Models: MetalModels,
    Words: MetalWords,
    Figures: MetalFigures,
    Whole: MetalWhole,
    Part: MetalPart,
    figureParts: /^(subject|sigil|wings)$/,
  },
  glitch: {
    Models: GlitchModels,
    Words: GlitchWords,
    Figures: GlitchFigures,
    Whole: GlitchWhole,
    Part: GlitchPart,
    figureParts: /^subject$/,
  },
  retro: {
    Models: RetroModels,
    Words: RetroWords,
    Figures: RetroFigures,
    Whole: RetroWhole,
    Part: RetroPart,
    figureParts: /^scene$/,
  },
  eighties: {
    Models: EightiesModels,
    Words: EightiesWords,
    Figures: EightiesFigures,
    Whole: EightiesWhole,
    Part: EightiesPart,
    figureParts: /^(skyline|sun)$/,
  },
  bootleg: {
    Models: BootlegModels,
    Words: BootlegWords,
    Photos: BootlegPhotos,
    Whole: BootlegWhole,
    Part: BootlegPart,
    figureParts: /^photo-/,
  },
  blank: { Models: BlankModels, Words: BlankWords, Whole: BlankWhole },
};
