import { type ShirtColorId, type ShirtFit } from "./shirtColors";
import {
  type GeneratorState,
  type Side,
  type SideDesign,
  type StyleId,
} from "./types";

/** Estilos com versao de tinta escura; os outros sumiriam no tecido branco. */
const LIGHT_READY: StyleId[] = ["brutal", "typo", "street"];

const worksOnWhite = (side: SideDesign) =>
  side.kind === "none" || LIGHT_READY.includes(side.style);

export const canUseWhite = (state: GeneratorState) =>
  worksOnWhite(state) && worksOnWhite(state.other);

/** Cor que a camiseta mostra: sem versao para o branco, volta para a preta. */
export function getShirtColor(state: GeneratorState): ShirtColorId {
  return state.shirtColor === "white" && !canUseWhite(state)
    ? "black"
    : state.shirtColor;
}

export const getFabric = (state: GeneratorState) =>
  getShirtColor(state) === "white" ? "light" : "dark";

interface Photo {
  /** Altura em que a estampa comeca, em % da foto. */
  top: number;
  /** Tamanho da estampa em relacao a camiseta normal. */
  size: number;
}

// Todas as fotos tem 956 x 1088, com o tronco na mesma largura.
const PHOTOS: Partial<Record<`${ShirtFit}-${ShirtColorId}-${Side}`, Photo>> = {
  "regular-black-front": { top: 13, size: 1 },
  "regular-black-back": { top: 12, size: 1 },
  "regular-white-front": { top: 16.5, size: 1 },
  "regular-white-back": { top: 12.5, size: 1 },
  "regular-washed-front": { top: 17, size: 1 },
  "regular-washed-back": { top: 14, size: 1 },
  "oversized-black-back": { top: 15, size: 0.95 },
  "oversized-white-back": { top: 15, size: 0.95 },
};

export interface Mockup extends Photo {
  src: string;
  blend: "screen" | "normal" | "multiply";
  /** false quando a cor so existe no 3D e a foto mostra a camiseta preta. */
  hasColor: boolean;
  hasFit: boolean;
}

/** Foto do lado em edicao, ou a mais proxima que existe. */
export function getMockup(state: GeneratorState): Mockup {
  const color = getShirtColor(state);
  const options: [ShirtFit, ShirtColorId][] = [
    [state.fit, color],
    ["regular", color],
    [state.fit, "black"],
    ["regular", "black"],
  ];
  for (const [fit, shown] of options) {
    const name = `${fit}-${shown}-${state.side}` as const;
    const photo = PHOTOS[name];
    if (!photo) continue;
    return {
      ...photo,
      src: `/shirts/${name}.webp`,
      // Na lavada a tinta cobre o tecido; nas outras ela pega luz e dobras.
      blend:
        shown === "white" ? "multiply" : shown === "washed" ? "normal" : "screen",
      hasColor: shown === color,
      hasFit: fit === state.fit,
    };
  }
  throw new Error("Foto da camiseta indisponivel");
}

/** Existe foto dessa cor? Sem ela, a camiseta abre no 3D. */
export const hasPhotoOf = (color: ShirtColorId) =>
  PHOTOS[`regular-${color}-front`] !== undefined;
