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

/** Imagens de que a arte precisa; atualiza sozinho quando ficam prontas. */
export function useArtAssets(
  state: GeneratorState,
  size: CutoutSize,
): ArtAssets {
  const isBootleg = state.kind === "art" && state.style === "bootleg";
  const { photos } = state.bootleg;
  const photo = usePhoto(
    state.kind === "art" && state.style === "brutal"
      ? state.brutal.photoId
      : null,
  );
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
  const { photoId } = state.brutal;
  return {
    photo:
      state.style === "brutal" && photoId ? await loadPhoto(photoId) : null,
    cutouts:
      state.style === "bootleg"
        ? await getCutoutsForExport(state.bootleg.photos)
        : [],
  };
}
