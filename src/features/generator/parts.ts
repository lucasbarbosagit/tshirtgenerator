import { type LayoutType, type PartId } from "./types";

export interface LayoutPart {
  id: PartId;
  label: string;
  /** Area clicavel, em unidades do SVG (400 x 480). */
  x: number;
  y: number;
  w: number;
  h: number;
}

export const LAYOUT_PARTS: Record<LayoutType, LayoutPart[]> = {
  Griffith: [
    { id: "geometry", label: "Geometria", x: 116, y: 84, w: 258, h: 284 },
    { id: "brand", label: "Marca", x: 26, y: 84, w: 86, h: 284 },
    { id: "tech", label: "Texto técnico", x: 56, y: 26, w: 170, h: 54 },
  ],
  Bebop: [
    { id: "panels", label: "Painéis", x: 22, y: 110, w: 356, h: 310 },
    { id: "title", label: "Título", x: 18, y: 14, w: 270, h: 84 },
  ],
  Diagrama: [
    { id: "title", label: "Título", x: 16, y: 8, w: 368, h: 34 },
    { id: "bar", label: "Barra de status", x: 16, y: 44, w: 368, h: 26 },
    { id: "geometry", label: "Geometria", x: 90, y: 84, w: 220, h: 224 },
    { id: "footer", label: "Rodapé técnico", x: 16, y: 324, w: 368, h: 92 },
  ],
  Drake: [
    { id: "title", label: "Título", x: 15, y: 4, w: 370, h: 56 },
    { id: "formula", label: "Fórmula", x: 15, y: 62, w: 370, h: 22 },
    { id: "infobox", label: "Info box", x: 15, y: 87, w: 370, h: 76 },
    { id: "scene", label: "Cosmos", x: 15, y: 166, w: 370, h: 208 },
    { id: "labels", label: "Labels", x: 15, y: 377, w: 370, h: 30 },
  ],
};
