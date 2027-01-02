import { OptionGroup } from "../controls";
import { FigurePicker, PhotoUpload } from "../FigurePicker";
import { TitleFontPicker } from "../FontPicker";
import { LayoutPicker } from "../LayoutPicker";
import { getFabric } from "../mockups";
import { MoreOptions, Swatches } from "../panelParts";
import { FinishOptions, StylePin, SuggestOptions } from "../styleControls";
import { type MessagePanelProps, type PanelProps, type PartPanelProps } from "../stylePanel";
import { TextFields } from "../TextFields";
import { toOptions } from "../toOptions";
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
  type GlitchDesign,
  type GlitchLayout,
  type GlitchSubject,
} from "./design";

const FIGURE_PARTS = ["subject"];

/** A letra escolhida pela pessoa fica; a do sorteio acompanha a composicao. */
const withFont = (design: GlitchDesign, layout: GlitchLayout) =>
  design.pinned.includes("font")
    ? { layout }
    : { layout, font: fitFont(layout, design.font) };

export function GlitchModels({ generator }: PanelProps) {
  const { design, patch } = generator.getStyle("glitch");
  return (
    <LayoutPicker
      state={generator.state}
      options={GLITCH_LAYOUTS}
      value={design.layout}
      action={
        <StylePin generator={generator} style="glitch" pin="layout" name="composição" />
      }
      onChange={(layout) => patch(withFont(design, layout), { pin: "layout" })}
    />
  );
}

export function GlitchFigures({ generator, onMessage }: MessagePanelProps) {
  const { state } = generator;
  const { design, patch } = generator.getStyle("glitch");

  /** Nem toda figura cabe em toda composicao. */
  const fitLayout = (subject: GlitchSubject) => {
    const fitting = getFittingLayouts(subject);
    return fitting.includes(design.layout) ? {} : withFont(design, fitting[0]);
  };

  return (
    <FigurePicker
      label="Deste estilo"
      options={GLITCH_SUBJECTS}
      value={design.photoId ? null : design.subject}
      state={state}
      parts={FIGURE_PARTS}
      preview={(subject) => ({ subject, photoId: null, ...fitLayout(subject) })}
      action={
        <StylePin generator={generator} style="glitch" pin="subject" name="figura" />
      }
      onChange={(subject) =>
        patch(
          {
            subject,
            photoId: null,
            ...followSubject(design, subject, state.seed),
            ...fitLayout(subject),
          },
          { pin: "subject" },
        )
      }
    >
      <PhotoUpload generator={generator} onMessage={onMessage} />
    </FigurePicker>
  );
}

export function GlitchPart({ generator, partId }: PartPanelProps) {
  const { design, patch } = generator.getStyle("glitch");
  if (partId !== "title" && partId !== "subject") return null;
  return (
    <>
      {partId === "title" && (
        <TitleFontPicker
          label="Letra"
          theme="glitch"
          value={design.font}
          action={
            <StylePin generator={generator} style="glitch" pin="font" name="letra" />
          }
          onChange={(font) => patch({ font }, { pin: "font" })}
        />
      )}
      <OptionGroup
        label="Falha, no título e na figura"
        columns={3}
        options={GLITCH_FORCES}
        value={design.force}
        onChange={(force) => patch({ force })}
      />
    </>
  );
}

export function GlitchWhole({ generator }: PanelProps) {
  const { design, patch } = generator.getStyle("glitch");
  const fabric = getFabric(generator.state);
  return (
    <>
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
        action={
          <StylePin generator={generator} style="glitch" pin="palette" name="cor" />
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

export function GlitchWords({ generator }: PanelProps) {
  const { design, patch } = generator.getStyle("glitch");
  return (
    <>
      <TextFields generator={generator} fields={["title", "verse"]} />
      <SuggestOptions
        options={toOptions(GLITCH_TONES)}
        value={design.tone}
        onPick={(tone) => patch(suggestGlitchCopy(design, tone))}
      />
      <MoreOptions label="Textos pequenos">
        <TextFields generator={generator} fields={["brand"]} />
      </MoreOptions>
    </>
  );
}
