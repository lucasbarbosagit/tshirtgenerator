import { useEffect, useRef, type ComponentType } from "react";
import { BlankArt, BlankText } from "./blank/BlankPanel";
import { BootlegArt, BootlegText } from "./bootleg/BootlegPanel";
import { BrutalArt, BrutalText } from "./brutal/BrutalPanel";
import { TextFields } from "./TextFields";
import { OptionGroup, Section, Slider } from "./controls";
import { EightiesArt, EightiesText } from "./eighties/EightiesPanel";
import { ExportSection } from "./ExportSection";
import { MetalArt, MetalText } from "./metal/MetalPanel";
import { MoreOptions, Swatches, Warnings } from "./panelParts";
import { PrintAreaSection } from "./PrintAreaSection";
import { type PrintSize } from "./printSize";
import { getMockup, getShirtColor } from "./mockups";
import { SHIRT_COLORS, SHIRT_FITS, type ShirtColorId } from "./shirtColors";
import { PLACEMENTS, showMainArt } from "./presets";
import { RetroArt, RetroText } from "./retro/RetroPanel";
import { SeedField } from "./SeedField";
import { STEPS, type StepId } from "./steps";
import { StreetArt, StreetText } from "./street/StreetPanel";
import { STYLE_IDS, STYLES } from "./styles";
import { type StyleId } from "./types";
import { TypoArt, TypoText } from "./typo/TypoPanel";
import { type GeneratorController } from "./useGeneratorState";

interface StylePanel {
  Art: ComponentType<{
    generator: GeneratorController;
    onMessage: (message: string) => void;
  }>;
  Text: ComponentType<{ generator: GeneratorController }>;
}

/** Estilos com o mesmo nome sao epocas diferentes do mesmo botao. */
const COLLECTION = STYLE_IDS.filter(
  (id, i) =>
    STYLE_IDS.findIndex((other) => STYLES[other].label === STYLES[id].label) ===
    i,
).map((id) => ({ value: id, label: STYLES[id].label }));

const getVariants = (style: StyleId) =>
  STYLE_IDS.flatMap((id) => {
    const { label, variant } = STYLES[id];
    return variant && label === STYLES[style].label
      ? [{ value: id, label: variant }]
      : [];
  });

const PANELS: Record<StyleId, StylePanel> = {
  brutal: { Art: BrutalArt, Text: BrutalText },
  street: { Art: StreetArt, Text: StreetText },
  typo: { Art: TypoArt, Text: TypoText },
  metal: { Art: MetalArt, Text: MetalText },
  retro: { Art: RetroArt, Text: RetroText },
  eighties: { Art: EightiesArt, Text: EightiesText },
  bootleg: { Art: BootlegArt, Text: BootlegText },
  blank: { Art: BlankArt, Text: BlankText },
};

const PLACEMENT_OPTIONS = PLACEMENTS.map(({ id, label }) => ({
  value: id,
  label,
}));

const FIT_OPTIONS = SHIRT_FITS.map(({ id, label }) => ({ value: id, label }));

interface EditorPanelProps {
  generator: GeneratorController;
  step: StepId;
  onStepChange: (step: StepId) => void;
  /** O que pode atrapalhar a impressao. */
  warnings: string[];
  printSize: PrintSize | null;
  onMessage: (message: string) => void;
}

