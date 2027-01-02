import { TextFields } from "../TextFields";
import { OptionGroup } from "../controls";
import { FigurePicker, PhotoUpload } from "../FigurePicker";
import { TitleFontPicker } from "../FontPicker";
import { MoreOptions, Swatches } from "../panelParts";
import { getFabric } from "../mockups";
import { toOptions } from "../toOptions";
import { LayoutPicker } from "../LayoutPicker";
import { FinishOptions, NoFigure, StylePin, SuggestOptions } from "../styleControls";
import { type MessagePanelProps, type PanelProps, type PartPanelProps } from "../stylePanel";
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
  type SubjectId,
} from "./design";

const THORNS = [
  { value: 1, label: "Poucos" },
  { value: 2, label: "Médio" },
  { value: 3, label: "Extremo" },
];

const SUBJECT_PARTS = ["subject"];
const SIGIL_PARTS = ["sigil"];

export function MetalModels({ generator }: PanelProps) {
  const { design, patch } = generator.getStyle("metal");
  return (
    <LayoutPicker
      state={generator.state}
      options={getMetalLayoutOptions(design)}
      value={design.layout}
      action={
        <StylePin generator={generator} style="metal" pin="layout" name="composição" />
      }
      onChange={(layout) => patch({ layout }, { pin: "layout" })}
    />
  );
}

export function MetalFigures({ generator, onMessage }: MessagePanelProps) {
  const { state } = generator;
  const { design, patch } = generator.getStyle("metal");
  if (design.layout === "logo") return <NoFigure />;

  /** Nem toda figura cabe em toda composicao. */
  const fitLayout = (subject: SubjectId) => {
    const fitting = getFittingMetalLayouts(subject);
    return fitting.includes(design.layout) ? {} : { layout: fitting[0] };
  };

  return (
    <>
      <FigurePicker
        label="Deste estilo"
        options={SUBJECTS}
        value={design.photoId ? null : design.subject}
        state={state}
        parts={SUBJECT_PARTS}
        preview={(subject) => ({ subject, photoId: null, ...fitLayout(subject) })}
        action={
          <StylePin generator={generator} style="metal" pin="subject" name="figura" />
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
      {hasWings(design) && (
        <label className="check-row">
          <input
            type="checkbox"
            checked={design.wings}
            onChange={(event) => patch({ wings: event.target.checked })}
          />
          Asas de morcego
        </label>
      )}
      {hasSigil(design) && (
        <FigurePicker
          label="Símbolo atrás da figura"
          options={SIGILS}
          value={design.sigil}
          state={state}
          parts={SIGIL_PARTS}
          preview={(sigil) => ({ sigil })}
          action={
            <StylePin generator={generator} style="metal" pin="sigil" name="símbolo" />
          }
          onChange={(sigil) => patch({ sigil }, { pin: "sigil" })}
        />
      )}
    </>
  );
}

export function MetalPart({ generator, partId }: PartPanelProps) {
  const { design, patch } = generator.getStyle("metal");
  if (partId !== "band") return null;
  return (
    <>
      <TitleFontPicker
        label="Letra"
        theme="gothic"
        value={design.font}
        action={
          <StylePin generator={generator} style="metal" pin="font" name="letra" />
        }
        onChange={(font) => patch({ font }, { pin: "font" })}
      />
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
          label="Preenchimento"
          options={toOptions(LOGO_FILLS)}
          value={design.fill}
          onChange={(fill) => patch({ fill })}
        />
      )}
    </>
  );
}

export function MetalWhole({ generator }: PanelProps) {
  const { design, patch } = generator.getStyle("metal");
  const fabric = getFabric(generator.state);
  return (
    <>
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
        action={
          <StylePin generator={generator} style="metal" pin="palette" name="cor" />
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

export function MetalWords({ generator }: PanelProps) {
  const { design, patch } = generator.getStyle("metal");
  return (
    <>
      <TextFields generator={generator} fields={["band", "verse"]} />
      <SuggestOptions
        options={toOptions(METAL_TONES)}
        value={design.tone}
        onPick={(tone) => patch(suggestMetalCopy(design, tone))}
      />
      <MoreOptions label="Textos pequenos">
        <TextFields generator={generator} fields={["brand"]} />
      </MoreOptions>
    </>
  );
}
