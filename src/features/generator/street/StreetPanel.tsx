import { TextFields } from "../TextFields";
import { OptionGroup } from "../controls";
import { FigurePicker, PhotoUpload } from "../FigurePicker";
import { FontPicker, TitleFontPicker } from "../FontPicker";
import { MoreOptions, Swatches } from "../panelParts";
import { getFabric } from "../mockups";
import { toOptions } from "../toOptions";
import { LayoutPicker } from "../LayoutPicker";
import { FinishOptions, NoFigure, StylePin, SuggestOptions } from "../styleControls";
import { type MessagePanelProps, type PanelProps, type PartPanelProps } from "../stylePanel";
import { TREATMENT_OPTIONS } from "../treatmentOptions";
import {
  FIGURE_KINDS,
  FIGURES,
  getStreetTheme,
  hasFigure,
  isPrintReady,
  followFigure,
  followStreetLayout,
  getStreetLayoutOptions,
  STREET_PALETTES,
  STREET_SCRIPTS,
  STREET_TONES,
  suggestTexts,
} from "./design";

const FIGURE_PARTS = ["figure"];

export function StreetModels({ generator }: PanelProps) {
  const { design, patch } = generator.getStyle("street");
  return (
    <LayoutPicker
      state={generator.state}
      options={getStreetLayoutOptions(design)}
      value={design.layout}
      action={
        <StylePin generator={generator} style="street" pin="layout" name="composição" />
      }
      onChange={(layout) =>
        patch(followStreetLayout(design, layout), { pin: "layout" })
      }
    />
  );
}

export function StreetFigures({ generator, onMessage }: MessagePanelProps) {
  const { state } = generator;
  const { design, patch } = generator.getStyle("street");
  if (!hasFigure(design.layout)) return <NoFigure />;
  return FIGURE_KINDS.map((kind, i) => (
    <FigurePicker
      key={kind.id}
      label={kind.label}
      options={FIGURES.filter((figure) => figure.kind === kind.id)}
      value={design.photoId ? null : design.figure}
      state={state}
      parts={FIGURE_PARTS}
      preview={(figure) => {
        const { layout } = followFigure(design, figure, state.seed);
        return { figure, layout, photoId: null };
      }}
      action={
        i === 0 && (
          <StylePin generator={generator} style="street" pin="figure" name="figura" />
        )
      }
      onChange={(figure) =>
        patch(followFigure(design, figure, state.seed), { pin: "figure" })
      }
    >
      {i === 0 && <PhotoUpload generator={generator} onMessage={onMessage} />}
    </FigurePicker>
  ));
}

export function StreetPart({ generator, partId }: PartPanelProps) {
  const { design, patch } = generator.getStyle("street");
  if (partId === "hook") {
    return (
      <TitleFontPicker
        label="Letra"
        theme={getStreetTheme(design)}
        value={design.font}
        action={
          <StylePin generator={generator} style="street" pin="font" name="letra" />
        }
        onChange={(font) => patch({ font }, { pin: "font" })}
      />
    );
  }
  if (partId === "cursive") {
    return (
      <FontPicker
        label="Letra"
        options={STREET_SCRIPTS}
        value={design.script}
        onChange={(script) => patch({ script })}
      />
    );
  }
  // Gravura e pintura ja vem prontas: pontos por cima borrariam.
  const isReady = isPrintReady(design.figure) && !design.photoId;
  if (partId !== "figure" || isReady) return null;
  return (
    <OptionGroup
      label="Impressão"
      options={TREATMENT_OPTIONS}
      value={design.treatment}
      onChange={(treatment) => patch({ treatment })}
    />
  );
}

export function StreetWhole({ generator }: PanelProps) {
  const { design, patch } = generator.getStyle("street");
  const fabric = getFabric(generator.state);
  return (
    <>
      <Swatches
        items={STREET_PALETTES.map((palette) => ({
          id: palette.id,
          label: palette.label,
          background: `linear-gradient(135deg, ${palette[fabric].main} 50%, ${palette[fabric].accent} 50%)`,
        }))}
        value={design.palette}
        action={
          <StylePin generator={generator} style="street" pin="palette" name="cor" />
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

export function StreetWords({ generator }: PanelProps) {
  const { design, patch } = generator.getStyle("street");
  return (
    <>
      <TextFields generator={generator} fields={["hook", "cursive", "passage"]} />
      <SuggestOptions
        options={toOptions(STREET_TONES)}
        value={design.tone}
        onPick={(tone) => patch(suggestTexts(design, tone))}
      />
      <MoreOptions label="Textos pequenos">
        <TextFields generator={generator} fields={["brand"]} />
      </MoreOptions>
    </>
  );
}
