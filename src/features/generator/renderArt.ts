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

interface RenderOptions {
  photo: ToneMap | null;
  background: boolean;
  draft?: boolean;
}

/** Ponto unico de renderizacao: cada estilo decide como desenhar a arte. */
export function renderArt(
  state: GeneratorState,
  { photo, background, draft }: RenderOptions,
): { markup: string; parts: ArtPart[] } {
  if (state.style === "brutal") {
    const { markup, parts } = renderBrutal({
      design: state.brutal,
      seed: state.seed,
      brand: state.noBrand ? "" : state.brand,
      photo,
      draft,
    });
    const paper = '<rect width="400" height="480" fill="#0b0b0b"/>';
    return { markup: background ? paper + markup : markup, parts };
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
  return (
    COMPOSITIONS.find((item) => item.id === state.brutal.composition)?.label ??
    "Arte"
  );
}
