import { type ArtPart } from "./art";
import { type CutoutImage } from "./bootleg/renderBootleg";
import { LOGO_HEIGHT, renderLogo } from "./logo";
import { getFabric } from "./mockups";
import { type ToneMap } from "./print/tone";
import { type RenderInput } from "./styleModule";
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
}

export interface RenderedArt {
  markup: string;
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
  { photo, cutouts, draft }: RenderOptions,
): RenderedArt {
  const brand = state.noBrand ? "" : state.brand;
  const fabric = getFabric(state);
  if (state.kind === "none") return { markup: "", parts: [], height: ART_HEIGHT };
  if (state.kind === "logo") {
    return { ...renderLogo(state, brand, fabric), height: LOGO_HEIGHT };
  }
  const { seed, style } = state;
  const input = { seed, brand, photo, cutouts, fabric, draft };
  return { ...renderStyle(state, style, input), height: ART_HEIGHT };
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

const getLayout = <K extends StyleId>(designs: Designs, id: K) =>
  STYLES[id].getLayout(designs[id]);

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
