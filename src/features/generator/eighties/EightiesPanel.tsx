import { OptionGroup, Section } from "../controls";
import { FontPicker } from "../FontPicker";
import { MoreOptions, PhotoPicker, PinButton, Swatches } from "../panelParts";
import { TextFields } from "../TextFields";
import { toOptions } from "../toOptions";
import { LayoutPicker } from "../LayoutPicker";
import { type GeneratorController } from "../useGeneratorState";
import { WEAR_OPTIONS } from "../wearOptions";
import {
  EIGHTIES_FONTS,
  EIGHTIES_PALETTES,
  EIGHTIES_TONES,
  followLayout,
  getEightiesLayoutOptions,
  isPlaceCard,
  SKYLINES,
  suggestPlace,
  type EightiesLayout,
  type EightiesPinKey,
} from "./design";

const SWATCHES = EIGHTIES_PALETTES.map(({ id, label, fade }) => ({
  id,
  label,
  background: `linear-gradient(${fade.join(", ")})`,
}));

interface PanelProps {
  generator: GeneratorController;
}

export function EightiesArt({
  generator,
  onMessage,
}: PanelProps & { onMessage: (message: string) => void }) {
  const { design, patch, togglePin } = generator.getStyle("eighties");
  const pin = (key: EightiesPinKey, name: string) => (
    <PinButton
      name={name}
      isPinned={design.pinned.includes(key)}
      onToggle={() => togglePin(key)}
    />
  );

  const follow = (layout: EightiesLayout) =>
    followLayout(design, layout, generator.state.seed);

  return (
    <>
      <Section title="Visual">
        <LayoutPicker
          state={generator.state}
          options={getEightiesLayoutOptions(design.layout)}
          value={design.layout}
          action={pin("layout", "composição")}
          follow={follow}
          onChange={(layout) => patch(follow(layout), { pin: "layout" })}
        />
        <FontPicker
          label="Letra da palavra grande"
          options={EIGHTIES_FONTS}
          value={design.font}
          action={pin("font", "letra")}
          onChange={(font) => patch({ font }, { pin: "font" })}
        />
        <Swatches
          items={SWATCHES}
          value={design.palette}
          action={pin("palette", "cor")}
          allowCustom
          onChange={(palette, tag) => patch({ palette }, { pin: "palette", tag })}
        />
      </Section>
      {(design.layout === "horizon" || design.layout === "night") && (
        <Section title="Horizonte">
          <OptionGroup
            label="Desenho"
            options={toOptions(SKYLINES)}
            value={design.skyline}
            action={pin("skyline", "desenho")}
            onChange={(skyline) => patch({ skyline }, { pin: "skyline" })}
          />
          {design.layout === "horizon" && (
            <>
              <PhotoPicker
                photoId={design.photoId}
                onMessage={onMessage}
                onChange={(photoId) => patch({ photoId })}
              />
              <p className="hint">A foto entra no lugar do sol.</p>
            </>
          )}
        </Section>
      )}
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

export function EightiesText({ generator }: PanelProps) {
  const { design, patch, togglePin } = generator.getStyle("eighties");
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
      <TextFields generator={generator} fields={["big", "opener", "link"]} />
      {isPlaceCard(design.layout) && (
        <>
          <OptionGroup
            label="Sugerir lugar"
            options={toOptions(EIGHTIES_TONES)}
            value={design.tone}
            onChange={(tone) => patch(suggestPlace(design, tone), { pin: "tone" })}
          />
          <p className="hint">
            Clique de novo para ver outro. “Gerar novo” segue o tipo escolhido.
          </p>
        </>
      )}
      <MoreOptions>
        <TextFields generator={generator} fields={["brand"]} />
      </MoreOptions>
    </Section>
  );
}
