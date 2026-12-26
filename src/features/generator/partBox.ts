import { type CSSProperties } from "react";
import { type ArtPart } from "./art";
import { ART_WIDTH } from "./renderArt";
import { type Offset, type PartEdit } from "./types";

/** Onde a peca aparece depois dos ajustes, em unidades da arte. */
export function getPartBox(part: ArtPart, edit: PartEdit) {
  const { scale = 1, rotate = 0 } = edit;
  return {
    cx: part.x + part.w / 2 + edit.x,
    cy: part.y + part.h / 2 + edit.y,
    w: part.w * scale,
    h: part.h * scale,
    rotate,
  };
}

/** Os limites da peca ja girada. */
export function getTurnedBox(part: ArtPart, edit: PartEdit) {
  const { cx, cy, w, h, rotate } = getPartBox(part, edit);
  const angle = (rotate * Math.PI) / 180;
  const cos = Math.abs(Math.cos(angle));
  const sin = Math.abs(Math.sin(angle));
  const halfW = (w * cos + h * sin) / 2;
  const halfH = (w * sin + h * cos) / 2;
  return {
    left: cx - halfW,
    right: cx + halfW,
    top: cy - halfH,
    bottom: cy + halfH,
  };
}

/**
 * O centro da peca nunca sai da arte: fora dela tudo e cortado, e a peca
 * sumiria sem deixar por onde puxar de volta.
 */
export function keepInside(
  part: ArtPart,
  { x, y }: Offset,
  artHeight: number,
): Offset {
  const cx = part.x + part.w / 2;
  const cy = part.y + part.h / 2;
  return {
    x: Math.max(-cx, Math.min(ART_WIDTH - cx, x)),
    y: Math.max(-cy, Math.min(artHeight - cy, y)),
  };
}

/** O mesmo lugar em porcentagem, para os controles sobre a estampa. */
export function getPartStyle(
  part: ArtPart,
  edit: PartEdit,
  artHeight: number,
): CSSProperties {
  const { cx, cy, w, h, rotate } = getPartBox(part, edit);
  const percent = (value: number, total: number) => `${(value / total) * 100}%`;
  return {
    left: percent(cx - w / 2, ART_WIDTH),
    top: percent(cy - h / 2, artHeight),
    width: percent(w, ART_WIDTH),
    height: percent(h, artHeight),
    transform: rotate ? `rotate(${rotate}deg)` : undefined,
  };
}
