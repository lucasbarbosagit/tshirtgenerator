import { listColors, type ArtPart, type Box } from "../art";
import { getContrast } from "../customColor";
import { AUTO_INK } from "../layers/inks";
import { type Fabric } from "../shirtColors";

/** Lugar do titulo e ate onde o letreiro pode crescer sem cobrir nada. */
export interface TitleSlot extends Box {
  top: number;
  bottom: number;
  /** Tecido que o titulo tem por baixo: o papel de um poster troca a tinta. */
  fabric: Fabric;
}

const SHEET = { top: 8, bottom: 472 };
/** Altura em que um letreiro de varias linhas ainda se le. */
const READABLE_HEIGHT = 110;
const MIN_HEIGHT = 50;

const pickBox = ({ x, y, w, h }: Box): Box => ({ x, y, w, h });

/** Um titulo que sumiria na camiseta esta sobre uma peca da cor oposta. */
function getGround(title: ArtPart, fabric: Fabric): Fabric {
  const opposite = fabric === "dark" ? "light" : "dark";
  const colors = listColors(title.markup);
  // A tinta do outro tecido tem a cor deste.
  const shirt = AUTO_INK[opposite];
  return colors.length > 0 && colors.every((ink) => getContrast(ink, shirt) < 2)
    ? opposite
    : fabric;
}

/** O vizinho esta atras do titulo inteiro, como um fundo ou uma foto grande. */
const isBehind = (part: ArtPart, title: ArtPart) =>
  part.isBackdrop ||
  Math.min(part.y + part.h, title.y + title.h) - Math.max(part.y, title.y) >
    title.h / 2;

/** Figura ou frase que passa na frente, pelo meio do titulo. */
const crosses = (part: ArtPart, title: ArtPart) =>
  !part.isBackdrop &&
  part.w > title.w / 3 &&
  Math.abs(part.y + part.h / 2 - (title.y + title.h / 2)) < title.h / 4;

export function getTitleSlot(
  title: ArtPart,
  parts: ArtPart[],
  fabric: Fabric,
): TitleSlot {
  const middle = title.y + title.h / 2;
  let top = Math.min(title.y, SHEET.top);
  let bottom = Math.max(title.y + title.h, SHEET.bottom);
  for (const part of parts) {
    if (part === title || isBehind(part, title)) continue;
    if (part.y + part.h / 2 < middle) {
      top = Math.max(top, Math.min(title.y, part.y + part.h));
    } else {
      bottom = Math.min(bottom, Math.max(title.y + title.h, part.y));
    }
  }
  const slot = { ...pickBox(title), top, bottom, fabric: getGround(title, fabric) };
  const front = parts
    .slice(parts.indexOf(title) + 1)
    .find((part) => crosses(part, title));
  // So o titulo do estilo foi feito para abrir ali; o letreiro sobe.
  if (!front || front.y - top < MIN_HEIGHT) return slot;
  const h = Math.min(Math.max(title.h, READABLE_HEIGHT), front.y - top);
  return { ...slot, h, y: front.y - h, bottom: front.y };
}

/** Tamanho e canto do letreiro no lugar do titulo. */
export function fitInSlot(slot: TitleSlot, w: number, h: number) {
  // Titulo em pe, na lateral da arte: o letreiro tambem fica de pe.
  if (slot.h > slot.w * 1.8) {
    const scale = Math.min(slot.w / h, slot.h / w);
    return {
      scale,
      isUpright: true,
      x: slot.x + (slot.w - h * scale) / 2,
      y: slot.y + (slot.h - w * scale) / 2,
    };
  }
  const height = Math.min(
    Math.max(slot.h, READABLE_HEIGHT),
    slot.bottom - slot.top,
  );
  const scale = Math.min(slot.w / w, height / h);
  const middle = slot.y + slot.h / 2 - (h * scale) / 2;
  return {
    scale,
    isUpright: false,
    x: slot.x + (slot.w - w * scale) / 2,
    y: Math.max(slot.top, Math.min(slot.bottom - h * scale, middle)),
  };
}
