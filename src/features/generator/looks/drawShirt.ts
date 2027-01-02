import { downloadBlob, drawArtCanvas } from "../exporters";
import { getMockup, PHOTO } from "../mockups";
import { ART_WIDTH } from "../renderArt";
import { type GeneratorState } from "../types";

/** A foto sai no dobro do tamanho, para a arte ficar nitida. */
const DENSITY = 2;
export const WIDTH = PHOTO.width * DENSITY;
export const HEIGHT = PHOTO.height * DENSITY;

/** As medidas de `posX` e `posY` valem para a foto com este tamanho. */
const BASE = { width: 578, height: 657.8 };

/** A foto da camiseta no corpo, com a arte do lado em edicao. */
export async function drawShirt(state: GeneratorState) {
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

export function getShirtFileName(state: GeneratorState) {
  const seed = String(state.seed).padStart(5, "0");
  const side = state.side === "front" ? "frente" : "costas";
  return `estampai-${seed}-camiseta-${side}.jpg`;
}

export async function exportShirtPhoto(state: GeneratorState) {
  const canvas = await drawShirt(state);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) =>
        result ? resolve(result) : reject(new Error("Falha ao gerar a foto")),
      "image/jpeg",
      0.92,
    );
  });
  downloadBlob(blob, getShirtFileName(state));
}
