import { SHIRT_COLORS, type ShirtColorId, type Fabric, type ShirtFit } from "./shirtColors";
import {
  type GeneratorState,
  type Side,
} from "./types";

/** Cor do corpo; o da raglan e sempre branco. */
export const getShirtColor = (state: GeneratorState): ShirtColorId =>
  state.fit === "raglan" ? "white" : state.shirtColor;

export const getFabric = (state: GeneratorState): Fabric =>
  getShirtColor(state) === "white" ? "light" : "dark";

/** O quadro em que `top` e `size` valem. */
export const PHOTO = { width: 956, height: 1088 };

/** A camiseta aberta comeca mais acima, por causa do gancho do cabide. */
export const HUNG = { width: 956, height: 1190, y: -100 };

/** Canto e tamanho da dobrada, contados no mesmo quadro. */
export const FOLDED = { x: 148, y: 24, width: 660, height: 850 };

interface Photo {
  /** Altura em que a estampa comeca, em % da foto. */
  top: number;
  /** Tamanho da estampa em relacao a camiseta normal. */
  size: number;
}

// O tronco tem a mesma largura em todas as fotos.
const PHOTOS: Partial<Record<`${ShirtFit}-${ShirtColorId}-${Side}`, Photo>> = {
  "regular-black-front": { top: 13, size: 1 },
  "regular-black-back": { top: 12, size: 1 },
  "regular-washed-front": { top: 17, size: 1 },
  "regular-washed-back": { top: 14, size: 1 },
  "oversized-black-front": { top: 19, size: 0.95 },
  "oversized-black-back": { top: 15, size: 0.95 },
  "oversized-washed-front": { top: 19, size: 0.95 },
  "oversized-washed-back": { top: 15, size: 0.95 },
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
  /** Vestida por uma pessoa, para o mockup. */
  photo: string;
  /** Sem cabide, para editar. */
  flat: string;
  /** No cabide, sem fundo. */
  hung: string;
  /** Dobrada, sem fundo; a raglan nao tem. */
  folded: string | null;
  /** Como a tinta pega a luz da foto; no editor ela fica sem luz. */
  blend: "screen" | "normal" | "multiply";
  /** false quando falta a foto do modelo e aparece a camiseta normal. */
  hasFit: boolean;
}

/** Foto do lado em edicao; sem a do modelo, mostra a normal. */
export function getMockup(state: GeneratorState): Mockup {
  const color = getShirtColor(state);
  const wanted = state.fit;
  for (const fit of [wanted, "regular"] as const) {
    const name = `${fit}-${color}-${state.side}` as const;
    const photo = PHOTOS[name];
    if (!photo) continue;
    return {
      ...photo,
      photo: `/shirts/${name}.webp`,
      flat: `/shirts/flat/${name}.webp`,
      hung: `/shirts/hung/${name}.webp`,
      folded: fit === "raglan" ? null : `/shirts/folded/${name}.webp`,
      // Na preta e na branca a tinta pega luz e dobras. Nas outras ela cobre
      // o tecido, senao a cor da camiseta mancharia a da estampa.
      blend:
        color === "white" ? "multiply" : color === "black" ? "screen" : "normal",
      hasFit: fit === wanted,
    };
  }
  throw new Error("Foto da camiseta indisponivel");
}
