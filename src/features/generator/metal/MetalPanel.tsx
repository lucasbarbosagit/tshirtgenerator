import { TextFields } from "../brutal/TextFields";
import { OptionGroup, Section } from "../controls";
import { MoreOptions, PhotoPicker, PinButton, Swatches } from "../panelParts";
import { type GeneratorController } from "../useGeneratorState";
import { WEAR_OPTIONS } from "../wearOptions";
import {
  followSubject,
  LOGO_FILLS,
  METAL_LAYOUTS,
  METAL_PALETTES,
  SIGILS,
  SUBJECTS,
  type MetalPinKey,
} from "./design";

const toOptions = <T extends string>(
  items: readonly { id: T; label: string }[],
) => items.map(({ id, label }) => ({ value: id, label }));

const SWATCHES = METAL_PALETTES.map(({ id, label, logo, bone }) => ({
  id,
  label,
  background: `linear-gradient(135deg, ${logo} 50%, ${bone} 50%)`,
}));

const THORNS = [
  { value: 1, label: "Poucos" },
  { value: 2, label: "Médio" },
  { value: 3, label: "Extremo" },
];

interface PanelProps {
  generator: GeneratorController;
  onMessage: (message: string) => void;
}

export function MetalArt({ generator, onMessage }: PanelProps) {
  const { state, patchMetal, toggleMetalPin } = generator;
  const design = state.metal;
  const hasSubject = design.layout !== "logo";
  const pin = (key: MetalPinKey, name: string) => (
    <PinButton
      name={name}
      isPinned={design.pinned.includes(key)}
      onToggle={() => toggleMetalPin(key)}
    />
  );

  return (
    <>
      <Section title="Visual">
        <OptionGroup
          label="Composição"
          options={toOptions(METAL_LAYOUTS)}
          value={design.layout}
          action={pin("layout", "composição")}
          onChange={(layout) => patchMetal({ layout }, { pin: "layout" })}
        />
        <Swatches
          items={SWATCHES}
          value={design.palette}
          action={pin("palette", "cor")}
          allowCustom
          onChange={(palette, tag) =>
            patchMetal({ palette }, { pin: "palette", tag })
          }
        />
      </Section>
      {hasSubject && (
        <Section title="Desenho">
          {!design.photoId && (
            <OptionGroup
              label="Do gerador"
              columns={3}
              options={toOptions(SUBJECTS)}
              value={design.subject}
              action={pin("subject", "desenho")}
              onChange={(subject) =>
                patchMetal(
                  { subject, ...followSubject(design, subject, state.seed) },
                  { pin: "subject" },
                )
              }
            />
          )}
          <PhotoPicker
            photoId={design.photoId}
            onMessage={onMessage}
            onChange={(photoId) => patchMetal({ photoId })}
          />
          <OptionGroup
            label="Símbolo"
            columns={3}
            options={toOptions(SIGILS)}
            value={design.sigil}
            action={pin("sigil", "símbolo")}
            onChange={(sigil) => patchMetal({ sigil }, { pin: "sigil" })}
          />
          {design.layout !== "tour" && (
            <label className="check-row">
              <input
                type="checkbox"
                checked={design.wings}
                onChange={(event) =>
                  patchMetal({ wings: event.target.checked })
                }
              />
              Asas de morcego
            </label>
          )}
        </Section>
      )}
      <Section title="Acabamento">
        <OptionGroup
          label="Desgaste"
          options={WEAR_OPTIONS}
          value={design.wear}
          onChange={(wear) => patchMetal({ wear })}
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

export function MetalText({ generator }: { generator: GeneratorController }) {
  const { state, patchMetal, toggleMetalPin } = generator;
  const design = state.metal;
  return (
    <Section
      title="Texto"
      action={
        <PinButton
          name="texto"
          isPinned={design.pinned.includes("text")}
          onToggle={() => toggleMetalPin("text")}
        />
      }
    >
      <TextFields
        generator={generator}
        fields={
          design.layout === "tour"
            ? ["band", "verse", "dates"]
            : ["band", "verse"]
        }
      />
      <OptionGroup
        label="Espinhos"
        columns={3}
        options={THORNS}
        value={design.thorns}
        onChange={(thorns) => patchMetal({ thorns })}
      />
      <OptionGroup
        label="Letreiro"
        options={toOptions(LOGO_FILLS)}
        value={design.fill}
        onChange={(fill) => patchMetal({ fill })}
      />
      <MoreOptions>
        <TextFields generator={generator} fields={["brand"]} />
      </MoreOptions>
    </Section>
  );
}
