import { OUTLINE_FONTS } from "./bootleg/outlineFonts";
import { STREET_FACES } from "./street/faces";
import { TYPO_FACES, type TypoFace } from "./typo/faces";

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
} satisfies Record<string, TypoFace>;
export type LetterId = keyof typeof LETTERS;
