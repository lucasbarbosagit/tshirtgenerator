import { listColors, type ArtPart } from "./art";
import { getContrast } from "./customColor";
import { getShirtColor } from "./mockups";
import { getPartBox } from "./partBox";
import {
  ART_WIDTH,
  createGetEdit,
  type ArtAssets,
  type RenderedArt,
} from "./renderArt";
import { getShirtHex } from "./shirtColors";
import { type GeneratorState } from "./types";

/** Abaixo disto a tinta se confunde com o tecido. */
const MIN_CONTRAST = 1.7;
/** Pontos da imagem por unidade da arte; menos que isto sai borrado. */
const MIN_DENSITY = 2.5;
/** Folga em volta da area de impressao. */
const MARGIN = 6;

/** Problemas que dao para medir; se a arte e bonita, quem decide e a pessoa. */
export function checkArt(
  state: GeneratorState,
  { parts, height }: RenderedArt,
  layerImages: ArtAssets["layerImages"],
): string[] {
  if (state.kind !== "art") return [];
  const getEdit = createGetEdit(state);
  const shirt = getShirtHex(getShirtColor(state));

  const visible = parts.filter((part) => !getEdit(part.id)?.isHidden);
  const boxOf = (part: ArtPart) =>
    getPartBox(part, getEdit(part.id) ?? { x: 0, y: 0 });

  /** Peca impressa em cima de outra: o fundo dela nao e o tecido. */
  const isOnTop = (index: number) => {
    const { cx, cy, w, h } = boxOf(visible[index]);
    return visible.slice(0, index).some((part) => {
      const below = boxOf(part);
      return (
        Math.abs(cx - below.cx) + w / 2 <= below.w / 2 + MARGIN &&
        Math.abs(cy - below.cy) + h / 2 <= below.h / 2 + MARGIN
      );
    });
  };

  return visible.flatMap((part, index) => {
    if (part.isBackdrop) return [];
    const edit = getEdit(part.id);
    const problems: string[] = [];

    const { cx, cy, w, h, rotate } = boxOf(part);
    const angle = (rotate * Math.PI) / 180;
    const halfW = (Math.abs(w * Math.cos(angle)) + Math.abs(h * Math.sin(angle))) / 2;
    const halfH = (Math.abs(w * Math.sin(angle)) + Math.abs(h * Math.cos(angle))) / 2;
    if (
      cx - halfW < -MARGIN ||
      cy - halfH < -MARGIN ||
      cx + halfW > ART_WIDTH + MARGIN ||
      cy + halfH > height + MARGIN
    ) {
      problems.push(`${part.label} passa da área de impressão e vai sair cortado.`);
    }

    const inks = listColors(part.markup).map(
      (color) => edit?.colors?.[color] ?? color,
    );
    if (
      inks.length > 0 &&
      // Degrade: as cores estao fora da peca.
      !part.markup.includes("url(#") &&
      !isOnTop(index) &&
      inks.every((ink) => getContrast(ink, shirt) < MIN_CONTRAST)
    ) {
      problems.push(`${part.label} quase some nesta cor de camiseta.`);
    }

    const image = layerImages[part.id];
    if (image && image.width / w < MIN_DENSITY) {
      problems.push(`${part.label} tem pouca resolução para esse tamanho.`);
    }
    return problems;
  });
}
