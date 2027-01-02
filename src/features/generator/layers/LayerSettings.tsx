import { useState } from "react";
import { CUT_OPTIONS, type CutMode } from "../bootleg/cutModes";
import { addCutoutPhoto, getCutout, loadCutout } from "../bootleg/cutouts";
import { CutoutEditor } from "../bootleg/CutoutEditor";
import { OptionGroup, Slider } from "../controls";
import { UploadTile } from "../FigurePicker";
import { FontPicker } from "../FontPicker";
import { IconPicker } from "../IconPicker";
import { type LetterId } from "../letters";
import { getFabric } from "../mockups";
import { Swatches } from "../panelParts";
import { TREATMENT_OPTIONS } from "../treatmentOptions";
import { type GeneratorController } from "../useGeneratorState";
import {
  LAYER_TEXT_LIMIT,
  type ImageLayer,
  type Layer,
  type TextLayer,
} from "./layer";
import { AUTO_INK, INKS } from "./inks";
import { LetteringSettings } from "./LetteringSettings";

const FONTS: { id: LetterId; label: string }[] = [
  { id: "condensed", label: "Estreita" },
  { id: "impact", label: "Impacto" },
  { id: "heavy", label: "Pesada" },
  { id: "wide", label: "Larga" },
  { id: "grotesk", label: "Limpa" },
  { id: "serif", label: "Clássica" },
  { id: "tall", label: "Serifada" },
  { id: "roman", label: "Romana" },
  { id: "college", label: "Colegial" },
  { id: "slab", label: "Cartaz" },
  { id: "gothic", label: "Gótica" },
  { id: "script", label: "Caneta" },
  { id: "brush", label: "Pincel" },
  { id: "marker", label: "Marcador" },
  { id: "lobster", label: "Letreiro" },
  { id: "groovy", label: "Groovy" },
  { id: "disco", label: "Disco" },
  { id: "racing", label: "Corrida" },
  { id: "tubes", label: "Tubos" },
];

interface LayerSettingsProps<T extends Layer> {
  generator: GeneratorController;
  layer: T;
  /** Abre com o cursor no texto. */
  hasFocus: boolean;
  onMessage: (message: string) => void;
}

/** O que muda em cada tipo de camada da pessoa. */
export function LayerSettings(props: LayerSettingsProps<Layer>) {
  const { generator, layer } = props;
  const isInk = layer.kind !== "image" || layer.treatment !== "none";
  return (
    <>
      {layer.kind === "text" && <TextSettings {...props} layer={layer} />}
      {layer.kind === "lettering" && (
        <LetteringSettings {...props} layer={layer} />
      )}
      {layer.kind === "image" && <ImageSettings {...props} layer={layer} />}
      {layer.kind === "icon" && (
        <IconPicker
          label="Ícone"
          value={layer.icon}
          startsOpen
          onChange={(icon) => generator.patchLayer(layer.id, { icon })}
        />
      )}
      {isInk && (
        <Swatches
          items={[
            {
              id: "auto",
              label: "Acompanha a camiseta",
              background: `linear-gradient(135deg, ${AUTO_INK[getFabric(generator.state)]} 50%, var(--raised) 50%)`,
            },
            ...INKS,
          ]}
          value={layer.color ?? "auto"}
          allowCustom
          onChange={(color, tag) =>
            generator.patchLayer(
              layer.id,
              { color: color === "auto" ? null : color },
              tag,
            )
          }
        />
      )}
    </>
  );
}

function TextSettings({
  generator,
  layer,
  hasFocus,
}: LayerSettingsProps<TextLayer>) {
  const { patchLayer } = generator;
  return (
    <>
      <label className="field">
        <span className="field-label">Texto</span>
        <textarea
          id="layer-text"
          rows={2}
          maxLength={LAYER_TEXT_LIMIT}
          autoFocus={hasFocus}
          value={layer.text}
          onFocus={(event) => {
            if (hasFocus) event.target.select();
          }}
          onChange={(event) =>
            patchLayer(layer.id, { text: event.target.value }, `text:${layer.id}`)
          }
        />
      </label>
      <details className="more-options">
        <summary>Letra: {FONTS.find(({ id }) => id === layer.font)?.label}</summary>
        <div className="more-options-body">
          <FontPicker
            label="Letra"
            options={FONTS}
            value={layer.font}
            onChange={(font) => patchLayer(layer.id, { font })}
          />
        </div>
      </details>
      <Slider
        label="Curva"
        min={-100}
        max={100}
        value={layer.arc}
        onChange={(arc) => patchLayer(layer.id, { arc }, `arc:${layer.id}`)}
      />
      <Swatches
        label="Contorno"
        items={[
          { id: "none", label: "Sem contorno", background: "var(--raised)" },
          ...INKS,
        ]}
        value={layer.outline ?? "none"}
        allowCustom
        onChange={(outline, tag) =>
          patchLayer(
            layer.id,
            { outline: outline === "none" ? null : outline },
            tag && `outline:${layer.id}`,
          )
        }
      />
    </>
  );
}

function ImageSettings({
  generator,
  layer,
  onMessage,
}: LayerSettingsProps<ImageLayer>) {
  const { patchLayer } = generator;
  const [isBusy, setIsBusy] = useState(false);
  const [isFixing, setIsFixing] = useState(false);

  const cut = async (mode: CutMode) => {
    setIsBusy(true);
    // Deixa o aviso aparecer antes do calculo pesado.
    await new Promise((resolve) => setTimeout(resolve, 60));
    try {
      const photo = { id: layer.photo.id, mode };
      await loadCutout(photo);
      patchLayer(layer.id, { photo });
    } catch (error) {
      onMessage(error instanceof Error ? error.message : "Falha no recorte");
    }
    setIsBusy(false);
  };

  /** A imagem nova fica no mesmo lugar, tamanho e giro. */
  const swap = async ([file]: File[]) => {
    setIsBusy(true);
    try {
      patchLayer(layer.id, { photo: await addCutoutPhoto(file, "none") });
    } catch (error) {
      onMessage(error instanceof Error ? error.message : "Falha ao abrir a imagem");
    }
    setIsBusy(false);
  };

  return (
    <>
      <UploadTile
        label="Trocar imagem"
        isDisabled={isBusy}
        isWide
        onPick={(files) => void swap(files)}
      />
      <OptionGroup
        label={isBusy ? "Um instante..." : "Tirar o fundo"}
        options={CUT_OPTIONS}
        value={layer.photo.mode}
        onChange={(mode) => {
          if (!isBusy) void cut(mode);
        }}
      />
      {layer.photo.mode !== "none" && (
        <button
          type="button"
          className="btn"
          disabled={isBusy || !getCutout(layer.photo)}
          onClick={() => setIsFixing(true)}
        >
          Corrigir recorte
        </button>
      )}
      <OptionGroup
        label="Impressão"
        options={TREATMENT_OPTIONS}
        value={layer.treatment}
        onChange={(treatment) => patchLayer(layer.id, { treatment })}
      />
      {isFixing && (
        <CutoutEditor
          photo={layer.photo}
          onError={onMessage}
          onClose={() => setIsFixing(false)}
          onSave={(photo) => patchLayer(layer.id, { photo })}
        />
      )}
    </>
  );
}
