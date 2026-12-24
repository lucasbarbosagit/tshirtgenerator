import { LAYOUTS } from "./bootleg/design";
import { renderBootleg, type CutoutImage } from "./bootleg/renderBootleg";
import { COMPOSITIONS } from "./brutal/design";
import {
  renderBrutal,
  type ArtPart,
  type TextField,
} from "./brutal/renderBrutal";
import { type ToneMap } from "./brutal/tone";
import { LAYOUT_PARTS } from "./parts";
import { getLayoutName } from "./presets";
import { renderGeneratorArt } from "./renderer";
import { type GeneratorState } from "./types";

export type { ArtPart, TextField };

/** Imagens enviadas pela pessoa, ja prontas para cada estilo. */
export interface ArtAssets {
  photo: ToneMap | null;
  cutouts: CutoutImage[];
}

interface RenderOptions extends ArtAssets {
  background: boolean;
  draft?: boolean;
}

/** Ponto unico de renderizacao: cada estilo decide como desenhar a arte. */
export function renderArt(
  state: GeneratorState,
  { photo, cutouts, background, draft }: RenderOptions,
): { markup: string; parts: ArtPart[] } {
  const paper = background
    ? '<rect width="400" height="480" fill="#0b0b0b"/>'
    : "";
  if (state.style === "bootleg") {
    const { markup, parts } = renderBootleg({
      design: state.bootleg,
      seed: state.seed,
      brand: state.noBrand ? "" : state.brand,
      photos: cutouts,
    });
    return { markup: paper + markup, parts };
  }
  if (state.style === "brutal") {
    const { markup, parts } = renderBrutal({
      design: state.brutal,
      seed: state.seed,
      brand: state.noBrand ? "" : state.brand,
      photo,
      draft,
    });
    return { markup: paper + markup, parts };
  }

  const layout = getLayoutName(state.layoutIndex);
  const source = background
    ? state
    : {
        ...state,
        layers: state.layers.map((layer) =>
          layer.id === "bg" ? { ...layer, visible: false } : layer,
        ),
      };
  return {
    markup: renderGeneratorArt(source, layout),
    parts: LAYOUT_PARTS[layout],
  };
}

export function getArtName(state: GeneratorState) {
  if (state.style === "classic") return getLayoutName(state.layoutIndex);
  if (state.style === "bootleg") {
    const layout = LAYOUTS.find((item) => item.id === state.bootleg.layout);
    return `Bootleg ${layout?.label ?? ""}`.trim();
  }
  return (
    COMPOSITIONS.find((item) => item.id === state.brutal.composition)?.label ??
    "Arte"
  );
}
