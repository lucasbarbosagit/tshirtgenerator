import { useState } from "react";
import { Section } from "./controls";
import { IconGrid } from "./IconPicker";
import { createIconLayer, type Layer } from "./layers/layer";
import { fetchFigure, LOOSE_FIGURES } from "./looseFigures";
import { type MessagePanelProps } from "./stylePanel";
import { STYLE_PANELS } from "./stylePanels";

interface FiguresStepProps extends MessagePanelProps {
  onAddLayer: (layer: Layer) => void;
  onAddImages: (files: File[]) => Promise<void>;
}

/** O acervo: a figura da arte, pecas soltas e icones. */
export function FiguresStep({
  generator,
  onMessage,
  onAddLayer,
  onAddImages,
}: FiguresStepProps) {
  const { Figures } = STYLE_PANELS[generator.state.style];
  const [opening, setOpening] = useState<string | null>(null);

  const addLoose = async (file: string) => {
    setOpening(file);
    try {
      await onAddImages([await fetchFigure(file)]);
    } catch (error) {
      onMessage(error instanceof Error ? error.message : "Falha ao abrir a figura");
    }
    setOpening(null);
  };

  return (
    <>
      {Figures && (
        <Section title="Figura da arte">
          <Figures generator={generator} onMessage={onMessage} />
        </Section>
      )}
      <Section title="Soltas na estampa">
        <p className="hint">
          Entram por cima da arte, sem o efeito do estilo.
        </p>
        <div className="figure-grid" role="group" aria-label="Figuras soltas">
          {LOOSE_FIGURES.map(({ label, file }) => (
            <button
              key={file}
              type="button"
              className="figure-option loose"
              disabled={opening !== null}
              onClick={() => void addLoose(file)}
            >
              <img src={file} alt="" loading="lazy" draggable={false} />
              {opening === file ? "Abrindo..." : label}
            </button>
          ))}
        </div>
      </Section>
      <Section title="Ícones">
        <IconGrid onPick={(icon) => onAddLayer(createIconLayer(icon))} />
      </Section>
    </>
  );
}
