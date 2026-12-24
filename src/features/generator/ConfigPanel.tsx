import { BootlegPanel } from "./bootleg/BootlegPanel";
import { BrutalPanel } from "./brutal/BrutalPanel";
import { TextFields } from "./brutal/TextFields";
import { OptionGroup, Section, Slider } from "./controls";
import { PLACEMENTS } from "./presets";
import { type StyleId } from "./types";
import { type GeneratorController } from "./useGeneratorState";

const STYLES: { value: StyleId; label: string }[] = [
  { value: "brutal", label: "Neo-brutalism" },
  { value: "bootleg", label: "Bootleg" },
];

const PLACEMENT_OPTIONS = PLACEMENTS.map(({ id, label }) => ({
  value: id,
  label,
}));

interface ConfigPanelProps {
  generator: GeneratorController;
  onMessage: (message: string) => void;
}

export function ConfigPanel({ generator, onMessage }: ConfigPanelProps) {
  const { state, patch } = generator;

  return (
    <aside className="gen-panel left" aria-label="Configuração">
      <Section title="Camiseta">
        <OptionGroup
          label="Onde estampar"
          options={PLACEMENT_OPTIONS}
          value={generator.placement}
          onChange={generator.setPlacement}
        />
      </Section>

      {state.kind === "art" && (
        <>
          <Section title="Estilo">
            <OptionGroup
              label="Coleção"
              options={STYLES}
              value={state.style}
              onChange={generator.setStyle}
            />
          </Section>
          {state.style === "bootleg" ? (
            <BootlegPanel generator={generator} onMessage={onMessage} />
          ) : (
            <BrutalPanel generator={generator} onMessage={onMessage} />
          )}
        </>
      )}

      {state.kind === "logo" && (
        <Section title="Logo no peito">
          <TextFields generator={generator} fields={["brand"]} />
          <p className="hint">
            O número e as cores acompanham a arte das costas.
          </p>
        </Section>
      )}

      {state.kind === "none" ? (
        <Section title="Lado vazio">
          <p className="hint">
            Este lado sai sem estampa. Para usar, mude “Onde estampar”.
          </p>
        </Section>
      ) : (
        <Section
          title="Posição"
          action={
            <button
              type="button"
              className="link-btn"
              onClick={generator.resetPosition}
            >
              Padrão
            </button>
          }
        >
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
        </Section>
      )}
    </aside>
  );
}
