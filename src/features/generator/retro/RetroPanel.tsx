import { TextFields } from "../brutal/TextFields";
import { OptionGroup, Section } from "../controls";
import { MoreOptions, PhotoPicker, PinButton, Swatches } from "../panelParts";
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

const toOptions = <T extends string>(
  items: readonly { id: T; label: string }[],
) => items.map(({ id, label }) => ({ value: id, label }));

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
  const { state, patchRetro, toggleRetroPin } = generator;
  const design = state.retro;
  const pin = (key: RetroPinKey, name: string) => (
    <PinButton
      name={name}
      isPinned={design.pinned.includes(key)}
      onToggle={() => toggleRetroPin(key)}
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
                patchRetro(
                  { scene, ...followScene(design, scene, state.seed) },
                  { pin: "scene" },
                )
              }
            />
          )}
          <PhotoPicker
            photoId={design.photoId}
            onMessage={onMessage}
            onChange={(photoId) => patchRetro({ photoId })}
          />
        </Section>
      )}
      <Section title="Visual">
        <OptionGroup
          label="Composição"
          columns={3}
          options={toOptions(RETRO_LAYOUTS)}
          value={design.layout}
          action={pin("layout", "composição")}
          onChange={(layout) => patchRetro({ layout }, { pin: "layout" })}
        />
        <Swatches
          items={SWATCHES}
          value={design.palette}
          action={pin("palette", "cor")}
          allowCustom
          onChange={(palette, tag) =>
            patchRetro({ palette }, { pin: "palette", tag })
          }
        />
        <MoreOptions>
          <OptionGroup
            label="Desgaste"
            options={WEAR_OPTIONS}
            value={design.wear}
            onChange={(wear) => patchRetro({ wear })}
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
  const { state, patchRetro, toggleRetroPin } = generator;
  const design = state.retro;
  return (
    <Section
      title="Texto"
      action={
        <PinButton
          name="texto"
          isPinned={design.pinned.includes("text")}
          onToggle={() => toggleRetroPin("text")}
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
            onToggle={() => toggleRetroPin("font")}
          />
        }
        onChange={(font) => patchRetro({ font }, { pin: "font" })}
      />
      <MoreOptions>
        <TextFields generator={generator} fields={["footnote", "brand"]} />
      </MoreOptions>
    </Section>
  );
}
