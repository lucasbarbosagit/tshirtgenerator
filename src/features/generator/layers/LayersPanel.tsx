import { useRef, useState } from "react";
import { type ArtPart } from "../art";
import { Section } from "../controls";
import { Warnings } from "../panelParts";
import { type GeneratorController } from "../useGeneratorState";
import { createIconLayer, createTextLayer, type Layer } from "./layer";
import { LayerList } from "./LayerList";
import { PartSettings } from "./PartSettings";

interface LayersPanelProps {
  generator: GeneratorController;
  /** De tras para frente, como na arte. */
  parts: ArtPart[];
  selectedPart: string | null;
  onSelectPart: (part: string | null) => void;
  onRemovePart: (part: string) => void;
  artHeight: number;
  warnings: string[];
  isLoading: boolean;
  onAddImages: (files: File[]) => void;
  onMessage: (message: string) => void;
}

export function LayersPanel({
  generator,
  parts,
  selectedPart,
  onSelectPart,
  onRemovePart,
  artHeight,
  warnings,
  isLoading,
  onAddImages,
  onMessage,
}: LayersPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  /** Texto recem criado: ja abre pronto para digitar. */
  const [freshId, setFreshId] = useState<string | null>(null);
  const { state, getEdit } = generator;
  const selected = parts.find(
    ({ id }) => id === selectedPart && !getEdit(id).isRemoved,
  );
  const isBlank = state.style === "blank";

  const add = (layer: Layer) => {
    generator.addLayer(layer);
    setFreshId(layer.id);
    onSelectPart(layer.id);
  };

  return (
    <>
      <Section
        title="Camadas"
        action={
          !isBlank && (
            <button
              type="button"
              className="link-btn"
              title="Devolve as peças do estilo ao lugar; o que você adicionou fica"
              onClick={generator.resetParts}
            >
              Restaurar
            </button>
          )
        }
      >
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(event) => {
            onAddImages([...(event.target.files ?? [])]);
            event.target.value = "";
          }}
        />
        <div className="layer-add" role="group" aria-label="Adicionar">
          <button type="button" className="btn" onClick={() => add(createTextLayer())}>
            + Texto
          </button>
          <button
            type="button"
            className="btn"
            disabled={isLoading}
            onClick={() => fileRef.current?.click()}
          >
            {isLoading ? "Abrindo..." : "+ Imagem"}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => add(createIconLayer("star"))}
          >
            + Ícone
          </button>
        </div>
        {parts.length === 0 ? (
          <p className="hint">
            Comece com um texto ou uma imagem. Depois é só arrastar na camiseta.
          </p>
        ) : (
          <LayerList
            generator={generator}
            parts={parts}
            selectedPart={selectedPart}
            onSelectPart={onSelectPart}
            onRemove={onRemovePart}
          />
        )}
        <Warnings items={warnings} />
      </Section>
      {selected && (
        <PartSettings
          key={selected.id}
          generator={generator}
          part={selected}
          isFresh={selected.id === freshId}
          artHeight={artHeight}
          onSelectPart={onSelectPart}
          onRemovePart={onRemovePart}
          onMessage={onMessage}
        />
      )}
    </>
  );
}
