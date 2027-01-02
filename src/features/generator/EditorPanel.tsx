import { useEffect, useRef } from "react";
import { Section } from "./controls";
import { FiguresStep } from "./FiguresStep";
import { Icon } from "./Icon";
import { createTextLayer, isTitleLayer, type Layer } from "./layers/layer";
import { LetteringSection } from "./letterings/LetteringSection";
import { OtherSideNotice } from "./OtherSideNotice";
import { StylePin } from "./styleControls";
import { type PrintSize } from "./printSize";
import { showMainArt } from "./presets";
import { SeedField } from "./SeedField";
import { ShirtStep } from "./ShirtStep";
import { STEPS, type StepId } from "./steps";
import { StyleMenu } from "./StyleMenu";
import { STYLES } from "./styles";
import { type MessagePanelProps, type PanelProps } from "./stylePanel";
import { STYLE_PANELS } from "./stylePanels";
import { UploadStep } from "./UploadStep";

interface EditorPanelProps extends MessagePanelProps {
  step: StepId;
  onStepChange: (step: StepId) => void;
  /** No celular as etapas ficam sempre abertas. */
  isOpen: boolean;
  onClose: () => void;
  printSize: PrintSize | null;
  isLoading: boolean;
  onAddLayer: (layer: Layer) => void;
  onAddImages: (files: File[]) => Promise<void>;
}

/** Lado esquerdo: o que da para colocar na estampa. */
export function EditorPanel({
  generator,
  step,
  onStepChange,
  isOpen,
  onClose,
  printSize,
  isLoading,
  onMessage,
  onAddLayer,
  onAddImages,
}: EditorPanelProps) {
  const { state } = generator;
  const bodyRef = useRef<HTMLDivElement>(null);
  // Cada etapa comeca do alto; no celular quem rola e a tela inteira.
  useEffect(() => {
    bodyRef.current?.scrollTo(0, 0);
    bodyRef.current?.closest(".generator-shell")?.scrollTo(0, 0);
  }, [step]);
  const isArt = state.kind === "art";

  return (
    <aside
      className="gen-panel"
      data-closed={!isOpen || undefined}
      aria-label="Montagem da camiseta"
    >
      <div className="step-tabs glass" role="tablist" aria-label="Menu">
        {STEPS.map((item) => {
          const { id, label, icon } = item;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              id={`step-${id}`}
              className={"isNarrowOnly" in item ? "narrow-tab" : undefined}
              aria-selected={id === step}
              title={id === step && isOpen ? "Clique para fechar" : undefined}
              aria-controls="step-panel"
              onClick={() => (id === step && isOpen ? onClose() : onStepChange(id))}
            >
              <Icon name={icon} />
              {label}
            </button>
          );
        })}
      </div>

      <div
        ref={bodyRef}
        className="step-body glass dense"
        role="tabpanel"
        id="step-panel"
        aria-labelledby={`step-${step}`}
        hidden={step === "adjust"}
      >
        {step === "shirt" && (
          <ShirtStep generator={generator} printSize={printSize} />
        )}
        {step !== "shirt" && !isArt && <OtherSideNotice generator={generator} />}
        {step === "models" && isArt && <ModelsStep generator={generator} />}
        {step === "text" && isArt && (
          <TextStep generator={generator} onAddLayer={onAddLayer} />
        )}
        {step === "figures" && isArt && (
          <FiguresStep
            generator={generator}
            onMessage={onMessage}
            onAddLayer={onAddLayer}
            onAddImages={onAddImages}
          />
        )}
        {step === "upload" && isArt && (
          <UploadStep
            generator={generator}
            onMessage={onMessage}
            isLoading={isLoading}
            onAddImages={onAddImages}
          />
        )}
      </div>

      <div className="panel-footer glass">
        <button
          type="button"
          className="generate-btn"
          title={
            generator.canGenerate
              ? "Outra arte deste estilo (G)"
              : "A arte do zero é montada por você: escolha um estilo para sortear"
          }
          disabled={!generator.canGenerate}
          onClick={() => generator.generate()}
        >
          <Icon name="shuffle" />
          Embaralhar
        </button>
      </div>
    </aside>
  );
}

function ModelsStep({ generator }: PanelProps) {
  const { state } = generator;
  const { Models } = STYLE_PANELS[state.style];
  return (
    <>
      <Section title="Estilo">
        <StyleMenu value={state.style} onChange={generator.setStyle} />
      </Section>
      <div className="panel-section titled-field">
        <Models generator={generator} />
      </div>
      {generator.canGenerate && (
        <Section title="Número desta arte">
          <SeedField
            seed={showMainArt(state).seed}
            isDisabled={false}
            onCommit={generator.generate}
          />
          <p className="hint">
            Cada número é uma arte. Anote o seu para voltar a ela depois.
          </p>
        </Section>
      )}
    </>
  );
}

function TextStep({
  generator,
  onAddLayer,
}: PanelProps & Pick<EditorPanelProps, "onAddLayer">) {
  const { style, layers } = generator.state;
  const hasTitleLettering =
    layers.some(isTitleLayer) && STYLES[style].titlePart !== undefined;
  const { Words } = STYLE_PANELS[style];
  return (
    <>
      <Section title="Novo texto">
        <button
          type="button"
          className="btn add-text"
          onClick={() => onAddLayer(createTextLayer())}
        >
          <Icon name="plus" />
          Adicionar texto
        </button>
      </Section>
      <Section
        title="Textos da arte"
        action={
          style !== "blank" && (
            <StylePin generator={generator} style={style} pin="text" name="texto" />
          )
        }
      >
        {hasTitleLettering && (
          <p className="hint">
            O título está em um letreiro: clique nele na estampa para escrever.
          </p>
        )}
        <Words generator={generator} />
      </Section>
      <LetteringSection generator={generator} onAddLayer={onAddLayer} />
    </>
  );
}
