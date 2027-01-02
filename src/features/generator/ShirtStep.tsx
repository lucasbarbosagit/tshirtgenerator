import { OptionGroup, Section, Slider } from "./controls";
import { getMockup, getShirtColor } from "./mockups";
import { MoreOptions, Swatches } from "./panelParts";
import { PLACEMENTS } from "./presets";
import { PrintAreaSection } from "./PrintAreaSection";
import { type PrintSize } from "./printSize";
import { SHIRT_COLORS, SHIRT_FITS, type ShirtColorId } from "./shirtColors";
import { type PanelProps } from "./stylePanel";

const PLACEMENT_OPTIONS = PLACEMENTS.map(({ id, label }) => ({
  value: id,
  label,
}));

const FIT_OPTIONS = SHIRT_FITS.map(({ id, label }) => ({ value: id, label }));

/** Modelo, cor e lugar da estampa. */
export function ShirtStep({
  generator,
  printSize,
}: PanelProps & { printSize: PrintSize | null }) {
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
      <Section title="Estampa">
        <OptionGroup
          label="Onde estampar"
          options={PLACEMENT_OPTIONS}
          value={generator.placement}
          onChange={generator.setPlacement}
        />
        <PrintAreaSection generator={generator} size={printSize} />
        {state.kind !== "none" && (
          <MoreOptions label="Posição exata">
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
    </>
  );
}
