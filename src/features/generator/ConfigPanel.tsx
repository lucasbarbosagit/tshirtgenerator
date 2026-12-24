import { OptionGroup, Section, Slider } from "./controls";
import {
  LAYOUT_NAMES,
  type FontType,
  type GeometryType,
  type PanelBgType,
  type PresetIntensity,
} from "./types";
import { type GeneratorController } from "./useGeneratorState";

const GEOMETRIES: { value: GeometryType; label: string }[] = [
  { value: "merkaba", label: "Merkaba" },
  { value: "sriy", label: "Sri Yantra" },
];

const LAYOUTS = LAYOUT_NAMES.map((label, value) => ({ value, label }));

const FONTS: { value: FontType; label: string }[] = [
  { value: "playfair", label: "Playfair" },
  { value: "bebas", label: "Bebas" },
  { value: "cormorant", label: "Cormorant" },
];

const PANEL_BACKGROUNDS: { value: PanelBgType; label: string }[] = [
  { value: "dark", label: "Escuro" },
  { value: "alt", label: "Alternado" },
  { value: "light", label: "Claro" },
];

const INTENSITIES: { value: PresetIntensity; label: string }[] = [
  { value: "soft", label: "Suave" },
  { value: "balanced", label: "Médio" },
  { value: "aggressive", label: "Forte" },
];

export function ConfigPanel({ generator }: { generator: GeneratorController }) {
  const { state, layoutName, patch } = generator;
  const usesTitleFont = layoutName === "Griffith" || layoutName === "Bebop";

  return (
    <aside className="gen-panel left" aria-label="Configuração">
      <Section title="Composição">
        <OptionGroup
          label="Layout"
          options={LAYOUTS}
          value={state.layoutIndex}
          onChange={generator.setLayoutIndex}
        />
        <OptionGroup
          label={layoutName === "Drake" ? "Tema" : "Geometria"}
          options={GEOMETRIES}
          value={state.geometry}
          onChange={(geometry) => patch({ geometry })}
        />
        {layoutName !== "Drake" && (
          <Slider
            label="Detalhe"
            min={1}
            max={5}
            value={state.detail}
            onChange={(detail) => patch({ detail }, "detail")}
          />
        )}
        {layoutName === "Bebop" && (
          <OptionGroup
            label="Fundo dos painéis"
            columns={3}
            options={PANEL_BACKGROUNDS}
            value={state.panelBg}
            onChange={(panelBg) => patch({ panelBg })}
          />
        )}
      </Section>

      <Section title="Marca">
        <label className="field">
          <span className="field-label">Texto</span>
          <input
            type="text"
            className="uppercase"
            value={state.brand}
            maxLength={14}
            disabled={state.noBrand}
            onChange={(event) =>
              patch({ brand: event.target.value.toUpperCase() }, "brand")
            }
          />
        </label>
        <label className="check-row">
          <input
            type="checkbox"
            checked={state.noBrand}
            onChange={(event) => patch({ noBrand: event.target.checked })}
          />
          Sem marca
        </label>
        {usesTitleFont && (
          <OptionGroup
            label="Fonte"
            columns={3}
            options={FONTS}
            value={state.titleFont}
            onChange={(titleFont) => patch({ titleFont })}
          />
        )}
      </Section>

      <Section title="Estampa na camiseta">
        <Slider
          label="Escala"
          min={10}
          max={90}
          value={state.scale}
          format={(value) => `${value}%`}
          onChange={(scale) => patch({ scale }, "scale")}
        />
        <Slider
          label="Horizontal"
          min={-200}
          max={200}
          value={state.posX}
          onChange={(posX) => patch({ posX }, "posX")}
        />
        <Slider
          label="Vertical"
          min={-200}
          max={200}
          value={state.posY}
          onChange={(posY) => patch({ posY }, "posY")}
        />
      </Section>

      <Section title="Preset do layout">
        <OptionGroup
          label="Intensidade"
          columns={3}
          options={INTENSITIES}
          value={state.presetIntensity}
          onChange={(presetIntensity) => patch({ presetIntensity })}
        />
        <div className="button-row">
          <button
            type="button"
            className="btn"
            onClick={generator.applyStylePreset}
          >
            Aplicar
          </button>
          <button
            type="button"
            className="btn"
            onClick={generator.resetVisualState}
          >
            Resetar visual
          </button>
        </div>
      </Section>
    </aside>
  );
}
