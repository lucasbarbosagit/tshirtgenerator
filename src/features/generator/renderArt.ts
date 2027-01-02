import { arrange, composeArt, type ArtPart, type Box, type GetEdit } from "./art";
import { ART_LIMIT, getTurnedBox } from "./partBox";
import { type CutoutImage } from "./bootleg/renderBootleg";
import { LOGO_HEIGHT, renderLogo } from "./logo";
import { isTitleLayer, type Layer } from "./layers/layer";
import { renderLayer } from "./layers/renderLayer";
import { getTitleSlot, type TitleSlot } from "./letterings/titleSlot";
import { getFabric } from "./mockups";
import { type ToneMap } from "./print/tone";
import { type RenderInput, type StyleDesign } from "./styleModule";
import { STYLES } from "./styles";
import {
  type Designs,
  type GeneratorState,
  type SideDesign,
  type StyleId,
} from "./types";
import { labelOf } from "./vocabulary";

export const ART_WIDTH = 400;
const ART_HEIGHT = 480;

/** Imagens enviadas pela pessoa, ja prontas para cada estilo. */
export interface ArtAssets {
  photo: ToneMap | null;
  cutouts: CutoutImage[];
  /** Imagem de cada camada, pelo id dela. */
  layerImages: Partial<Record<string, CutoutImage>>;
}

export interface RenderedArt {
  markup: string;
  /** De tras para frente, na ordem em que sao desenhadas. */
  parts: ArtPart[];
  height: number;
  /** O que vai para o arquivo: a folha, maior se uma peca foi levada para fora. */
  frame: Box;
}

const createSheet = (height: number): Box => ({ x: 0, y: 0, w: ART_WIDTH, h: height });

/** Estica a folha ate as pecas que a pessoa moveu, sem passar do limite. */
function getFrame(parts: ArtPart[], getEdit: GetEdit): Box {
  let left = 0;
  let top = 0;
  let right = ART_WIDTH;
  let bottom = ART_HEIGHT;
  // Borda limpa em volta: no 3D, tinta encostada nela vazaria pelo tecido.
  const gap = 2;
  for (const part of parts) {
    const edit = getEdit(part.id);
    if (!edit || edit.isHidden || part.isBackdrop) continue;
    const { x, y, scale = 1, rotate = 0 } = edit;
    if (x === 0 && y === 0 && scale === 1 && rotate === 0) continue;
    const box = getTurnedBox(part, edit);
    if (box.left < 0) left = Math.min(left, Math.floor(box.left) - gap);
    if (box.top < 0) top = Math.min(top, Math.floor(box.top) - gap);
    if (box.right > ART_WIDTH) right = Math.max(right, Math.ceil(box.right) + gap);
    if (box.bottom > ART_HEIGHT) bottom = Math.max(bottom, Math.ceil(box.bottom) + gap);
  }
  left = Math.max(left, ART_LIMIT.left - gap);
  top = Math.max(top, ART_LIMIT.top - gap);
  right = Math.min(right, ART_LIMIT.right + gap);
  bottom = Math.min(bottom, ART_LIMIT.bottom + gap);
  return { x: left, y: top, w: right - left, h: bottom - top };
}

/** O quadro em volta das pecas; sem nenhuma, a folha toda. */
function joinBoxes(parts: ArtPart[]): Box {
  if (parts.length === 0) return createSheet(ART_HEIGHT);
  const x = Math.min(...parts.map((part) => part.x));
  const y = Math.min(...parts.map((part) => part.y));
  const right = Math.max(...parts.map((part) => part.x + part.w));
  const bottom = Math.max(...parts.map((part) => part.y + part.h));
  return { x, y, w: right - x, h: bottom - y };
}

interface RenderOptions extends ArtAssets {
  background: boolean;
  draft?: boolean;
  /** So estas pecas, como vieram do estilo: para miniaturas de figuras. */
  only?: readonly string[];
}

const renderStyle = <K extends StyleId>(
  designs: Designs,
  id: K,
  input: RenderInput,
) => STYLES[id].render(designs[id], input);