export function EditorPanel({
  generator,
  step,
  onStepChange,
  warnings,
  printSize,
  onMessage,
}: EditorPanelProps) {
  const { state } = generator;
  const panelRef = useRef<HTMLElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  // Cada etapa comeca do alto; no celular quem rola e a tela inteira.
  useEffect(() => {
    bodyRef.current?.scrollTo(0, 0);
    panelRef.current?.scrollIntoView({ block: "start" });
  }, [step]);
  const { Art, Text } = PANELS[state.style];
  const variants = getVariants(state.style);

  return (
    <aside
      className="gen-panel"
      aria-label="Edição da camiseta"
      ref={panelRef}
    >
      <div className="step-tabs" role="tablist" aria-label="Etapas">
        {STEPS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`step-${id}`}
            aria-selected={id === step}
            aria-controls="step-panel"
            onClick={() => onStepChange(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div
        ref={bodyRef}
        className="step-body"
        role="tabpanel"
        id="step-panel"
        aria-labelledby={`step-${step}`}
      >
        {step === "art" &&
          (state.kind === "art" ? (
            <>
              <Section title="Estilo">
                <OptionGroup
                  label="Coleção"
                  options={COLLECTION}
                  value={
                    COLLECTION.find(
                      ({ label }) => label === STYLES[state.style].label,
                    )?.value ?? null
                  }
                  onChange={(style) => {
                    // Ja esta nesta colecao: a epoca escolhida continua.
                    if (STYLES[style].label !== STYLES[state.style].label) {
                      generator.setStyle(style);
                    }
                  }}
                />
                {variants.length > 1 && (
                  <OptionGroup
                    label="Época"
                    options={variants}
                    value={state.style}
                    onChange={generator.setStyle}
                  />
                )}
              </Section>
              <Art generator={generator} onMessage={onMessage} />
            </>
          ) : (
            <OtherSideNotice generator={generator} />
          ))}
        {step === "text" &&
          (state.kind === "art" ? (
            <>
              <Text generator={generator} />
              <p className="hint panel-hint">
                Você também pode clicar em qualquer texto da estampa.
              </p>
            </>
          ) : state.kind === "logo" ? (
            <Section title="Logo no peito">
              <TextFields generator={generator} fields={["brand"]} />
              <p className="hint">
                O número e as cores acompanham a arte das costas.
              </p>
            </Section>
          ) : (
            <OtherSideNotice generator={generator} />
          ))}
        {step === "shirt" && (
          <ShirtStep
            generator={generator}
            warnings={warnings}
            printSize={printSize}
            onMessage={onMessage}
          />
        )}
      </div>

      <div className="panel-footer">
        <SeedField
          seed={showMainArt(state).seed}
          isDisabled={!generator.canGenerate}
          onCommit={generator.generate}
        />
        <button
          type="button"
          className="generate-btn"
          title={
            generator.canGenerate
              ? "Nova seed (G)"
              : "A arte do zero é montada por você: escolha um estilo para gerar"
          }
          disabled={!generator.canGenerate}
          onClick={() => generator.generate()}
        >
          Gerar novo
        </button>
      </div>
    </aside>
  );
}

function OtherSideNotice({ generator }: { generator: GeneratorController }) {
  const { state, showSide } = generator;
  const isFront = state.side === "front";
  return (
    <Section title={state.kind === "logo" ? "Logo no peito" : "Lado vazio"}>
      <p className="hint">
        A arte principal está {isFront ? "nas costas" : "na frente"}.
      </p>
      <button
        type="button"
        className="btn"
        onClick={() => showSide(isFront ? "back" : "front")}
      >
        {isFront ? "Ir para as costas" : "Ir para a frente"}
      </button>
    </Section>
  );
}

function ShirtStep({
  generator,
  warnings,
  printSize,
  onMessage,
}: Pick<
  EditorPanelProps,
  "generator" | "warnings" | "printSize" | "onMessage"
>) {
  const { state, patch } = generator;
  const isRaglan = state.fit === "raglan";
  const side = state.side === "front" ? "de frente" : "de costas";
  return (
    <>
      <Section title="Camiseta">
        <OptionGroup
          label="Modelo"
          options={FIT_OPTIONS}
          value={state.fit}
          onChange={(fit) => patch({ fit })}
        />
        {isRaglan ? (
          <p className="hint">Corpo branco, gola e mangas pretas.</p>
        ) : (
          <Swatches
            items={SHIRT_COLORS.map(({ id, label, hex }) => ({
              id,
              label,
              background: hex,
            }))}
            value={getShirtColor(state)}
            onChange={(id) => patch({ shirtColor: id as ShirtColorId })}
          />
        )}
        {!getMockup(state).hasFit && (
          <p className="hint">
            Ainda não há foto da {state.fit} {side}. A foto mostra o
            modelo normal.
          </p>
        )}
      </Section>
      {warnings.length > 0 && (
        <Section title="Atenção">
          <Warnings items={warnings} />
        </Section>
      )}
      <Section title="Estampa">
        <OptionGroup
          label="Onde estampar"
          options={PLACEMENT_OPTIONS}
          value={generator.placement}
          onChange={generator.setPlacement}
        />
        <PrintAreaSection generator={generator} size={printSize} />
        {state.kind !== "none" && (
          <MoreOptions>
            <Slider
              label="Escala"
              min={5}
              max={90}
              value={state.scale}
              unit="%"
              typedRange={[5, 150]}
              onChange={(scale) => patch({ scale }, "scale")}
            />
            <Slider
              label="Horizontal"
              min={-200}
              max={200}
              value={state.posX}
              typedRange={[-400, 400]}
              onChange={(posX) => patch({ posX }, "posX")}
            />
            <Slider
              label="Vertical"
              min={-200}
              max={200}
              value={state.posY}
              typedRange={[-400, 400]}
              onChange={(posY) => patch({ posY }, "posY")}
            />
            <button
              type="button"
              className="btn"
              onClick={generator.resetPosition}
            >
              Posição padrão
            </button>
          </MoreOptions>
        )}
      </Section>
      <ExportSection state={state} onMessage={onMessage} />
    </>
  );
}
