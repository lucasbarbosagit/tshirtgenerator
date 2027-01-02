import { getFontLabel, isOffStyle } from "./letters/titleFonts";
import { STYLES } from "./styles";
import { isTitleLayer } from "./layers/layer";
import { listColors, type ArtPart } from "./art";
import { getContrast } from "./customColor";
import { getShirtColor } from "./mockups";
import { getPartBox, getTurnedBox } from "./partBox";
import {
  createGetEdit,
  type ArtAssets,
  type RenderedArt,
} from "./renderArt";
import { getShirtHex } from "./shirtColors";
import { formatCm, getPrintSize, isTooBig } from "./printSize";
import { type Designs, type GeneratorState, type StyleId } from "./types";

/** Abaixo disto a tinta se confunde com o tecido. */
const MIN_CONTRAST = 1.7;
/** Pontos da imagem por unidade da arte; menos que isto sai borrado. */
const MIN_DENSITY = 2.5;
/** Folga em volta da arte. */
const MARGIN = 6;

const getTitle = <K extends StyleId>(designs: Designs, id: K) =>
  STYLES[id].getTitle?.(designs[id]);

/** Problemas que dao para medir; se a arte e bonita, quem decide e a pessoa. */
export function checkArt(
  state: GeneratorState,
  art: RenderedArt,
  layerImages: ArtAssets["layerImages"],
): string[] {
  const size = getPrintSize(state, art);
  const { printArea } = state;
  const overall: string[] =
    size && printArea && isTooBig(size, printArea)
      ? [
          `A estampa mede ${formatCm(size)} e passa da área de impressão de ${formatCm(printArea)}. Ajuste em Camiseta.`,
        ]
      : [];
  if (state.kind !== "art") return overall;
  const title = state.layers.some(isTitleLayer)
    ? undefined
    : getTitle(state, state.style);
  if (title && isOffStyle(title.theme, title.font)) {
    overall.push(`A letra “${getFontLabel(title.font)}” foge do estilo desta arte.`);
  }
  const { parts, frame } = art;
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

  const byPart = visible.flatMap((part, index) => {
    if (part.isBackdrop) return [];
    const edit = getEdit(part.id);
    const problems: string[] = [];

    const { w } = boxOf(part);
    const box = getTurnedBox(part, edit ?? { x: 0, y: 0 });
    if (
      box.left < frame.x - MARGIN ||
      box.top < frame.y - MARGIN ||
      box.right > frame.x + frame.w + MARGIN ||
      box.bottom > frame.y + frame.h + MARGIN
    ) {
      problems.push(`${part.label} passa do limite e vai sair cortado.`);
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
  return [...overall, ...byPart];
}