function renderSide(
  state: GeneratorState,
  { photo, cutouts, layerImages, draft = false, only }: RenderOptions,
): RenderedArt {
  const brand = state.noBrand ? "" : state.brand;
  const fabric = getFabric(state);
  if (state.kind === "none") {
    return {
      markup: "",
      parts: [],
      height: ART_HEIGHT,
      frame: createSheet(ART_HEIGHT),
    };
  }
  if (state.kind === "logo") {
    const { parts } = renderLogo(state, brand, fabric);
    return {
      parts,
      markup: parts[0].markup,
      height: LOGO_HEIGHT,
      frame: createSheet(LOGO_HEIGHT),
    };
  }
  const { seed, style } = state;
  const input = { seed, brand, photo, cutouts, fabric, draft };
  const art = renderStyle(state, style, input);
  if (only) {
    const parts = art.parts.filter(({ id }) => only.includes(id));
    return {
      parts,
      markup: composeArt({ ...art, parts, wear: 0 }, () => undefined, seed),
      height: ART_HEIGHT,
      frame: joinBoxes(parts),
    };
  }
  const render = (layer: Layer, slot?: TitleSlot) =>
    renderLayer(layer, { image: layerImages[layer.id], fabric, draft, slot });
  // O letreiro toma o lugar do titulo, na mesma altura da pilha.
  const title = art.parts.find(({ id }) => id === STYLES[style].titlePart);
  const swap = title && state.layers.find(isTitleLayer);
  const parts = arrange(
    [
      ...art.parts.map((part) =>
        swap && part === title
          ? { ...render(swap, getTitleSlot(part, art.parts, fabric)), cutBy: part.cutBy }
          : part,
      ),
      ...state.layers.filter((layer) => layer !== swap).map((layer) => render(layer)),
    ],
    state.orders[getOrderKey(state)],
  );
  const getEdit = createGetEdit(state);
  return {
    parts,
    markup: composeArt({ ...art, parts }, getEdit, seed),
    height: ART_HEIGHT,
    frame: getFrame(parts, getEdit),
  };
}

const getLayout = <K extends StyleId>(designs: Designs, id: K) =>
  STYLES[id].getLayout(designs[id]);

/** Cada composicao guarda a propria ordem das camadas. */
export const getOrderKey = (side: SideDesign) =>
  `${side.style}:${getLayout(side, side.style)}`;

/** Ajustes da pessoa em cada peca da arte ou camada dela. */
export function createGetEdit(side: SideDesign): GetEdit {
  const offsets: StyleDesign["offsets"] = side[side.style].offsets;
  const edits = offsets[getLayout(side, side.style)] ?? {};
  const layers = new Map(side.layers.map(({ id, edit }) => [id, edit]));
  return (id) => layers.get(id) ?? edits[id];
}

/** Ponto unico de renderizacao: desenha o lado em edicao. */
export function renderArt(
  state: GeneratorState,
  options: RenderOptions,
): RenderedArt {
  const art = renderSide(state, options);
  if (!options.background) return art;
  const { x, y, w, h } = art.frame;
  const paper = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${getFabric(state) === "light" ? "#ffffff" : "#0b0b0b"}"/>`;
  return { ...art, markup: paper + art.markup };
}

export function getArtName(side: SideDesign) {
  const { artPrefix, layouts } = STYLES[side.style];
  const layout = labelOf(layouts, getLayout(side, side.style)) ?? "";
  return `${artPrefix} ${layout}`.trim();
}

/** So as medidas da arte, sem esperar as imagens da pessoa. */
export const measureArt = (state: GeneratorState) =>
  renderArt(state, {
    photo: null,
    cutouts: [],
    layerImages: {},
    background: false,
    draft: true,
  });

/** Nome para o arquivo; o estilo principal dispensa o prefixo. */
export function getArtSlug(side: SideDesign) {
  const layout = getLayout(side, side.style);
  return STYLES[side.style].artPrefix ? `${side.style}-${layout}` : layout;
}
