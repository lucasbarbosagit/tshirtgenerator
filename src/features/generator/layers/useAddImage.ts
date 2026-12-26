import { useState } from "react";
import { addCutoutPhoto } from "../bootleg/cutouts";
import { type GeneratorController } from "../useGeneratorState";
import { createImageLayer } from "./layer";

/** Abre arquivos de imagem como camadas novas. */
export function useAddImage(
  generator: GeneratorController,
  onAdded: (id: string) => void,
  onMessage: (message: string) => void,
) {
  const [isLoading, setIsLoading] = useState(false);
  const addImages = async (files: File[]) => {
    setIsLoading(true);
    for (const file of files) {
      try {
        const layer = createImageLayer(await addCutoutPhoto(file, "none"));
        generator.addLayer(layer);
        onAdded(layer.id);
      } catch (error) {
        onMessage(
          error instanceof Error ? error.message : "Falha ao abrir a imagem",
        );
      }
    }
    setIsLoading(false);
  };
  return { isLoading, addImages };
}
