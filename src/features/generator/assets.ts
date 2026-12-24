import { useEffect, useMemo, useSyncExternalStore } from "react";
import {
  getCutouts,
  getCutoutsForExport,
  getCutoutVersion,
  requestCutouts,
  subscribeCutouts,
  type CutoutSize,
} from "./bootleg/cutouts";
import { loadPhoto, usePhoto } from "./brutal/photos";
import { type ArtAssets } from "./renderArt";
import { type GeneratorState } from "./types";

/** Foto unica, usada pelos estilos que viram reticula. */
function getPhotoId(state: GeneratorState) {
  if (
    state.kind !== "art" ||
    state.style === "bootleg" ||
    state.style === "typo"
  ) return null;
  return state[state.style].photoId;
}

/** Imagens de que a arte precisa; atualiza sozinho quando ficam prontas. */
export function useArtAssets(
  state: GeneratorState,
  size: CutoutSize,
): ArtAssets {
  const isBootleg = state.kind === "art" && state.style === "bootleg";
  const { photos } = state.bootleg;
  const photo = usePhoto(getPhotoId(state));
  const version = useSyncExternalStore(subscribeCutouts, getCutoutVersion);

  useEffect(() => {
    if (isBootleg) void requestCutouts(photos);
  }, [isBootleg, photos]);

  return useMemo(() => {
    void version;
    return { photo, cutouts: isBootleg ? getCutouts(photos, size) : [] };
  }, [isBootleg, photo, photos, size, version]);
}

export async function loadArtAssets(state: GeneratorState): Promise<ArtAssets> {
  if (state.kind !== "art") return { photo: null, cutouts: [] };
  const photoId = getPhotoId(state);
  return {
    photo: photoId ? await loadPhoto(photoId) : null,
    cutouts:
      state.style === "bootleg"
        ? await getCutoutsForExport(state.bootleg.photos)
        : [],
  };
}
