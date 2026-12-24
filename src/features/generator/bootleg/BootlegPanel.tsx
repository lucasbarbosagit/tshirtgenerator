import { useRef, useState, useSyncExternalStore } from "react";
import { TextFields } from "../brutal/TextFields";
import { OptionGroup, Section } from "../controls";
import { type GeneratorController } from "../useGeneratorState";
import { CutoutEditor } from "./CutoutEditor";
import { type CutMode } from "./cutModes";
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
  LAYOUTS,
  MAX_PHOTOS,
  NAME_FONTS,
  PHOTO_TONES,
  SCRIPT_FONTS,
  SHAPES,
  type BootPhoto,
  type BootPinKey,
} from "./design";

const toOptions = <T extends string>(items: readonly { id: T; label: string }[]) =>
  items.map(({ id, label }) => ({ value: id, label }));

const CUT_OPTIONS: { value: CutMode; label: string }[] = [
  { value: "person", label: "Pessoa" },
  { value: "object", label: "Pet ou objeto" },
  { value: "none", label: "Sem recorte" },
];

/** Abaixo disso a foto perde nitidez em uma estampa de 30 cm. */
const MIN_SHARP_HEIGHT = 700;

interface BootlegPanelProps {
  generator: GeneratorController;
  onMessage: (message: string) => void;
}

export function BootlegPanel({ generator, onMessage }: BootlegPanelProps) {
  const { state, patchBootleg, toggleBootPin } = generator;
  const design = state.bootleg;
  const fileRef = useRef<HTMLInputElement>(null);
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
        patchBootleg((current) => ({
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
      patchBootleg((current) => ({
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
    patchBootleg((current) => ({
      photos: [photo, ...current.photos.filter((item) => item.id !== photo.id)],
    }));

  const remove = (photo: BootPhoto) =>
    patchBootleg((current) => ({
      photos: current.photos.filter((item) => item.id !== photo.id),
    }));

  const pinButton = (key: BootPinKey, name: string) => {
    const isPinned = design.pinned.includes(key);
    return (
      <button
        type="button"
        className="link-btn"
        aria-pressed={isPinned}
        aria-label={`Manter ${name} ao gerar`}
        title="Fixado: Gerar novo não troca esta escolha"
        onClick={() => toggleBootPin(key)}
      >
        {isPinned ? "Fixado" : "Fixar"}
      </button>
    );
  };

  return (
    <>
      <Section title={`Fotos ${design.photos.length}/${MAX_PHOTOS}`}>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(event) => {
            void upload([...(event.target.files ?? [])]);
            event.target.value = "";
          }}
        />
        <button
          type="button"
          className="btn"
          disabled={progress !== "" || design.photos.length >= MAX_PHOTOS}
          onClick={() => fileRef.current?.click()}
        >
          {progress || "Adicionar fotos"}
        </button>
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
              patchBootleg((current) => ({
                photos: current.photos.map((item) =>
                  item.id === edited.id ? edited : item,
                ),
              }))
            }
          />
        )}
      </Section>

      <Section title="Texto">
        <p className="hint">Clique em um texto da estampa para editar ali mesmo.</p>
        <TextFields
          generator={generator}
          fields={["name", "tribute", "detail", "brand"]}
        />
      </Section>

      <Section title="Visual">
        <OptionGroup
          label="Montagem"
          options={toOptions(LAYOUTS)}
          value={design.layout}
          action={pinButton("layout", "montagem")}
          onChange={(layout) => patchBootleg({ layout }, { pin: "layout" })}
        />
        <div className="field" role="group" aria-label="Cor">
          <span className="field-label">
            Cor
            {pinButton("palette", "cor")}
          </span>
          <div className="swatches">
            {BOOT_PALETTES.map((palette) => (
              <button
                key={palette.id}
                type="button"
                className="swatch"
                aria-label={palette.label}
                title={palette.label}
                aria-pressed={palette.id === design.palette}
                style={{
                  background: `linear-gradient(${palette.face.join(", ")})`,
                }}
                onClick={() =>
                  patchBootleg({ palette: palette.id }, { pin: "palette" })
                }
              />
            ))}
          </div>
        </div>
        <OptionGroup
          label="Fundo"
          options={toOptions(BACKDROPS)}
          value={design.backdrop}
          action={pinButton("backdrop", "fundo")}
          onChange={(backdrop) =>
            patchBootleg({ backdrop }, { pin: "backdrop" })
          }
        />
        <OptionGroup
          label="Formato do nome"
          options={toOptions(SHAPES)}
          value={design.shape}
          action={pinButton("shape", "formato")}
          onChange={(shape) => patchBootleg({ shape }, { pin: "shape" })}
        />
        <OptionGroup
          label="Fonte do nome"
          options={toOptions(NAME_FONTS)}
          value={design.font}
          action={pinButton("font", "fonte")}
          onChange={(font) => patchBootleg({ font }, { pin: "font" })}
        />
        <OptionGroup
          label="Fonte da frase"
          options={toOptions(SCRIPT_FONTS)}
          value={design.script}
          onChange={(script) => patchBootleg({ script })}
        />
        <OptionGroup
          label="Cor das fotos"
          columns={3}
          options={toOptions(PHOTO_TONES)}
          value={design.tone}
          action={pinButton("tone", "cor das fotos")}
          onChange={(tone) => patchBootleg({ tone }, { pin: "tone" })}
        />
        <label className="check-row">
          <input
            type="checkbox"
            checked={design.sparkles}
            onChange={(event) =>
              patchBootleg({ sparkles: event.target.checked })
            }
          />
          Brilhos
        </label>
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
