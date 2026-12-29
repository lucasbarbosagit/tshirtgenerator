import { TextFields } from "../TextFields";
import { OptionGroup, Section } from "../controls";
import { TitleFontPicker } from "../FontPicker";
import { MoreOptions, PhotoPicker, PinButton, Swatches } from "../panelParts";
import { getFabric } from "../mockups";
import { toOptions } from "../toOptions";
import { LayoutPicker } from "../LayoutPicker";
import { type GeneratorController } from "../useGeneratorState";
import { WEAR_OPTIONS } from "../wearOptions";
import {
  followSubject,
  getMetalPalette,
  getFittingMetalLayouts,
  hasFillChoice,
  hasSigil,
  hasWings,
  LOGO_FILLS,
  getMetalLayoutOptions,
  METAL_PALETTES,
  METAL_TONES,
  SIGILS,
  SUBJECTS,
  suggestMetalCopy,
  type MetalPinKey,
} from "./design";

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
  const { state } = generator;
  const { design, patch, togglePin } = generator.getStyle("metal");
  const fabric = getFabric(generator.state);
  const hasSubject = design.layout !== "logo";
  const pin = (key: MetalPinKey, name: string) => (
    <PinButton
      name={name}
      isPinned={design.pinned.includes(key)}
      onToggle={() => togglePin(key)}
    />
  );

  return (
    <>
      <Section title="Visual">
        <LayoutPicker
          state={generator.state}
          options={getMetalLayoutOptions(design)}
          value={design.layout}
          action={pin("layout", "composição")}
          onChange={(layout) => patch({ layout }, { pin: "layout" })}
        />
        <TitleFontPicker
          label="Letra do letreiro"
          theme="gothic"
          value={design.font}
          action={pin("font", "letra")}
          onChange={(font) => patch({ font }, { pin: "font" })}
        />
        <Swatches
          items={METAL_PALETTES.map(({ id, label }) => {
            const { logo, bone } = getMetalPalette(id, fabric);
            return {
              id,
              label,
              background: `linear-gradient(135deg, ${logo} 50%, ${bone} 50%)`,
            };
          })}
          value={design.palette}
          action={pin("palette", "cor")}
          allowCustom
          onChange={(palette, tag) =>
            patch({ palette }, { pin: "palette", tag })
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
                patch(
                  {
                    subject,
                    ...followSubject(design, subject, state.seed),
                    ...(getFittingMetalLayouts(subject).includes(design.layout)
                      ? {}
                      : { layout: getFittingMetalLayouts(subject)[0] }),
                  },
                  { pin: "subject" },
                )
              }
            />
          )}
          <PhotoPicker
            photoId={design.photoId}
            onMessage={onMessage}
            onChange={(photoId) => patch({ photoId })}
          />
          {hasSigil(design) && (
            <OptionGroup
              label="Símbolo"
              columns={3}
              options={toOptions(SIGILS)}
              value={design.sigil}
              action={pin("sigil", "símbolo")}
              onChange={(sigil) => patch({ sigil }, { pin: "sigil" })}
            />
          )}
          {hasWings(design) && (
            <label className="check-row">
              <input
                type="checkbox"
                checked={design.wings}
                onChange={(event) =>
                  patch({ wings: event.target.checked })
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

export function MetalText({ generator }: { generator: GeneratorController }) {
  const { design, patch, togglePin } = generator.getStyle("metal");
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
      <TextFields generator={generator} fields={["band", "verse"]} />
      <OptionGroup
        label="Sugerir frase"
        columns={3}
        options={toOptions(METAL_TONES)}
        value={design.tone}
        onChange={(tone) => patch(suggestMetalCopy(design, tone))}
      />
      <p className="hint">
        Clique de novo para ver outra. “Gerar novo” segue o tipo escolhido.
      </p>
      {design.font === "thorns" && (
        <OptionGroup
          label="Espinhos"
          columns={3}
          options={THORNS}
          value={design.thorns}
          onChange={(thorns) => patch({ thorns })}
        />
      )}
      {hasFillChoice(design) && (
        <OptionGroup
          label="Letreiro"
          options={toOptions(LOGO_FILLS)}
          value={design.fill}
          onChange={(fill) => patch({ fill })}
        />
      )}
      <MoreOptions>
        <TextFields generator={generator} fields={["brand"]} />
      </MoreOptions>
    </Section>
  );
}
