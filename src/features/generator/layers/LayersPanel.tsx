import { useRef, useState } from "react";
import { type ArtPart } from "../art";
import { Section } from "../controls";
import { Warnings } from "../panelParts";
import { type GeneratorController } from "../useGeneratorState";
import { createIconLayer, createTextLayer, type Layer } from "./layer";
import { PartSettings } from "./PartSettings";

interface LayersPanelProps {
  generator: GeneratorController;
  /** De tras para frente, como na arte. */
  parts: ArtPart[];
  selectedPart: string | null;
  onSelectPart: (part: string | null) => void;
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
  warnings,
  isLoading,
  onAddImages,
  onMessage,
}: LayersPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  /** Texto recem criado: ja abre pronto para digitar. */
  const [freshId, setFreshId] = useState<string | null>(null);
  const { state, getEdit } = generator;
  const selected = parts.find((part) => part.id === selectedPart);
  const isBlank = state.style === "blank";

  const add = (layer: Layer) => {
    generator.addLayer(layer);
    setFreshId(layer.id);
    onSelectPart(layer.id);
  };

  const swap = (from: number, to: number) => {
    const ids = parts.map(({ id }) => id);
    [ids[from], ids[to]] = [ids[to], ids[from]];
    generator.setOrder(ids);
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
          <ul className="parts-list" aria-label="Camadas, da frente para trás">
            {parts
              .map((part, i) => {
                const isHidden = getEdit(part.id).isHidden ?? false;
                return (
                  <li key={part.id} data-hidden={isHidden || undefined}>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-pressed={!isHidden}
                      aria-label={`${isHidden ? "Mostrar" : "Esconder"} ${part.label}`}
                      title={isHidden ? "Mostrar" : "Esconder"}
                      onClick={() =>
                        generator.editPart(part.id, { isHidden: !isHidden })
                      }
                    >
                      {isHidden ? "○" : "●"}
                    </button>
                    <button
                      type="button"
                      className="part-row"
                      aria-pressed={part.id === selectedPart}
                      onClick={() => onSelectPart(part.id)}
                    >
                      {part.label}
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Trazer ${part.label} para frente`}
                      title="Trazer para frente"
                      disabled={i === parts.length - 1}
                      onClick={() => swap(i, i + 1)}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Mandar ${part.label} para trás`}
                      title="Mandar para trás"
                      disabled={i === 0}
                      onClick={() => swap(i, i - 1)}
                    >
                      ↓
                    </button>
                  </li>
                );
              })
              .reverse()}
          </ul>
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
          onMessage={onMessage}
        />
      )}
    </>
  );
}
