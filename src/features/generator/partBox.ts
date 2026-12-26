import { type CSSProperties } from "react";
import { type ArtPart } from "./art";
import { ART_WIDTH } from "./renderArt";
import { type PartEdit } from "./types";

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
