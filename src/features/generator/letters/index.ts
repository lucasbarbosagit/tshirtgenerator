import { NEON_FACES } from "./neonFaces";
import { OUTLINE_FONTS } from "./outlineFonts";
import { STREET_FACES } from "./streetFaces";
import { TYPO_FACES, type TypoFace } from "./textFaces";

/** Todas as letras que o gerador ja carrega, prontas para `setText`. */
export const LETTERS = {
  tall: STREET_FACES.tall,
  gothic: STREET_FACES.gothic,
  condensed: TYPO_FACES.condensed,
  grotesk: TYPO_FACES.grotesk,
  wide: TYPO_FACES.wide,
  serif: TYPO_FACES.serif,
  slab: { ...OUTLINE_FONTS.slab, pairs: {} },
  heavy: { ...OUTLINE_FONTS.heavy, pairs: {} },
  script: STREET_FACES.script,
  brush: { ...OUTLINE_FONTS.brush, pairs: {} },
  lobster: { ...OUTLINE_FONTS.lobster, pairs: {} },
  marker: NEON_FACES.marker,
  racing: NEON_FACES.racing,
  tubes: NEON_FACES.tubes,
} satisfies Record<string, TypoFace>;
export type LetterId = keyof typeof LETTERS;
