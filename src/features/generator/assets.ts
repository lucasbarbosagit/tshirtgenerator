import { useEffect, useMemo, useSyncExternalStore } from "react";
import { type BootPhoto } from "./bootleg/design";
import {
  getCutoutImage,
  getCutouts,
  getCutoutVersion,
  requestCutouts,
  subscribeCutouts,
  type CutoutSize,
} from "./bootleg/cutouts";
import { type Layer } from "./layers/layer";
import { isPhotoId } from "./print/photoDatabase";
import { loadPhoto, usePhoto } from "./print/photos";
import { type ArtAssets } from "./renderArt";
import { STYLES } from "./styles";
import { type Designs, type GeneratorState, type StyleId } from "./types";

// Sempre a mesma lista, para nao refazer a arte a toa.
const NO_LAYERS: Layer[] = [];

const readNeeds = <K extends StyleId>(designs: Designs, id: K) => ({
  /** Foto unica, usada pelos estilos que viram reticula. */
  photoId: STYLES[id].getPhotoId(designs[id]),
  /** Lista vazia pede a foto de exemplo; null, nenhum recorte. */
  cutouts: STYLES[id].getCutouts?.(designs[id]) ?? null,
});

const getNeeds = (state: GeneratorState) =>
  state.kind === "art"
    ? { ...readNeeds(state, state.style), layers: state.layers }
    : { photoId: null, cutouts: null, layers: NO_LAYERS };

/** A arte mostra alguma foto enviada, que so existe neste navegador. */
export function usesOwnPhoto(state: GeneratorState) {
  const { photoId, cutouts, layers } = getNeeds(state);
  return (
    (photoId !== null && isPhotoId(photoId)) ||
    (cutouts ?? []).some(({ id }) => isPhotoId(id)) ||
    layers.some(({ kind }) => kind === "image")
  );
}

const requestLayers = (layers: Layer[]) => {
  const photos = layers.flatMap((layer) =>
    layer.kind === "image" ? [layer.photo] : [],
  );
  // Lista vazia pediria a foto de exemplo.
  return photos.length > 0 ? requestCutouts(photos) : null;
};

const collect = (
  cutouts: BootPhoto[] | null,
  layers: Layer[],
  size: CutoutSize,
) => ({
  cutouts: cutouts ? getCutouts(cutouts, size) : [],
  layerImages: Object.fromEntries(
    layers.flatMap((layer) => {
      const image =
        layer.kind === "image" ? getCutoutImage(layer.photo, size) : null;
      return image ? [[layer.id, image]] : [];
    }),
  ),
});

/** Imagens de que a arte precisa; atualiza sozinho quando ficam prontas. */
export function useArtAssets(
  state: GeneratorState,
  size: CutoutSize,
  /** Mostra o que ja esta pronto, sem mandar recortar fotos. */
  isPassive = false,
): ArtAssets {
  // Sem isto a lista de recortes seria outra a cada desenho da tela.
  const { photoId, cutouts, layers } = useMemo(() => getNeeds(state), [state]);
  const photo = usePhoto(photoId);
  const version = useSyncExternalStore(subscribeCutouts, getCutoutVersion);

  useEffect(() => {
    if (cutouts && !isPassive) void requestCutouts(cutouts);
  }, [cutouts, isPassive]);
  useEffect(() => {
    if (!isPassive) void requestLayers(layers);
  }, [layers, isPassive]);

  return useMemo(() => {
    void version;
    return { photo, ...collect(cutouts, layers, size) };
  }, [photo, cutouts, layers, size, version]);
}

export async function loadArtAssets(state: GeneratorState): Promise<ArtAssets> {
  const { photoId, cutouts, layers } = getNeeds(state);
  const [photo] = await Promise.all([
    photoId ? loadPhoto(photoId) : null,
    cutouts && requestCutouts(cutouts),
    requestLayers(layers),
  ]);
  return { photo, ...collect(cutouts, layers, "preview") };
}
