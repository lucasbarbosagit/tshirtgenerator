import { FigurePicker, PhotoUpload } from "../FigurePicker";
import { FontPicker } from "../FontPicker";
import { MoreOptions, Swatches } from "../panelParts";
import { TextFields } from "../TextFields";
import { toOptions } from "../toOptions";
import { LayoutPicker } from "../LayoutPicker";
import { FinishOptions, NoFigure, StylePin, SuggestOptions } from "../styleControls";
import { type MessagePanelProps, type PanelProps, type PartPanelProps } from "../stylePanel";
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
} from "./design";

const SWATCHES = EIGHTIES_PALETTES.map(({ id, label, fade }) => ({
  id,
  label,
  background: `linear-gradient(${fade.join(", ")})`,
}));

const SKYLINE_PARTS = ["sun", "skyline"];

export function EightiesModels({ generator }: PanelProps) {
  const { design, patch } = generator.getStyle("eighties");
  const follow = (layout: EightiesLayout) =>
    followLayout(design, layout, generator.state.seed);
  return (
    <LayoutPicker
      state={generator.state}
      options={getEightiesLayoutOptions(design.layout)}
      value={design.layout}
      action={
        <StylePin generator={generator} style="eighties" pin="layout" name="composição" />
      }
      follow={follow}
      onChange={(layout) => patch(follow(layout), { pin: "layout" })}
    />
  );
}

export function EightiesFigures({ generator, onMessage }: MessagePanelProps) {
  const { design, patch } = generator.getStyle("eighties");
  if (design.layout !== "horizon" && design.layout !== "night") return <NoFigure />;
  return (
    <>
      <FigurePicker
        label="Horizonte"
        options={SKYLINES}
        value={design.skyline}
        state={generator.state}
        parts={SKYLINE_PARTS}
        preview={(skyline) => ({ skyline })}
        action={
          <StylePin generator={generator} style="eighties" pin="skyline" name="horizonte" />
        }
        onChange={(skyline) => patch({ skyline }, { pin: "skyline" })}
      >
        <PhotoUpload
          generator={generator}
          onMessage={onMessage}
          label="Sua foto no sol"
        />
      </FigurePicker>
      {design.photoId && (
        <button type="button" className="btn" onClick={() => patch({ photoId: null })}>
          Voltar ao sol
        </button>
      )}
    </>
  );
}

export function EightiesPart({ generator, partId }: PartPanelProps) {
  const { design, patch } = generator.getStyle("eighties");
  if (partId !== "big") return null;
  return (
    <FontPicker
      label="Letra"
      options={EIGHTIES_FONTS}
      value={design.font}
      action={
        <StylePin generator={generator} style="eighties" pin="font" name="letra" />
      }
      onChange={(font) => patch({ font }, { pin: "font" })}
    />
  );
}

export function EightiesWhole({ generator }: PanelProps) {
  const { design, patch } = generator.getStyle("eighties");
  return (
    <>
      <Swatches
        items={SWATCHES}
        value={design.palette}
        action={
          <StylePin generator={generator} style="eighties" pin="palette" name="cor" />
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

export function EightiesWords({ generator }: PanelProps) {
  const { design, patch } = generator.getStyle("eighties");
  return (
    <>
      <TextFields generator={generator} fields={["big", "opener", "link"]} />
      {isPlaceCard(design.layout) && (
        <SuggestOptions
          label="Sugerir lugar"
          options={toOptions(EIGHTIES_TONES)}
          value={design.tone}
          onPick={(tone) => patch(suggestPlace(design, tone), { pin: "tone" })}
        />
      )}
      <MoreOptions label="Textos pequenos">
        <TextFields generator={generator} fields={["brand"]} />
      </MoreOptions>
    </>
  );
}
