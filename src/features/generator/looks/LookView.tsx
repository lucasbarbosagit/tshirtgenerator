import { useCallback } from "react";
import { drawArtCanvas } from "../exporters";
import { ART_WIDTH } from "../renderArt";
import { showSide } from "../presets";
import { SHIRT_COLORS, SHIRT_FITS } from "../shirtColors";
import { type GeneratorState } from "../types";
import { labelOf } from "../vocabulary";
import { LOOK_HEIGHT, LOOK_WIDTH, getLook, type Look } from "./looks";
import { PhotoView } from "./PhotoView";
import { loadLook, renderLook, type Print } from "./renderLook";

// Na tela de referencia dos deslocamentos, a estampa padrao tem 289 px.
const DEFAULT_SCALE = 50;
const DEFAULT_PIXELS = 289;

async function getPrint(state: GeneratorState, look: Look): Promise<Print | null> {
  const design = showSide(state, look.side);
  if (design.kind === "none") return null;
  const width = design.scale / DEFAULT_SCALE;
  /** Uma unidade da arte, em larguras da estampa padrao. */
  const unit = width / ART_WIDTH;
  // No tamanho em que aparece na foto: reduzir depois criaria ondas na reticula.
  const { canvas, frame } = await drawArtCanvas(design, {
    transparent: true,
    width: Math.max(16, Math.round(width * look.print.width)),
  });
  return {
    image: canvas,
    x: design.posX / DEFAULT_PIXELS + (frame.x + frame.w / 2 - ART_WIDTH / 2) * unit,
    y: design.posY / DEFAULT_PIXELS + frame.y * unit,
    width: frame.w * unit,
  };
}

interface LookViewProps {
  state: GeneratorState;
  onMessage: (message: string) => void;
}

export function LookView({ state, onMessage }: LookViewProps) {
  const { look, isExact } = getLook(state);
  const shirt = `${labelOf(SHIRT_FITS, look.fit)} ${labelOf(SHIRT_COLORS, look.color)}`.toLowerCase();
  const draw = useCallback(async () => {
    const [photo, print] = await Promise.all([loadLook(look), getPrint(state, look)]);
    return renderLook(look, photo, print);
  }, [look, state]);
  return (
    <PhotoView
      width={LOOK_WIDTH}
      height={LOOK_HEIGHT}
      label={`Pessoa vestindo a camiseta ${shirt}`}
      fileName={`estampai-${String(state.seed).padStart(5, "0")}-${look.id}.jpg`}
      draw={draw}
      note={
        isExact
          ? undefined
          : `Ainda não há foto dessa camiseta. Mostrando na camiseta ${shirt}.`
      }
      onMessage={onMessage}
    />
  );
}
