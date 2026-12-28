import { type Rect } from "./tone";

// Figuras em arquivo, usadas pelo streetwear e pelo gotico.

/** Esculturas, gravuras e pinturas em dominio publico (creditos no README). */
export const FIGURE_FILES = {
  michael: "/figures/michael.webp",
  raphael: "/figures/raphael.webp",
  youth: "/figures/youth.webp",
  scribe: "/figures/angel-scribe.webp",
  weeper: "/figures/angel-weeper.webp",
  mourner: "/figures/angel-mourner.webp",
  hands: "/figures/hands.webp",
  moth: "/figures/moth.webp",
  peony: "/figures/peony.webp",
  roses: "/figures/roses.webp",
};
export type FigureFile = keyof typeof FIGURE_FILES;

/** Botao solto da mesma prancha, para passar por cima das letras. */
export const getFigureBud = (id: string) =>
  id === "roses" ? { href: "/figures/rose-bud.webp", ratio: 189 / 361 } : undefined;

/**
 * Partes da gravura que levam a cor da arte (auréola, espada), em uma mascara
 * do mesmo tamanho. Para somar uma gravura: os dois arquivos e uma linha em
 * FIGURES, FIGURE_FILES, ACCENTS e COPY.
 */
const ACCENTS: Partial<Record<string, string>> = {
  michael: "/figures/michael-accent.webp",
  raphael: "/figures/raphael-accent.webp",
};
export const getFigureAccent = (id: string) => ACCENTS[id];

/**
 * Arco desenhado junto com a gravura (scripts/cut-arch.py). So existe o que nao
 * fica atras dela, entao a posicao e em fracoes da figura.
 */
const ARCHES: Partial<
  Record<string, { lines: string; accent: string } & Rect>
> = {
  michael: {
    lines: "/figures/michael-arch.webp",
    accent: "/figures/michael-arch-accent.webp",
    x: 0.0849,
    y: -0.0485,
    w: 0.8324,
    h: 0.7593,
  },
  raphael: {
    lines: "/figures/raphael-arch.webp",
    accent: "/figures/raphael-arch-accent.webp",
    x: 0.1056,
    y: -0.0481,
    w: 0.8122,
    h: 0.8002,
  },
};
export const getFigureArch = (id: string) => ARCHES[id];

/** Pinta com uma cor o que a mascara do arquivo deixa passar. */
export function paintMask(id: string, href: string, { x, y, w, h }: Rect, color: string) {
  const box = `x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}"`;
  return `<mask id="${id}" maskUnits="userSpaceOnUse" ${box}><image href="${href}" ${box} preserveAspectRatio="none"/></mask><rect ${box} fill="${color}" mask="url(#${id})"/>`;
}
