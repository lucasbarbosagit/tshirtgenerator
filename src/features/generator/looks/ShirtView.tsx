import { useCallback } from "react";
import { drawArtCanvas } from "../exporters";
import { getMockup, getShirtColor, PHOTO } from "../mockups";
import { ART_WIDTH } from "../renderArt";
import { SHIRT_COLORS, SHIRT_FITS } from "../shirtColors";
import { type GeneratorState } from "../types";
import { labelOf } from "../vocabulary";
import { PhotoView } from "./PhotoView";

/** A foto sai no dobro do tamanho, para a arte ficar nitida. */
const DENSITY = 2;
const WIDTH = PHOTO.width * DENSITY;
const HEIGHT = PHOTO.height * DENSITY;

/** As medidas de `posX` e `posY` valem para a foto com este tamanho. */
const BASE = { width: 578, height: 657.8 };

async function drawShirt(state: GeneratorState) {
  const mockup = getMockup(state);
  const photo = new Image();
  photo.src = mockup.photo;
  await photo.decode();
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D indisponivel");
  context.drawImage(photo, 0, 0, WIDTH, HEIGHT);
  if (state.kind === "none") return canvas;

  const sheet = ((state.scale * mockup.size) / 100) * WIDTH;
  const unit = sheet / ART_WIDTH;
  const { canvas: art, frame } = await drawArtCanvas(state, {
    transparent: true,
    width: Math.max(16, Math.round(sheet)),
  });
  context.globalCompositeOperation =
    mockup.blend === "normal" ? "source-over" : mockup.blend;
  context.drawImage(
    art,
    (0.5 + state.posX / BASE.width) * WIDTH - sheet / 2 + frame.x * unit,
    (mockup.top / 100 + state.posY / BASE.height) * HEIGHT + frame.y * unit,
    frame.w * unit,
    frame.h * unit,
  );
  return canvas;
}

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
  const seed = String(state.seed).padStart(5, "0");
  return (
    <PhotoView
      width={WIDTH}
      height={HEIGHT}
      label={`Camiseta ${shirt} no corpo, ${side}`}
      fileName={`estampai-${seed}-camiseta-${side}.jpg`}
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
