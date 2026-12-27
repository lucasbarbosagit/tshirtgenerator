import { TextFields } from "../TextFields";
import { OptionGroup, Section } from "../controls";
import { MoreOptions, PhotoPicker, PinButton, Swatches } from "../panelParts";
import { toOptions } from "../toOptions";
import { LayoutPicker } from "../LayoutPicker";
import { type GeneratorController } from "../useGeneratorState";
import { WEAR_OPTIONS } from "../wearOptions";
import {
  followScene,
  RETRO_FONTS,
  RETRO_LAYOUTS,
  RETRO_PALETTES,
  SCENES,
  type RetroPinKey,
} from "./design";

const SWATCHES = RETRO_PALETTES.map(({ id, label, tones }) => ({
  id,
  label,
  background: `linear-gradient(${tones
    .map((tone, i) => `${tone} ${i * 20}% ${(i + 1) * 20}%`)
    .join(", ")})`,
}));

interface PanelProps {
  generator: GeneratorController;
  onMessage: (message: string) => void;
}

export function RetroArt({ generator, onMessage }: PanelProps) {
  const { state } = generator;
  const { design, patch, togglePin } = generator.getStyle("retro");
  const pin = (key: RetroPinKey, name: string) => (
    <PinButton
      name={name}
      isPinned={design.pinned.includes(key)}
      onToggle={() => togglePin(key)}
    />
  );

  return (
    <>
      {design.layout !== "stack" && (
        <Section title="Paisagem">
          {!design.photoId && (
            <OptionGroup
              label="Cena"
              columns={3}
              options={toOptions(SCENES)}
              value={design.scene}
              action={pin("scene", "paisagem")}
              onChange={(scene) =>
                patch(
                  { scene, ...followScene(design, scene, state.seed) },
                  { pin: "scene" },
                )
              }
            />
          )}
          <PhotoPicker
            photoId={design.photoId}
            onMessage={onMessage}
            onChange={(photoId) => patch({ photoId })}
          />
        </Section>
      )}
      <Section title="Visual">
        <LayoutPicker
          state={generator.state}
          options={RETRO_LAYOUTS}
          value={design.layout}
          action={pin("layout", "composição")}
          onChange={(layout) => patch({ layout }, { pin: "layout" })}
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
        <MoreOptions>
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
        </MoreOptions>
      </Section>
    </>
  );
}

export function RetroText({ generator }: { generator: GeneratorController }) {
  const { design, patch, togglePin } = generator.getStyle("retro");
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
      <TextFields generator={generator} fields={["headline", "tagline"]} />
      <OptionGroup
        label="Fonte"
        columns={3}
        options={toOptions(RETRO_FONTS)}
        value={design.font}
        action={
          <PinButton
            name="fonte"
            isPinned={design.pinned.includes("font")}
            onToggle={() => togglePin("font")}
          />
        }
        onChange={(font) => patch({ font }, { pin: "font" })}
      />
      <MoreOptions>
        <TextFields generator={generator} fields={["footnote", "brand"]} />
      </MoreOptions>
    </Section>
  );
}
