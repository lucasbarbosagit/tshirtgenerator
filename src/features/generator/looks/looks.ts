import { getFabric, getShirtColor } from "../mockups";
import { type ShirtColorId, type ShirtFit } from "../shirtColors";
import { type GeneratorState, type Side } from "../types";

/** Foto de alguem vestindo a camiseta lisa: o tecido e o da foto. */
export interface Look {
  id: string;
  side: Side;
  /** Camiseta que esta na foto. */
  fit: ShirtFit;
  color: ShirtColorId;
  /** Estampa no tamanho padrao, em pixels da foto. */
  print: {
    /** Meio da estampa e altura em que ela comeca. */
    x: number;
    top: number;
    width: number;
  };
  /** Quanto a luz do tecido pesa na tinta: malha escura exagera a diferenca. */
  relief: number;
}

export const LOOK_WIDTH = 1200;
export const LOOK_HEIGHT = 1600;

const PRINT: Record<Side, Look["print"]> = {
  front: { x: 622, top: 675, width: 450 },
  back: { x: 612, top: 565, width: 450 },
};

// Para somar uma camiseta: as duas fotos em `mockups`, com a mesma pose e o
// mesmo fundo, o nome em `scripts/cut-looks.py` e uma linha aqui.
export const LOOKS: Look[] = (["front", "back"] as const).flatMap((side) => {
  const look = (
    name: string,
    fit: ShirtFit,
    color: ShirtColorId,
    relief: number,
  ): Look => ({
    id: `city-${name}-${side}`,
    side,
    fit,
    color,
    print: PRINT[side],
    relief,
  });
  return [
    look("black", "regular", "black", 0.8),
    look("white", "regular", "white", 1.5),
    look("washed", "regular", "washed", 0.5),
    look("oversized-washed", "oversized", "washed", 0.5),
  ];
});

/** Foto da camiseta escolhida ou, se faltar, a mais parecida. */
export function getLook(state: GeneratorState): { look: Look; isExact: boolean } {
  const color = getShirtColor(state);
  const find = (fit: ShirtFit, wanted: ShirtColorId) =>
    LOOKS.find(
      (look) => look.side === state.side && look.fit === fit && look.color === wanted,
    );
  const exact = find(state.fit, color);
  const look =
    exact ??
    find("regular", color) ??
    // Do mesmo tipo de tecido, para a tinta da estampa continuar certa.
    find("regular", getFabric(state) === "light" ? "white" : "black") ??
    LOOKS[0];
  return { look, isExact: exact !== undefined };
}
