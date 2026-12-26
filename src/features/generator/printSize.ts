import { type ArtPart, type GetEdit } from "./art";
import { getTurnedBox } from "./partBox";
import { ART_WIDTH, createGetEdit, type RenderedArt } from "./renderArt";
import { type GeneratorState, type PrintArea } from "./types";

/** Largura da foto da camiseta, em cm: escala de 50% da uma folha de 36 cm. */
export const STAGE_CM = 72;

/** Largura do arquivo inteiro, com as margens da arte. */
export const getSheetWidth = (scale: number) => (scale / 100) * STAGE_CM;

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** O retangulo que leva tinta, em unidades da arte; null sem nada visivel. */
export function getInkBox(
  parts: ArtPart[],
  getEdit: GetEdit,
  height: number,
): Box | null {
  const boxes = parts
    .filter((part) => !getEdit(part.id)?.isHidden)
    .map((part) => getTurnedBox(part, getEdit(part.id) ?? { x: 0, y: 0 }));
  // O que passa da arte e cortado no arquivo.
  const left = Math.max(0, Math.min(...boxes.map((box) => box.left)));
  const top = Math.max(0, Math.min(...boxes.map((box) => box.top)));
  const right = Math.min(ART_WIDTH, Math.max(...boxes.map((box) => box.right)));
  const bottom = Math.min(height, Math.max(...boxes.map((box) => box.bottom)));
  if (right <= left || bottom <= top) return null;
  return { x: left, y: top, w: right - left, h: bottom - top };
}

export interface PrintSize {
  box: Box;
  /** Em cm. */
  w: number;
  h: number;
  cmPerUnit: number;
}

export function getPrintSize(
  state: GeneratorState,
  { parts, height }: RenderedArt,
): PrintSize | null {
  const getEdit: GetEdit = state.kind === "art" ? createGetEdit(state) : () => undefined;
  const box = getInkBox(parts, getEdit, height);
  if (!box) return null;
  const cmPerUnit = getSheetWidth(state.scale) / ART_WIDTH;
  return { box, w: box.w * cmPerUnit, h: box.h * cmPerUnit, cmPerUnit };
}

/** Folga para o arredondamento dos numeros mostrados. */
const TOLERANCE = 0.1;

export const isTooBig = (size: PrintSize, area: PrintArea) =>
  size.w > area.w + TOLERANCE || size.h > area.h + TOLERANCE;

/** A maior escala que cabe na area, sem aumentar o que ja cabe. */
export function fitScale(scale: number, size: PrintSize, area: PrintArea) {
  if (!isTooBig(size, area)) return scale;
  const ratio = Math.min(area.w / size.w, area.h / size.h);
  return Math.max(5, Math.floor(scale * ratio * 10) / 10);
}

const cm = (value: number) => String(Number(value.toFixed(1))).replace(".", ",");
export const formatCm = ({ w, h }: { w: number; h: number }) =>
  `${cm(w)} × ${cm(h)} cm`;
export const formatWidth = (value: number) => `${cm(value)} cm`;
