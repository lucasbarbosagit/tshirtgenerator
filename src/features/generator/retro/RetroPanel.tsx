import { TextFields } from "../TextFields";
import { OptionGroup } from "../controls";
import { FigurePicker, PhotoUpload } from "../FigurePicker";
import { MoreOptions, Swatches } from "../panelParts";
import { toOptions } from "../toOptions";
import { LayoutPicker } from "../LayoutPicker";
import { FinishOptions, StylePin } from "../styleControls";
import { type MessagePanelProps, type PanelProps, type PartPanelProps } from "../stylePanel";
import {
  followScene,
  RETRO_FONTS,
  RETRO_LAYOUTS,
  RETRO_PALETTES,
  SCENES,
} from "./design";

const SWATCHES = RETRO_PALETTES.map(({ id, label, tones }) => ({
  id,
  label,
  background: `linear-gradient(${tones
    .map((tone, i) => `${tone} ${i * 20}% ${(i + 1) * 20}%`)
    .join(", ")})`,
}));

const SCENE_PARTS = ["scene"];

export function RetroModels({ generator }: PanelProps) {
  const { design, patch } = generator.getStyle("retro");
  return (
    <LayoutPicker
      state={generator.state}
      options={RETRO_LAYOUTS}
      value={design.layout}
      action={
        <StylePin generator={generator} style="retro" pin="layout" name="composição" />
      }
      onChange={(layout) => patch({ layout }, { pin: "layout" })}
    />
  );
}

export function RetroFigures({ generator, onMessage }: MessagePanelProps) {
  const { state } = generator;
  const { design, patch } = generator.getStyle("retro");
  return (
    <FigurePicker
      label="Paisagem"
      options={SCENES}
      value={design.photoId ? null : design.scene}
      state={state}
      parts={SCENE_PARTS}
      preview={(scene) => ({ scene, photoId: null })}
      action={
        <StylePin generator={generator} style="retro" pin="scene" name="paisagem" />
      }
      onChange={(scene) =>
        patch(
          { scene, photoId: null, ...followScene(design, scene, state.seed) },
          { pin: "scene" },
        )
      }
    >
      <PhotoUpload generator={generator} onMessage={onMessage} />
    </FigurePicker>
  );
}

export function RetroPart({ generator, partId }: PartPanelProps) {
  const { design, patch } = generator.getStyle("retro");
  if (partId !== "headline") return null;
  return (
    <OptionGroup
      label="Letra"
      columns={3}
      options={toOptions(RETRO_FONTS)}
      value={design.font}
      action={<StylePin generator={generator} style="retro" pin="font" name="letra" />}
      onChange={(font) => patch({ font }, { pin: "font" })}
    />
  );
}

export function RetroWhole({ generator }: PanelProps) {
  const { design, patch } = generator.getStyle("retro");
  return (
    <>
      <Swatches
        items={SWATCHES}
        value={design.palette}
        action={
          <StylePin generator={generator} style="retro" pin="palette" name="cor" />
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

export function RetroWords({ generator }: PanelProps) {
  return (
    <>
      <TextFields generator={generator} fields={["headline", "tagline"]} />
      <MoreOptions label="Textos pequenos">
        <TextFields generator={generator} fields={["footnote", "brand"]} />
      </MoreOptions>
    </>
  );
}
