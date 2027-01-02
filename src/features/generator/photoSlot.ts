import { isPhotoId } from "./print/photoDatabase";
import { STYLES } from "./styles";
import { type StyleId } from "./types";
import { type GeneratorController } from "./useGeneratorState";

function readSlot<K extends StyleId>(generator: GeneratorController, id: K) {
  const { design, patch } = generator.getStyle(id);
  const { withPhoto, getPhotoId } = STYLES[id];
  if (generator.state.kind !== "art" || !withPhoto?.(design, null)) return null;
  const shown = getPhotoId(design);
  return {
    /** Foto da pessoa em uso; os arquivos do gerador nao contam. */
    photoId: shown && isPhotoId(shown) ? shown : null,
    setPhoto: (photoId: string | null) =>
      patch((current) => withPhoto(current, photoId) ?? {}),
  };
}

/** Lugar da figura no estilo atual; null se a composicao nao tem figura. */
export const getPhotoSlot = (generator: GeneratorController) =>
  readSlot(generator, generator.state.style);
