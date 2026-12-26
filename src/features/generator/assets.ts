import { useEffect, useMemo, useSyncExternalStore } from "react";
import {
  getCutouts,
  getCutoutsForExport,
  getCutoutVersion,
  requestCutouts,
  subscribeCutouts,
  type CutoutSize,
} from "./bootleg/cutouts";
import { loadPhoto, usePhoto } from "./print/photos";
import { type ArtAssets } from "./renderArt";
import { STYLES } from "./styles";
import { type Designs, type GeneratorState, type StyleId } from "./types";

const readNeeds = <K extends StyleId>(designs: Designs, id: K) => ({
  /** Foto unica, usada pelos estilos que viram reticula. */
  photoId: STYLES[id].getPhotoId(designs[id]),
  /** Lista vazia pede a foto de exemplo; null, nenhum recorte. */
  cutouts: STYLES[id].getCutouts?.(designs[id]) ?? null,
});

const getNeeds = (state: GeneratorState) =>
  state.kind === "art"
    ? readNeeds(state, state.style)
    : { photoId: null, cutouts: null };

/** Imagens de que a arte precisa; atualiza sozinho quando ficam prontas. */
export function useArtAssets(
  state: GeneratorState,
  size: CutoutSize,
): ArtAssets {
  const needs = getNeeds(state);
  const photo = usePhoto(needs.photoId);
  const photos = needs.cutouts;
  const version = useSyncExternalStore(subscribeCutouts, getCutoutVersion);

  useEffect(() => {
    if (photos) void requestCutouts(photos);
  }, [photos]);

  return useMemo(() => {
    void version;
    return { photo, cutouts: photos ? getCutouts(photos, size) : [] };
  }, [photo, photos, size, version]);
}

export async function loadArtAssets(state: GeneratorState): Promise<ArtAssets> {
  const { photoId, cutouts } = getNeeds(state);
  return {
    photo: photoId ? await loadPhoto(photoId) : null,
    cutouts: cutouts ? await getCutoutsForExport(cutouts) : [],
  };
}
