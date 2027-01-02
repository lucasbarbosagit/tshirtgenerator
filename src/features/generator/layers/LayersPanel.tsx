import { type ArtPart } from "../art";
import { Section, Slider } from "../controls";
import { OtherSideNotice } from "../OtherSideNotice";
import { Warnings } from "../panelParts";
import { formatCm, type PrintSize } from "../printSize";
import { type PanelProps } from "../stylePanel";
import { STYLE_PANELS } from "../stylePanels";
import { TextFields } from "../TextFields";
import { type GeneratorController } from "../useGeneratorState";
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
  /** Peca que abre com o cursor no texto; `at` muda a cada pedido. */
  focus: { id: string; at: number } | null;
  /** Cada clique soma mais uma camada. */
  isPicking: boolean;
  onPickingChange: (isPicking: boolean) => void;
  printSize: PrintSize | null;
  warnings: string[];
  onSwapFigure: () => void;
  onMessage: (message: string) => void;
}

/** Lado direito: as camadas e os ajustes do que esta escolhido. */
export function LayersPanel({
  generator,
  parts,
  selection,
  onSelectPart,
  onRemovePart,
  onRemoveSelected,
  focus,
  isPicking,
  onPickingChange,
  printSize,
  warnings,
  onSwapFigure,
  onMessage,
}: LayersPanelProps) {
  const { state, getEdit } = generator;
  const chosen = parts.filter(
    ({ id }) => selection.includes(id) && !getEdit(id).isRemoved,
  );
  const selected = chosen.length === 1 ? chosen[0] : undefined;
  const { Whole } = STYLE_PANELS[state.style];

  if (state.kind === "none") return <OtherSideNotice generator={generator} />;
  if (state.kind === "logo") {
    return (
      <Section title="Logo no peito">
        <TextFields generator={generator} fields={["brand"]} />
        <SheetSize generator={generator} printSize={printSize} />
        <p className="hint">O número e as cores acompanham a arte das costas.</p>
        <Warnings items={warnings} />
      </Section>
    );
  }

  return (
    <>
      <div
        className="layers-block"
        data-covered={(selected && !isPicking) || undefined}
      >
        <Section
          title="Camadas"
          action={
            state.style !== "blank" && (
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
          {parts.length === 0 ? (
            <p className="hint">
              Comece com um texto, uma figura ou uma imagem sua. Depois é só
              arrastar na camiseta.
            </p>
          ) : (
            <LayerList
              generator={generator}
              parts={parts}
              selection={selection}
              onSelectPart={onSelectPart}
            />
          )}
          {parts.length > 1 && (
            <div className="narrow-only">
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={isPicking}
                  onChange={(event) => onPickingChange(event.target.checked)}
                />
                Selecionar várias
              </label>
            </div>
          )}
          <Warnings items={warnings} />
        </Section>
      </div>
      {selected && (
        <PartSettings
          key={`${selected.id}:${focus?.id === selected.id ? focus.at : 0}`}
          generator={generator}
          parts={parts}
          part={selected}
          hasFocus={selected.id === focus?.id}
          onSelectPart={onSelectPart}
          onRemovePart={onRemovePart}
          onSwapFigure={onSwapFigure}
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
      {chosen.length === 0 && (
        <Section title="Estampa inteira">
          <p className="hint">
            Clique em um texto ou figura da estampa para ajustar só ele.
          </p>
          <SheetSize generator={generator} printSize={printSize} />
          <Whole generator={generator} />
        </Section>
      )}
    </>
  );
}

function SheetSize({
  generator,
  printSize,
}: PanelProps & { printSize: PrintSize | null }) {
  return (
    <>
      <Slider
        label="Tamanho"
        min={5}
        max={90}
        unit="%"
        typedRange={[5, 150]}
        value={generator.state.scale}
        onChange={(scale) => generator.patch({ scale }, "scale")}
      />
      {printSize && (
        <p className="hint">Cerca de {formatCm(printSize)} na camiseta.</p>
      )}
    </>
  );
}
