import { STYLES } from "../styles";
import { type GeneratorState, type StyleId } from "../types";

/** O titulo escrito na arte; null se o estilo nao tem um. */
export function readArtTitle(state: GeneratorState): string | null {
  const field = STYLES[state.style as StyleId].titlePart;
  if (!field) return null;
  const saved: unknown = Object.entries(state[state.style]).find(
    ([key]) => key === field,
  )?.[1];
  return typeof saved === "string" ? saved : null;
}
