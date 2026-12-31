import { type Rect } from "./tone";

// Figuras em arquivo, usadas pelo streetwear e pelo gotico.

/** Esculturas, gravuras e pinturas em dominio publico (creditos no README). */
export const FIGURE_FILES = {
  // Arcanjos preparados por scripts/cut-angel.py.
  michael: "/figures/michael-free.webp",
  raphael: "/figures/raphael-free.webp",
  uriel: "/figures/uriel-free.webp",
  youth: "/figures/youth.webp",
  scribe: "/figures/angel-scribe.webp",
  mourner: "/figures/angel-mourner.webp",
  hands: "/figures/hands.webp",
  moth: "/figures/moth.webp",
  peony: "/figures/peony.webp",
  roses: "/figures/roses.webp",
};
export type FigureFile = keyof typeof FIGURE_FILES;

/**
 * Asas, aureola e fogo dos arcanjos, que levam a cor da arte, em uma mascara do
 * mesmo tamanho. Para somar um: os dois arquivos e uma linha em FIGURES,
 * FIGURE_FILES, ACCENTS e COPY.
 */
const ACCENTS: Partial<Record<string, string>> = {
  michael: "/figures/michael-free-accent.webp",
  raphael: "/figures/raphael-free-accent.webp",
  uriel: "/figures/uriel-free-accent.webp",
};
export const getFigureAccent = (id: string) => ACCENTS[id];

/** Pinta com uma cor o que a mascara do arquivo deixa passar. */
export function paintMask(id: string, href: string, { x, y, w, h }: Rect, color: string) {
  const box = `x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}"`;
  return `<mask id="${id}" maskUnits="userSpaceOnUse" ${box}><image href="${href}" ${box} preserveAspectRatio="none"/></mask><rect ${box} fill="${color}" mask="url(#${id})"/>`;
}
