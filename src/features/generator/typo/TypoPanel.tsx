import { TextFields } from "../TextFields";
import { OptionGroup, Section } from "../controls";
import { FontPicker } from "../FontPicker";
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
/** O verbete precisa de minusculas largas para as silabas. */
const ENTRY_FONTS = TYPO_FONTS.filter(
  ({ id }) => id === "serif" || id === "grotesk",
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
  const { design, patch, togglePin } = generator.getStyle("typo");
  const isEntry = design.layout === "entry";
  const pin = (key: TypoPinKey, name: string) => (
    <PinButton
      name={name}
      isPinned={design.pinned.includes(key)}
      onToggle={() => togglePin(key)}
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
          onChange={(layout) => patch({ layout }, { pin: "layout" })}
        />
        <FontPicker
          label="Letra"
          options={isEntry ? ENTRY_FONTS : TYPO_FONTS}
          value={isEntry && design.font !== "serif" ? "grotesk" : design.font}
          action={pin("font", "letra")}
          onChange={(font) => patch({ font }, { pin: "font" })}
        />
        <Swatches
          items={SWATCHES}
          value={design.palette}
          action={pin("palette", "cor")}
          allowCustom
          onChange={(palette, tag) =>
            patch({ palette }, { pin: "palette", tag })
          }
        />
      </Section>
      <Section title="Acabamento">
        <OptionGroup
          label="Desgaste"
          options={WEAR_OPTIONS}
          value={design.wear}
          onChange={(wear) => patch({ wear })}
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
  const { design, togglePin } = generator.getStyle("typo");
  const isEntry = design.layout === "entry";
  return (
    <Section
      title="Texto"
      action={
        <PinButton
          name="texto"
          isPinned={design.pinned.includes("text")}
          onToggle={() => togglePin("text")}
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
