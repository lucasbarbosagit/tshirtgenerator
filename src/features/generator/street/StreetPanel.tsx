import { TextFields } from "../brutal/TextFields";
import { OptionGroup, Section } from "../controls";
import { MoreOptions, PhotoPicker, PinButton, Swatches } from "../panelParts";
import { getFabric } from "../mockups";
import { type GeneratorController } from "../useGeneratorState";
import { WEAR_OPTIONS } from "../wearOptions";
import {
  FIGURES,
  followFigure,
  STREET_FONTS,
  STREET_LAYOUTS,
  STREET_PALETTES,
  type StreetPinKey,
} from "./design";

const toOptions = <T extends string>(
  items: readonly { id: T; label: string }[],
) => items.map(({ id, label }) => ({ value: id, label }));

const LAYOUT_OPTIONS = toOptions(STREET_LAYOUTS);
const FONT_OPTIONS = toOptions(STREET_FONTS);
const FIGURE_OPTIONS = toOptions(FIGURES);

interface PanelProps {
  generator: GeneratorController;
}

export function StreetArt({
  generator,
  onMessage,
}: PanelProps & { onMessage: (message: string) => void }) {
  const { state, patchStreet, toggleStreetPin } = generator;
  const design = state.street;
  const fabric = getFabric(state);
  const hasFigure = design.layout === "figure" || design.layout === "arch";
  const pin = (key: StreetPinKey, name: string) => (
    <PinButton
      name={name}
      isPinned={design.pinned.includes(key)}
      onToggle={() => toggleStreetPin(key)}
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
          onChange={(layout) => patchStreet({ layout }, { pin: "layout" })}
        />
        <OptionGroup
          label="Letra"
          options={FONT_OPTIONS}
          value={design.font}
          action={pin("font", "letra")}
          onChange={(font) => patchStreet({ font }, { pin: "font" })}
        />
        <Swatches
          items={STREET_PALETTES.map((palette) => ({
            id: palette.id,
            label: palette.label,
            background: `linear-gradient(135deg, ${palette[fabric].main} 50%, ${palette[fabric].accent} 50%)`,
          }))}
          value={design.palette}
          action={pin("palette", "cor")}
          onChange={(palette) => patchStreet({ palette }, { pin: "palette" })}
        />
      </Section>
      {hasFigure && (
        <Section title="Figura">
          <OptionGroup
            label="Imagem"
            options={FIGURE_OPTIONS}
            value={design.photoId ? null : design.figure}
            action={pin("figure", "figura")}
            onChange={(figure) =>
              patchStreet(followFigure(design, figure, state.seed), {
                pin: "figure",
              })
            }
          />
          <PhotoPicker
            photoId={design.photoId}
            onChange={(photoId) => patchStreet({ photoId })}
            onMessage={onMessage}
          />
        </Section>
      )}
      <Section title="Acabamento">
        <OptionGroup
          label="Desgaste"
          options={WEAR_OPTIONS}
          value={design.wear}
          onChange={(wear) => patchStreet({ wear })}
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

export function StreetText({ generator }: PanelProps) {
  const { state, toggleStreetPin } = generator;
  return (
    <Section
      title="Texto"
      action={
        <PinButton
          name="texto"
          isPinned={state.street.pinned.includes("text")}
          onToggle={() => toggleStreetPin("text")}
        />
      }
    >
      <TextFields
        generator={generator}
        fields={["hook", "cursive", "passage"]}
      />
      <MoreOptions>
        <TextFields generator={generator} fields={["brand"]} />
      </MoreOptions>
    </Section>
  );
}
