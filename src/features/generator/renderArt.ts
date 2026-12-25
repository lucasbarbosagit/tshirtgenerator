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
import { METAL_LAYOUTS } from "./metal/design";
import { renderMetal } from "./metal/renderMetal";
import { RETRO_LAYOUTS } from "./retro/design";
import { getFabric } from "./mockups";
import { renderRetro } from "./retro/renderRetro";
import { STREET_LAYOUTS } from "./street/design";
import { renderStreet } from "./street/renderStreet";
import { TYPO_LAYOUTS } from "./typo/design";
import { renderTypo } from "./typo/renderTypo";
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
    return { ...renderLogo(state, brand, getFabric(state)), height: LOGO_HEIGHT };
  }
  const { seed } = state;
  const fabric = getFabric(state);
  const input = { seed, brand, photo, draft };
  const art =
    state.style === "bootleg"
      ? renderBootleg({ design: state.bootleg, seed, brand, photos: cutouts })
      : state.style === "retro"
        ? renderRetro({ design: state.retro, ...input })
        : state.style === "metal"
          ? renderMetal({ design: state.metal, ...input })
          : state.style === "typo"
            ? renderTypo({ design: state.typo, seed, brand, fabric, draft })
            : state.style === "street"
              ? renderStreet({ design: state.street, fabric, ...input })
              : renderBrutal({ design: state.brutal, fabric, ...input });
  return { ...art, height: ART_HEIGHT };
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

export function getArtName(design: SideDesign) {
  if (design.style === "bootleg") {
    const layout = LAYOUTS.find((item) => item.id === design.bootleg.layout);
    return `Bootleg ${layout?.label ?? ""}`.trim();
  }
  if (design.style === "metal") {
    const layout = METAL_LAYOUTS.find((item) => item.id === design.metal.layout);
    return `Gótico ${layout?.label ?? ""}`.trim();
  }
  if (design.style === "typo") {
    const layout = TYPO_LAYOUTS.find((item) => item.id === design.typo.layout);
    return `Só texto ${layout?.label ?? ""}`.trim();
  }
  if (design.style === "street") {
    const layout = STREET_LAYOUTS.find((item) => item.id === design.street.layout);
    return `Streetwear ${layout?.label ?? ""}`.trim();
  }
  if (design.style === "retro") {
    const layout = RETRO_LAYOUTS.find((item) => item.id === design.retro.layout);
    return `Retrô ${layout?.label ?? ""}`.trim();
  }
  return (
    COMPOSITIONS.find((item) => item.id === design.brutal.composition)?.label ??
    "Arte"
  );
}
