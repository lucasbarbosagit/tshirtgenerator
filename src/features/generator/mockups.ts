import { SHIRT_COLORS, type ShirtColorId, type Fabric, type ShirtFit } from "./shirtColors";
import { STYLES } from "./styles";
import {
  type GeneratorState,
  type Side,
  type SideDesign,
} from "./types";

/** Sem versao de tinta escura, o estilo sumiria no tecido branco. */
const worksOnWhite = (side: SideDesign) =>
  side.kind === "none" || STYLES[side.style].worksOnWhite;

export const canUseWhite = (state: GeneratorState) =>
  worksOnWhite(state) && worksOnWhite(state.other);

/** A raglan tem corpo branco: tambem pede a versao de tinta escura. */
export const getShirtFit = (state: GeneratorState): ShirtFit =>
  state.fit === "raglan" && !canUseWhite(state) ? "regular" : state.fit;

/** Cor do corpo: sem versao para o branco, volta para a preta. */
export function getShirtColor(state: GeneratorState): ShirtColorId {
  const color = state.fit === "raglan" ? "white" : state.shirtColor;
  return color === "white" && !canUseWhite(state) ? "black" : color;
}

export const getFabric = (state: GeneratorState): Fabric =>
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
  "regular-washed-front": { top: 17, size: 1 },
  "regular-washed-back": { top: 14, size: 1 },
  "oversized-black-front": { top: 19, size: 0.95 },
  "oversized-black-back": { top: 15, size: 0.95 },
  "raglan-white-front": { top: 16.5, size: 0.95 },
  "raglan-white-back": { top: 12.5, size: 0.95 },
};
// As coloridas foram tingidas a partir da branca: a estampa cai no mesmo lugar.
for (const { id } of SHIRT_COLORS) {
  if (id === "black" || id === "washed") continue;
  PHOTOS[`regular-${id}-front`] = { top: 16.5, size: 1 };
  PHOTOS[`regular-${id}-back`] = { top: 12.5, size: 1 };
  PHOTOS[`oversized-${id}-front`] = { top: 19, size: 0.95 };
  PHOTOS[`oversized-${id}-back`] = { top: 15, size: 0.95 };
}

export interface Mockup extends Photo {
  src: string;
  blend: "screen" | "normal" | "multiply";
  /** false quando falta a foto do modelo e aparece a camiseta normal. */
  hasFit: boolean;
}

/** Foto do lado em edicao; sem a do modelo, mostra a normal. */
export function getMockup(state: GeneratorState): Mockup {
  const color = getShirtColor(state);
  const wanted = getShirtFit(state);
  for (const fit of [wanted, "regular"] as const) {
    const name = `${fit}-${color}-${state.side}` as const;
    const photo = PHOTOS[name];
    if (!photo) continue;
    return {
      ...photo,
      src: `/shirts/${name}.webp`,
      // Na preta e na branca a tinta pega luz e dobras. Nas outras ela cobre
      // o tecido, senao a cor da camiseta mancharia a da estampa.
      blend:
        color === "white" ? "multiply" : color === "black" ? "screen" : "normal",
      hasFit: fit === wanted,
    };
  }
  throw new Error("Foto da camiseta indisponivel");
}
