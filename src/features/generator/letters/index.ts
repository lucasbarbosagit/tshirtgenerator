import { GLITCH_FACES } from "./glitchFaces";
import { NEON_FACES } from "./neonFaces";
import { OUTLINE_FONTS } from "./outlineFonts";
import { STREET_FACES } from "./streetFaces";
import { TYPO_FACES, type TypoFace } from "./textFaces";

/** Todas as letras que o gerador ja carrega, prontas para `setText`. */
export const LETTERS = {
  tall: STREET_FACES.tall,
  gothic: STREET_FACES.gothic,
  pirate: { ...OUTLINE_FONTS.gothic, pairs: {} },
  germania: STREET_FACES.germania,
  engraved: STREET_FACES.engraved,
  condensed: TYPO_FACES.condensed,
  grotesk: TYPO_FACES.grotesk,
  wide: TYPO_FACES.wide,
  serif: TYPO_FACES.serif,
  impact: { ...OUTLINE_FONTS.impact, pairs: {} },
  slab: { ...OUTLINE_FONTS.slab, pairs: {} },
  heavy: { ...OUTLINE_FONTS.heavy, pairs: {} },
  script: STREET_FACES.script,
  brush: { ...OUTLINE_FONTS.brush, pairs: {} },
  lobster: { ...OUTLINE_FONTS.lobster, pairs: {} },
  groovy: { ...OUTLINE_FONTS.groovy, pairs: {} },
  disco: { ...OUTLINE_FONTS.disco, pairs: {} },
  block: GLITCH_FACES.block,
  tech: GLITCH_FACES.tech,
  pixel: GLITCH_FACES.pixel,
  marker: NEON_FACES.marker,
  racing: NEON_FACES.racing,
  tubes: NEON_FACES.tubes,
  college: { ...OUTLINE_FONTS.college, pairs: {} },
  roman: { ...OUTLINE_FONTS.roman, pairs: {} },
} satisfies Record<string, TypoFace>;
export type LetterId = keyof typeof LETTERS;
export const LETTER_IDS = Object.keys(LETTERS) as LetterId[];

/** Algumas letras so tem maiusculas. */
export const fitCase = (text: string, id: LetterId) =>
  "a" in LETTERS[id].glyphs ? text : text.toUpperCase();
