import { useCallback } from "react";
import { getMockup, getShirtColor } from "../mockups";
import { SHIRT_COLORS, SHIRT_FITS } from "../shirtColors";
import { type GeneratorState } from "../types";
import { labelOf } from "../vocabulary";
import { drawShirt, getShirtFileName, HEIGHT, WIDTH } from "./drawShirt";
import { PhotoView } from "./PhotoView";

interface ShirtViewProps {
  state: GeneratorState;
  onMessage: (message: string) => void;
}

/** A camiseta de perto, no corpo, do modelo e da cor escolhidos. */
export function ShirtView({ state, onMessage }: ShirtViewProps) {
  const draw = useCallback(() => drawShirt(state), [state]);
  const color = getShirtColor(state);
  const side = state.side === "front" ? "frente" : "costas";
  const shirt = `${labelOf(SHIRT_FITS, state.fit)} ${labelOf(SHIRT_COLORS, color)}`.toLowerCase();
  return (
    <PhotoView
      width={WIDTH}
      height={HEIGHT}
      label={`Camiseta ${shirt} no corpo, ${side}`}
      fileName={getShirtFileName(state)}
      draw={draw}
      note={
        getMockup(state).hasFit
          ? undefined
          : "Ainda não há foto desse modelo. Mostrando a camiseta normal."
      }
      onMessage={onMessage}
    />
  );
}
