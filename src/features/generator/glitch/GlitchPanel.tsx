import { OptionGroup, Section } from "../controls";
import { TitleFontPicker } from "../FontPicker";
import { LayoutPicker } from "../LayoutPicker";
import { getFabric } from "../mockups";
import { MoreOptions, PhotoPicker, PinButton, Swatches } from "../panelParts";
import { TextFields } from "../TextFields";
import { toOptions } from "../toOptions";
import { type GeneratorController } from "../useGeneratorState";
import { WEAR_OPTIONS } from "../wearOptions";
import {
  fitFont,
  followSubject,
  getFittingLayouts,
  getGlitchPalette,
  GLITCH_FORCES,
  GLITCH_LAYOUTS,
  GLITCH_PALETTES,
  GLITCH_SUBJECTS,
  GLITCH_TONES,
  suggestGlitchCopy,
  type GlitchLayout,
  type GlitchPinKey,
} from "./design";

interface PanelProps {
  generator: GeneratorController;
  onMessage: (message: string) => void;
}

export function GlitchArt({ generator, onMessage }: PanelProps) {
  const { state } = generator;
  const { design, patch, togglePin } = generator.getStyle("glitch");
  const fabric = getFabric(state);
  const pin = (key: GlitchPinKey, name: string) => (
    <PinButton
      name={name}
      isPinned={design.pinned.includes(key)}
      onToggle={() => togglePin(key)}
    />
  );
  /** A letra escolhida pela pessoa fica; a do sorteio acompanha a composicao. */
  const withFont = (layout: GlitchLayout) =>
    design.pinned.includes("font") ? { layout } : { layout, font: fitFont(layout, design.font) };

  return (
    <>
      <Section title="Visual">
        <LayoutPicker
          state={state}
          options={GLITCH_LAYOUTS}
          value={design.layout}
          action={pin("layout", "composição")}
          onChange={(layout) => patch(withFont(layout), { pin: "layout" })}
        />
        <TitleFontPicker
          label="Letra do título"
          theme="glitch"
          value={design.font}
          action={pin("font", "letra")}
          onChange={(font) => patch({ font }, { pin: "font" })}
        />
        <Swatches
          items={GLITCH_PALETTES.map(({ id, label }) => {
            const { left, right } = getGlitchPalette(id, fabric);
            return {
              id,
              label,
              background: `linear-gradient(135deg, ${left} 50%, ${right} 50%)`,
            };
          })}
          value={design.palette}
          action={pin("palette", "cor")}
          allowCustom
          onChange={(palette, tag) => patch({ palette }, { pin: "palette", tag })}
        />
      </Section>
      <Section title="Figura">
        {!design.photoId && (
          <OptionGroup
            label="Do gerador"
            columns={3}
            options={toOptions(GLITCH_SUBJECTS)}
            value={design.subject}
            action={pin("subject", "figura")}
            onChange={(subject) =>
              patch(
                {
                  subject,
                  ...followSubject(design, subject, state.seed),
                  ...(getFittingLayouts(subject).includes(design.layout)
                    ? {}
                    : withFont(getFittingLayouts(subject)[0])),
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
        <OptionGroup
          label="Falha"
          columns={3}
          options={GLITCH_FORCES}
          value={design.force}
          onChange={(force) => patch({ force })}
        />
      </Section>
      <Section title="Acabamento">
        <OptionGroup
          label="Desgaste"
          options={WEAR_OPTIONS}
          value={design.wear}
          onChange={(wear) => patch({ wear })}
        />
        <button type="button" className="btn" onClick={generator.resetVisualState}>
          Voltar ao visual da seed
        </button>
      </Section>
    </>
  );
}

export function GlitchText({ generator }: { generator: GeneratorController }) {
  const { design, patch, togglePin } = generator.getStyle("glitch");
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
      <TextFields generator={generator} fields={["title", "verse"]} />
      <OptionGroup
        label="Sugerir frase"
        options={toOptions(GLITCH_TONES)}
        value={design.tone}
        onChange={(tone) => patch(suggestGlitchCopy(design, tone))}
      />
      <p className="hint">
        Clique de novo para ver outra. “Gerar novo” segue o tipo escolhido.
      </p>
      <MoreOptions>
        <TextFields generator={generator} fields={["brand"]} />
      </MoreOptions>
    </Section>
  );
}
