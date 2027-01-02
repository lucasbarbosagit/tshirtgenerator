import { useState, useSyncExternalStore } from "react";
import { TextFields } from "../TextFields";
import { OptionGroup } from "../controls";
import { UploadTile } from "../FigurePicker";
import { MoreOptions, Swatches } from "../panelParts";
import { FontPicker } from "../FontPicker";
import { toOptions } from "../toOptions";
import { LayoutPicker } from "../LayoutPicker";
import { FinishOptions, StylePin } from "../styleControls";
import { type MessagePanelProps, type PanelProps, type PartPanelProps } from "../stylePanel";
import { CutoutEditor } from "./CutoutEditor";
import { CUT_OPTIONS, type CutMode } from "./cutModes";
import {
  addCutoutPhoto,
  getCutout,
  getCutoutVersion,
  loadCutout,
  subscribeCutouts,
} from "./cutouts";
import {
  BACKDROPS,
  BOOT_PALETTES,
  FINISHES,
  LAYOUTS,
  MAX_PHOTOS,
  NAME_FONTS,
  PHOTO_TONES,
  SHAPES,
  TRIBUTE_FONTS,
  type BootPhoto,
} from "./design";

const SWATCHES = BOOT_PALETTES.map(({ id, label, face }) => ({
  id,
  label,
  background: `linear-gradient(${face.join(", ")})`,
}));

/** Abaixo disso a foto perde nitidez em uma estampa de 30 cm. */
const MIN_SHARP_HEIGHT = 700;

