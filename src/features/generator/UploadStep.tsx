import { Section } from "./controls";
import { PhotoUpload, UploadTile } from "./FigurePicker";
import { getPhotoSlot } from "./photoSlot";
import { type MessagePanelProps } from "./stylePanel";
import { STYLE_PANELS } from "./stylePanels";

interface UploadStepProps extends MessagePanelProps {
  isLoading: boolean;
  onAddImages: (files: File[]) => Promise<void>;
}

/** Imagens da pessoa: soltas, ou no lugar da figura da arte. */
export function UploadStep({
  generator,
  onMessage,
  isLoading,
  onAddImages,
}: UploadStepProps) {
  const { Photos } = STYLE_PANELS[generator.state.style];
  const slot = getPhotoSlot(generator);
  return (
    <>
      {Photos && (
        <Section title="Fotos da arte">
          <Photos generator={generator} onMessage={onMessage} />
        </Section>
      )}
      {slot && (
        <Section title="No lugar da figura">
          <PhotoUpload
            generator={generator}
            onMessage={onMessage}
            label={slot.photoId ? "Trocar a sua foto" : "Escolher foto"}
            isWide
          />
          <p className="hint">A foto ganha o efeito e as cores do estilo.</p>
          {slot.photoId && (
            <button type="button" className="btn" onClick={() => slot.setPhoto(null)}>
              Voltar à figura da coleção
            </button>
          )}
        </Section>
      )}
      <Section title="Solta na estampa">
        <UploadTile
          label={isLoading ? "Abrindo..." : "Escolher imagem"}
          isDisabled={isLoading}
          isMultiple
          isWide
          onPick={(files) => void onAddImages(files)}
        />
        <p className="hint">
          Entra como está: um logo, um desenho, uma arte pronta. Você também pode
          arrastar o arquivo para cima da camiseta.
        </p>
      </Section>
    </>
  );
}
