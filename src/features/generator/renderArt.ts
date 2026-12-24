import { LAYOUTS } from "./bootleg/design";
import { renderBootleg, type CutoutImage } from "./bootleg/renderBootleg";
import { COMPOSITIONS } from "./brutal/design";
import {
  renderBrutal,
  type ArtPart,
  type TextField,
} from "./brutal/renderBrutal";
import { type ToneMap } from "./brutal/tone";
import { LOGO_HEIGHT, renderLogo } from "./logo";
import { type GeneratorState, type SideDesign } from "./types";

export type { ArtPart, TextField };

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

function renderSide(
  state: GeneratorState,
  { photo, cutouts, draft }: RenderOptions,
): RenderedArt {
  const brand = state.noBrand ? "" : state.brand;
  if (state.kind === "none") return { markup: "", parts: [], height: ART_HEIGHT };
  if (state.kind === "logo") {
    return { ...renderLogo(state, brand), height: LOGO_HEIGHT };
  }
  const { seed } = state;
  const art =
    state.style === "bootleg"
      ? renderBootleg({ design: state.bootleg, seed, brand, photos: cutouts })
      : renderBrutal({ design: state.brutal, seed, brand, photo, draft });
  return { ...art, height: ART_HEIGHT };
}

/** Ponto unico de renderizacao: desenha o lado em edicao. */
export function renderArt(
  state: GeneratorState,
  options: RenderOptions,
): RenderedArt {
  const art = renderSide(state, options);
  if (!options.background) return art;
  const paper = `<rect width="${ART_WIDTH}" height="${art.height}" fill="#0b0b0b"/>`;
  return { ...art, markup: paper + art.markup };
}

export function getArtName(design: SideDesign) {
  if (design.style === "bootleg") {
    const layout = LAYOUTS.find((item) => item.id === design.bootleg.layout);
    return `Bootleg ${layout?.label ?? ""}`.trim();
  }
  return (
    COMPOSITIONS.find((item) => item.id === design.brutal.composition)?.label ??
    "Arte"
  );
}
