import { TextFields } from "../TextFields";
import { OptionGroup, Section } from "../controls";
import { FontPicker, TitleFontPicker } from "../FontPicker";
import { MoreOptions, PhotoPicker, PinButton, Swatches } from "../panelParts";
import { getFabric } from "../mockups";
import { toOptions } from "../toOptions";
import { LayoutPicker } from "../LayoutPicker";
import { type GeneratorController } from "../useGeneratorState";
import { TREATMENT_OPTIONS } from "../treatmentOptions";
import { WEAR_OPTIONS } from "../wearOptions";
import {
  FIGURE_KINDS,
  FIGURES,
  getFigureKind,
  getStreetTheme,
  hasFigure,
  isPrintReady,
  followFigure,
  followStreetLayout,
  STREET_LAYOUTS,
  STREET_PALETTES,
  STREET_SCRIPTS,
  STREET_TONES,
  suggestTexts,
  type FigureId,
  type StreetPinKey,
} from "./design";
import { getFigureArch } from "../print/figures";
import { STREET_FRAMES } from "./frames";

const TONE_OPTIONS = toOptions(STREET_TONES);
const KIND_OPTIONS = toOptions(FIGURE_KINDS);
const FRAME_OPTIONS = toOptions(STREET_FRAMES);

interface PanelProps {
  generator: GeneratorController;
}

export function StreetArt({
  generator,
  onMessage,
}: PanelProps & { onMessage: (message: string) => void }) {
  const { state } = generator;
  const { design, patch, togglePin } = generator.getStyle("street");
  const fabric = getFabric(state);
  const kind = getFigureKind(design.figure);
  const isReady = isPrintReady(design.figure) && !design.photoId;
  const chooseFigure = (figure: FigureId) =>
    patch(followFigure(design, figure, state.seed), { pin: "figure" });
  const pin = (key: StreetPinKey, name: string) => (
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
          options={STREET_LAYOUTS}
          value={design.layout}
          action={pin("layout", "composição")}
          onChange={(layout) => patch(followStreetLayout(design, layout), { pin: "layout" })}
        />
        <TitleFontPicker
          label="Letra do título"
          theme={getStreetTheme(design)}
          value={design.font}
          action={pin("font", "letra")}
          onChange={(font) => patch({ font }, { pin: "font" })}
        />
        <FontPicker
          label="Letra cursiva"
          options={STREET_SCRIPTS}
          value={design.script}
          onChange={(script) => patch({ script })}
        />
        <Swatches
          items={STREET_PALETTES.map((palette) => ({
            id: palette.id,
            label: palette.label,
            background: `linear-gradient(135deg, ${palette[fabric].main} 50%, ${palette[fabric].accent} 50%)`,
          }))}
          value={design.palette}
          action={pin("palette", "cor")}
          allowCustom
          onChange={(palette, tag) =>
            patch({ palette }, { pin: "palette", tag })
          }
        />
      </Section>
      {hasFigure(design.layout) && (
        <Section title="Figura">
          <OptionGroup
            label="Tipo"
            columns={2}
            options={KIND_OPTIONS}
            value={design.photoId ? null : kind}
            action={pin("figure", "figura")}
            onChange={(next) => {
              const first = FIGURES.find((figure) => figure.kind === next);
              if (first && (next !== kind || design.photoId)) chooseFigure(first.id);
              // Clicar no tipo atual tambem conta como escolha.
              else patch({}, { pin: "figure" });
            }}
          />
          <OptionGroup
            label="Imagem"
            options={toOptions(FIGURES.filter((figure) => figure.kind === kind))}
            value={design.photoId ? null : design.figure}
            onChange={chooseFigure}
          />
          {design.layout === "emblem" && getFigureArch(design.figure) && !design.photoId && (
            <OptionGroup
              label="Moldura"
              options={FRAME_OPTIONS}
              value={design.frame}
              action={pin("frame", "moldura")}
              onChange={(frame) => patch({ frame }, { pin: "frame" })}
            />
          )}
          <PhotoPicker
            photoId={design.photoId}
            onChange={(photoId) => patch({ photoId })}
            onMessage={onMessage}
          />
          {/* Gravura e pintura ja vem prontas: pontos por cima borrariam. */}
          {!isReady && (
            <OptionGroup
              label="Impressão"
              options={TREATMENT_OPTIONS}
              value={design.treatment}
              onChange={(treatment) => patch({ treatment })}
            />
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

export function StreetText({ generator }: PanelProps) {
  const { design, patch, togglePin } = generator.getStyle("street");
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
      <TextFields
        generator={generator}
        fields={["hook", "cursive", "passage"]}
      />
      <OptionGroup
        label="Sugerir frase"
        options={TONE_OPTIONS}
        value={design.tone}
        onChange={(tone) => patch(suggestTexts(design, tone))}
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
