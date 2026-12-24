import { TextFields } from "../brutal/TextFields";
import { OptionGroup, Section } from "../controls";
import { MoreOptions, PinButton, Swatches } from "../panelParts";
import { type GeneratorController } from "../useGeneratorState";
import { WEAR_OPTIONS } from "../wearOptions";
import {
  TYPO_FONTS,
  TYPO_LAYOUTS,
  TYPO_PALETTES,
  type TypoPinKey,
} from "./design";

const LAYOUT_OPTIONS = TYPO_LAYOUTS.map(({ id, label }) => ({
  value: id,
  label,
}));
const FONT_OPTIONS = TYPO_FONTS.map(({ id, label }) => ({ value: id, label }));
/** O verbete precisa de minusculas largas para as silabas. */
const ENTRY_FONTS = FONT_OPTIONS.filter(
  ({ value }) => value === "serif" || value === "grotesk",
);

const SWATCHES = TYPO_PALETTES.map(({ id, label, main, accent }) => ({
  id,
  label,
  background: `linear-gradient(135deg, ${main} 50%, ${accent} 50%)`,
}));

interface PanelProps {
  generator: GeneratorController;
}

export function TypoArt({ generator }: PanelProps) {
  const { state, patchTypo, toggleTypoPin } = generator;
  const design = state.typo;
  const isEntry = design.layout === "entry";
  const pin = (key: TypoPinKey, name: string) => (
    <PinButton
      name={name}
      isPinned={design.pinned.includes(key)}
      onToggle={() => toggleTypoPin(key)}
    />
  );

  return (
    <>
      <Section title="Visual">
        <OptionGroup
          label="Composição"
          options={LAYOUT_OPTIONS}
          value={design.layout}
          action={pin("layout", "composição")}
          onChange={(layout) => patchTypo({ layout }, { pin: "layout" })}
        />
        <OptionGroup
          label="Letra"
          options={isEntry ? ENTRY_FONTS : FONT_OPTIONS}
          value={isEntry && design.font !== "serif" ? "grotesk" : design.font}
          action={pin("font", "letra")}
          onChange={(font) => patchTypo({ font }, { pin: "font" })}
        />
        <Swatches
          items={SWATCHES}
          value={design.palette}
          action={pin("palette", "cor")}
          onChange={(palette) => patchTypo({ palette }, { pin: "palette" })}
        />
      </Section>
      <Section title="Acabamento">
        <OptionGroup
          label="Desgaste"
          options={WEAR_OPTIONS}
          value={design.wear}
          onChange={(wear) => patchTypo({ wear })}
        />
        <button
          type="button"
          className="btn"
          onClick={generator.resetVisualState}
        >
          Voltar ao visual da seed
        </button>
      </Section>
    </>
  );
}

export function TypoText({ generator }: PanelProps) {
  const { state, toggleTypoPin } = generator;
  const design = state.typo;
  const isEntry = design.layout === "entry";
  return (
    <Section
      title="Texto"
      action={
        <PinButton
          name="texto"
          isPinned={design.pinned.includes("text")}
          onToggle={() => toggleTypoPin("text")}
        />
      }
    >
      <TextFields
        generator={generator}
        fields={
          isEntry ? ["words", "grammar", "definition"] : ["words", "caption"]
        }
      />
      {!isEntry && design.layout !== "quiet" && (
        <MoreOptions>
          <TextFields generator={generator} fields={["brand"]} />
        </MoreOptions>
      )}
    </Section>
  );
}
