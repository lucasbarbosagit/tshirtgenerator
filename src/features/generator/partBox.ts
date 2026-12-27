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

export interface Edges {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/**
 * Ate onde uma peca pode ir, em unidades da arte. A folha comum tem 400 x 480;
 * esta folga chega perto da gola e das laterais da camiseta.
 */
export const ART_LIMIT: Edges = { left: -20, right: 420, top: -45, bottom: 495 };

/** Os limites da peca ja girada. */
export function getTurnedBox(part: ArtPart, edit: PartEdit): Edges {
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

export const joinEdges = (boxes: Edges[]): Edges => ({
  left: Math.min(...boxes.map((box) => box.left)),
  right: Math.max(...boxes.map((box) => box.right)),
  top: Math.min(...boxes.map((box) => box.top)),
  bottom: Math.max(...boxes.map((box) => box.bottom)),
});

/** Quanto da para andar sem passar do limite, onde a peca seria cortada. */
export function limitShift(box: Edges, x: number, y: number) {
  const limit = (value: number, toStart: number, toEnd: number) =>
    // Peca maior que o limite: anda ate encostar a outra borda.
    Math.max(
      Math.min(toStart, toEnd, 0),
      Math.min(Math.max(toStart, toEnd, 0), value),
    );
  return {
    x: limit(x, ART_LIMIT.left - box.left, ART_LIMIT.right - box.right),
    y: limit(y, ART_LIMIT.top - box.top, ART_LIMIT.bottom - box.bottom),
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
