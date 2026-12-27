import { useRef, useState } from "react";
import { type ArtPart } from "../art";
import { Section, Slider } from "../controls";
import { Warnings } from "../panelParts";
import { formatCm, type PrintSize } from "../printSize";
import { type GeneratorController } from "../useGeneratorState";
import { createIconLayer, createTextLayer, type Layer } from "./layer";
import { LayerList } from "./LayerList";
import { PartSettings } from "./PartSettings";

interface LayersPanelProps {
  generator: GeneratorController;
  /** De tras para frente, como na arte. */
  parts: ArtPart[];
  selection: string[];
  /** `isAdding` soma a peca as ja escolhidas, ou tira ela dali. */
  onSelectPart: (part: string | null, isAdding?: boolean) => void;
  onRemovePart: (part: string) => void;
  onRemoveSelected: () => void;
  /** Cada clique soma mais uma camada. */
  isPicking: boolean;
  onPickingChange: (isPicking: boolean) => void;
  printSize: PrintSize | null;
  warnings: string[];
  isLoading: boolean;
  onAddImages: (files: File[]) => void;
  onMessage: (message: string) => void;
}

export function LayersPanel({
  generator,
  parts,
  selection,
  onSelectPart,
  onRemovePart,
  onRemoveSelected,
  isPicking,
  onPickingChange,
  printSize,
  warnings,
  isLoading,
  onAddImages,
  onMessage,
}: LayersPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  /** Texto recem criado: ja abre pronto para digitar. */
  const [freshId, setFreshId] = useState<string | null>(null);
  const { state, getEdit } = generator;
  const chosen = parts.filter(
    ({ id }) => selection.includes(id) && !getEdit(id).isRemoved,
  );
  const selected = chosen.length === 1 ? chosen[0] : undefined;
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
        {parts.length > 1 && (
          <label className="check-row">
            <input
              type="checkbox"
              checked={isPicking}
              onChange={(event) => onPickingChange(event.target.checked)}
            />
            Selecionar várias
          </label>
        )}
        {parts.length === 0 ? (
          <p className="hint">
            Comece com um texto ou uma imagem. Depois é só arrastar na camiseta.
          </p>
        ) : (
          <LayerList
            generator={generator}
            parts={parts}
            selection={selection}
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
          onSelectPart={onSelectPart}
          onRemovePart={onRemovePart}
          onMessage={onMessage}
        />
      )}
      {chosen.length > 1 && (
        <Section title={`${chosen.length} camadas`}>
          <p className="hint">
            Arraste uma delas para mover todas. Puxe um canto do quadro para
            aumentar ou diminuir juntas.
          </p>
          <div className="button-row">
            <button type="button" className="btn" onClick={() => onSelectPart(null)}>
              Soltar
            </button>
            <button
              type="button"
              className="btn"
              title="Remover (Delete)"
              onClick={onRemoveSelected}
            >
              Remover
            </button>
          </div>
        </Section>
      )}
      <Section title="Estampa inteira">
        <Slider
          label="Tamanho"
          min={5}
          max={90}
          unit="%"
          typedRange={[5, 150]}
          value={state.scale}
          onChange={(scale) => generator.patch({ scale }, "scale")}
        />
        {printSize && (
          <p className="hint">Cerca de {formatCm(printSize)} na camiseta.</p>
        )}
      </Section>
    </>
  );
}
