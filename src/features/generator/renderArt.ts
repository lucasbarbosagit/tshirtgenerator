import { arrange, composeArt, type ArtPart, type GetEdit } from "./art";
import { type CutoutImage } from "./bootleg/renderBootleg";
import { LOGO_HEIGHT, renderLogo } from "./logo";
import { renderLayer } from "./layers/renderLayer";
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
}

interface RenderOptions extends ArtAssets {
  background: boolean;
  draft?: boolean;
}

const renderStyle = <K extends StyleId>(
  designs: Designs,
  id: K,
  input: RenderInput,
) => STYLES[id].render(designs[id], input);

function renderSide(
  state: GeneratorState,
  { photo, cutouts, layerImages, draft = false }: RenderOptions,
): RenderedArt {
  const brand = state.noBrand ? "" : state.brand;
  const fabric = getFabric(state);
  if (state.kind === "none") return { markup: "", parts: [], height: ART_HEIGHT };
  if (state.kind === "logo") {
    const { parts } = renderLogo(state, brand, fabric);
    return { parts, markup: parts[0].markup, height: LOGO_HEIGHT };
  }
  const { seed, style } = state;
  const input = { seed, brand, photo, cutouts, fabric, draft };
  const art = renderStyle(state, style, input);
  const layers = state.layers.map((layer) =>
    renderLayer(layer, { image: layerImages[layer.id], fabric, draft }),
  );
  const parts = arrange([...art.parts, ...layers], state.orders[getOrderKey(state)]);
  return {
    parts,
    markup: composeArt({ ...art, parts }, createGetEdit(state), seed),
    height: ART_HEIGHT,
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
  const paper = `<rect width="${ART_WIDTH}" height="${art.height}" fill="${getFabric(state) === "light" ? "#ffffff" : "#0b0b0b"}"/>`;
  return { ...art, markup: paper + art.markup };
}

export function getArtName(side: SideDesign) {
  const { artPrefix, layouts } = STYLES[side.style];
  const layout = labelOf(layouts, getLayout(side, side.style)) ?? "";
  return `${artPrefix} ${layout}`.trim();
}

/** Nome para o arquivo; o estilo principal dispensa o prefixo. */
export function getArtSlug(side: SideDesign) {
  const layout = getLayout(side, side.style);
  return STYLES[side.style].artPrefix ? `${side.style}-${layout}` : layout;
}
