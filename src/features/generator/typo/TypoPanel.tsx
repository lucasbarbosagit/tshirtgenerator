import { TextFields } from "../TextFields";
import { FontPicker } from "../FontPicker";
import { MoreOptions, Swatches } from "../panelParts";
import { LayoutPicker } from "../LayoutPicker";
import { FinishOptions, StylePin } from "../styleControls";
import { type PanelProps, type PartPanelProps } from "../stylePanel";
import { TYPO_FONTS, TYPO_LAYOUTS, TYPO_PALETTES } from "./design";

/** O verbete precisa de minusculas largas para as silabas. */
const ENTRY_FONTS = TYPO_FONTS.filter(
  ({ id }) => id === "serif" || id === "grotesk",
);

const SWATCHES = TYPO_PALETTES.map(({ id, label, main, accent }) => ({
  id,
  label,
  background: `linear-gradient(135deg, ${main} 50%, ${accent} 50%)`,
}));

export function TypoModels({ generator }: PanelProps) {
  const { design, patch } = generator.getStyle("typo");
  return (
    <LayoutPicker
      state={generator.state}
      options={TYPO_LAYOUTS}
      value={design.layout}
      action={
        <StylePin generator={generator} style="typo" pin="layout" name="composição" />
      }
      onChange={(layout) => patch({ layout }, { pin: "layout" })}
    />
  );
}

export function TypoPart({ generator, partId }: PartPanelProps) {
  const { design, patch } = generator.getStyle("typo");
  if (partId !== "words") return null;
  const isEntry = design.layout === "entry";
  return (
    <FontPicker
      label="Letra"
      options={isEntry ? ENTRY_FONTS : TYPO_FONTS}
      value={isEntry && design.font !== "serif" ? "grotesk" : design.font}
      action={<StylePin generator={generator} style="typo" pin="font" name="letra" />}
      onChange={(font) => patch({ font }, { pin: "font" })}
    />
  );
}

export function TypoWhole({ generator }: PanelProps) {
  const { design, patch } = generator.getStyle("typo");
  return (
    <>
      <Swatches
        items={SWATCHES}
        value={design.palette}
        action={
          <StylePin generator={generator} style="typo" pin="palette" name="cor" />
        }
        allowCustom
        onChange={(palette, tag) => patch({ palette }, { pin: "palette", tag })}
      />
      <FinishOptions
        generator={generator}
        wear={design.wear}
        onWearChange={(wear) => patch({ wear })}
      />
    </>
  );
}

export function TypoWords({ generator }: PanelProps) {
  const { design } = generator.getStyle("typo");
  const isEntry = design.layout === "entry";
  return (
    <>
      <TextFields
        generator={generator}
        fields={
          isEntry ? ["words", "grammar", "definition"] : ["words", "caption"]
        }
      />
      {!isEntry && design.layout !== "quiet" && (
        <MoreOptions label="Textos pequenos">
          <TextFields generator={generator} fields={["brand"]} />
        </MoreOptions>
      )}
    </>
  );
}