export function BootlegPhotos({ generator, onMessage }: MessagePanelProps) {
  const { design, patch } = generator.getStyle("bootleg");
  const [progress, setProgress] = useState("");
  const [editing, setEditing] = useState<BootPhoto | null>(null);
  useSyncExternalStore(subscribeCutouts, getCutoutVersion);

  const describe = (error: unknown) =>
    error instanceof Error ? error.message : "Falha ao abrir a foto";

  const upload = async (files: File[]) => {
    const room = MAX_PHOTOS - design.photos.length;
    const accepted = files.slice(0, room);
    if (files.length > room) onMessage(`O limite é de ${MAX_PHOTOS} fotos`);
    for (const [index, file] of accepted.entries()) {
      setProgress(`Recortando ${index + 1} de ${accepted.length}...`);
      // Deixa o aviso aparecer antes do calculo pesado.
      await new Promise((resolve) => setTimeout(resolve, 60));
      try {
        const photo = await addCutoutPhoto(file);
        patch((current) => ({
          photos: [...current.photos, photo].slice(0, MAX_PHOTOS),
        }));
      } catch (error) {
        onMessage(describe(error));
      }
    }
    setProgress("");
  };

  const changeMode = async (photo: BootPhoto, mode: CutMode) => {
    setProgress("Refazendo o recorte...");
    await new Promise((resolve) => setTimeout(resolve, 60));
    try {
      await loadCutout({ id: photo.id, mode });
      patch((current) => ({
        photos: current.photos.map((item) =>
          item.id === photo.id ? { id: item.id, mode } : item,
        ),
      }));
    } catch (error) {
      onMessage(describe(error));
    }
    setProgress("");
  };

  const makeMain = (photo: BootPhoto) =>
    patch((current) => ({
      photos: [photo, ...current.photos.filter((item) => item.id !== photo.id)],
    }));

  const remove = (photo: BootPhoto) =>
    patch((current) => ({
      photos: current.photos.filter((item) => item.id !== photo.id),
    }));

  const isFull = design.photos.length >= MAX_PHOTOS;

  return (
    <>
      <UploadTile
        label={progress || (isFull ? "Limite de fotos" : "Adicionar fotos")}
        isDisabled={progress !== "" || isFull}
        isMultiple
        isWide
        onPick={(files) => void upload(files)}
      />
      {design.photos.length === 0 && (
        <p className="hint">
          A arte mostra um exemplo. Envie de 1 a {MAX_PHOTOS} fotos: o fundo é
          removido aqui no navegador, sem enviar nada.
        </p>
      )}
      <ul className="photo-list">
        {design.photos.map((photo, index) => {
          const cutout = getCutout(photo);
          return (
            <li key={photo.id} className="photo-item">
              {cutout ? (
                <img src={cutout.thumbUrl} alt={`Foto ${index + 1}`} />
              ) : (
                <span className="photo-empty" aria-label="Carregando" />
              )}
              <div className="photo-controls">
                <select
                  aria-label={`Recorte da foto ${index + 1}`}
                  value={photo.mode}
                  disabled={progress !== ""}
                  onChange={(event) =>
                    void changeMode(photo, event.target.value as CutMode)
                  }
                >
                  {CUT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <div className="photo-actions">
                  {index === 0 ? (
                    <span>No centro</span>
                  ) : (
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => makeMain(photo)}
                    >
                      Usar no centro
                    </button>
                  )}
                  <button
                    type="button"
                    className="link-btn"
                    aria-label={`Remover foto ${index + 1}`}
                    onClick={() => remove(photo)}
                  >
                    Remover
                  </button>
                </div>
                <button
                  type="button"
                  className="btn"
                  disabled={!cutout || progress !== ""}
                  onClick={() => setEditing(photo)}
                >
                  Corrigir recorte
                </button>
                {cutout && cutout.height < MIN_SHARP_HEIGHT && (
                  <p className="photo-warning">
                    Foto pequena: pode sair borrada na impressão.
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {editing && (
        <CutoutEditor
          key={editing.id}
          photo={editing}
          onError={onMessage}
          onClose={() => setEditing(null)}
          onSave={(edited) =>
            patch((current) => ({
              photos: current.photos.map((item) =>
                item.id === edited.id ? edited : item,
              ),
            }))
          }
        />
      )}
    </>
  );
}

export function BootlegModels({ generator }: PanelProps) {
  const { design, patch } = generator.getStyle("bootleg");
  return (
    <>
      <LayoutPicker
        label="Montagem"
        state={generator.state}
        options={LAYOUTS}
        value={design.layout}
        action={
          <StylePin generator={generator} style="bootleg" pin="layout" name="montagem" />
        }
        onChange={(layout) => patch({ layout }, { pin: "layout" })}
      />
      {design.photos.length < 2 && (
        <p className="hint">
          As montagens mudam de verdade a partir de duas fotos. Coloque as suas
          em Enviar.
        </p>
      )}
    </>
  );
}

export function BootlegPart({ generator, partId }: PartPanelProps) {
  const { design, patch } = generator.getStyle("bootleg");
  if (partId === "tribute") {
    return (
      <FontPicker
        label="Letra"
        options={TRIBUTE_FONTS}
        value={design.script}
        onChange={(script) => patch({ script })}
      />
    );
  }
  if (partId !== "name") return null;
  return (
    <>
      <FontPicker
        label="Letra"
        options={NAME_FONTS}
        value={design.font}
        action={
          <StylePin generator={generator} style="bootleg" pin="font" name="letra" />
        }
        onChange={(font) => patch({ font }, { pin: "font" })}
      />
      <OptionGroup
        label="Acabamento"
        options={toOptions(FINISHES)}
        value={design.finish}
        action={
          <StylePin generator={generator} style="bootleg" pin="finish" name="acabamento" />
        }
        onChange={(finish) => patch({ finish }, { pin: "finish" })}
      />
      <OptionGroup
        label="Formato"
        options={toOptions(SHAPES)}
        value={design.shape}
        action={
          <StylePin generator={generator} style="bootleg" pin="shape" name="formato" />
        }
        onChange={(shape) => patch({ shape }, { pin: "shape" })}
      />
    </>
  );
}

export function BootlegWhole({ generator }: PanelProps) {
  const { design, patch } = generator.getStyle("bootleg");
  return (
    <>
      <Swatches
        items={SWATCHES}
        value={design.palette}
        action={
          <StylePin generator={generator} style="bootleg" pin="palette" name="cor" />
        }
        allowCustom
        onChange={(palette, tag) => patch({ palette }, { pin: "palette", tag })}
      />
      <OptionGroup
        label="Cor das fotos"
        columns={3}
        options={toOptions(PHOTO_TONES)}
        value={design.tone}
        action={
          <StylePin generator={generator} style="bootleg" pin="tone" name="cor das fotos" />
        }
        onChange={(tone) => patch({ tone }, { pin: "tone" })}
      />
      <OptionGroup
        label="Fundo"
        options={toOptions(BACKDROPS)}
        value={design.backdrop}
        action={
          <StylePin generator={generator} style="bootleg" pin="backdrop" name="fundo" />
        }
        onChange={(backdrop) => patch({ backdrop }, { pin: "backdrop" })}
      />
      <FinishOptions generator={generator}>
        <label className="check-row">
          <input
            type="checkbox"
            checked={design.sparkles}
            onChange={(event) => patch({ sparkles: event.target.checked })}
          />
          Brilhos
        </label>
      </FinishOptions>
    </>
  );
}

export function BootlegWords({ generator }: PanelProps) {
  return (
    <>
      <TextFields generator={generator} fields={["name", "tribute"]} />
      <MoreOptions label="Textos pequenos">
        <TextFields generator={generator} fields={["detail", "brand"]} />
      </MoreOptions>
    </>
  );
}
