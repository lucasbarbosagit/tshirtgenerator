import { useRef, useState } from "react";
import { OptionGroup, Section, Slider } from "../controls";
import { type GeneratorController } from "../useGeneratorState";
import { COMPOSITIONS, PALETTES, type PinKey } from "./design";
import { type ImageId } from "./imagery";
import { addPhoto } from "./photos";
import { type Treatment } from "./tone";
import { TextFields } from "./TextFields";
import { type BrutalFont } from "./type";

const COMPOSITION_OPTIONS = COMPOSITIONS.map(({ id, label }) => ({
  value: id,
  label,
}));

const IMAGES: { value: ImageId; label: string }[] = [
  { value: "skull", label: "Caveira" },
  { value: "tower", label: "Prédio" },
  { value: "eye", label: "Olho" },
  { value: "flower", label: "Flor" },
  { value: "chain", label: "Corrente" },
  { value: "peaks", label: "Montanha" },
];

const TREATMENT_OPTIONS: { value: Treatment; label: string }[] = [
  { value: "dots", label: "Pontos" },
  { value: "lines", label: "Linhas" },
  { value: "pixels", label: "Xerox" },
];

const FONT_OPTIONS: { value: BrutalFont; label: string }[] = [
  { value: "anton", label: "Condensada" },
  { value: "archivo", label: "Pesada" },
  { value: "rubik", label: "Bloco" },
  { value: "unbounded", label: "Larga" },
];

const WEAR_OPTIONS = ["Nenhum", "Leve", "Médio", "Forte"].map(
  (label, value) => ({ value, label }),
);

interface BrutalPanelProps {
  generator: GeneratorController;
  onMessage: (message: string) => void;
}

export function BrutalPanel({ generator, onMessage }: BrutalPanelProps) {
  const { state, patchBrutal, togglePin } = generator;
  const design = state.brutal;
  const fileRef = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(false);

  const pinButton = (key: PinKey, name: string) => {
    const isPinned = design.pinned.includes(key);
    return (
      <button
        type="button"
        className="link-btn"
        aria-pressed={isPinned}
        aria-label={`Manter ${name} ao gerar`}
        title="Fixado: Gerar novo não troca esta escolha"
        onClick={() => togglePin(key)}
      >
        {isPinned ? "Fixado" : "Fixar"}
      </button>
    );
  };

  const uploadPhoto = async (file: File | undefined) => {
    if (!file) return;
    setIsLoading(true);
    try {
      const photoId = await addPhoto(file);
      patchBrutal({ photoId, imageZoom: 1, imageX: 0, imageY: 0 });
    } catch (error) {
      onMessage(error instanceof Error ? error.message : "Falha ao abrir foto");
    }
    setIsLoading(false);
  };

  return (
    <>
      <Section title="Texto" action={pinButton("text", "texto")}>
        <p className="hint">Clique em um texto da estampa para editar ali mesmo.</p>
        <TextFields
          generator={generator}
          fields={
            design.composition === "alerta"
              ? ["title", "phrase", "brand", "labels"]
              : ["title", "phrase", "brand", "note", "seal"]
          }
        />
      </Section>

      <Section title="Imagem">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(event) => {
            void uploadPhoto(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <div className="button-row">
          <button
            type="button"
            className="btn"
            disabled={isLoading}
            onClick={() => fileRef.current?.click()}
          >
            {isLoading
              ? "Abrindo..."
              : design.photoId
                ? "Trocar foto"
                : "Usar minha foto"}
          </button>
          {design.photoId && (
            <button
              type="button"
              className="btn"
              onClick={() =>
                patchBrutal({
                  photoId: null,
                  imageZoom: 1,
                  imageX: 0,
                  imageY: 0,
                })
              }
            >
              Remover
            </button>
          )}
        </div>
        {!design.photoId && (
          <OptionGroup
            label="Do gerador"
            columns={3}
            options={IMAGES}
            value={design.image}
            action={pinButton("image", "imagem")}
            onChange={(image) => patchBrutal({ image }, { pin: "image" })}
          />
        )}
        <OptionGroup
          label="Impressão"
          columns={3}
          options={TREATMENT_OPTIONS}
          value={design.treatment}
          action={pinButton("treatment", "impressão")}
          onChange={(treatment) =>
            patchBrutal({ treatment }, { pin: "treatment" })
          }
        />
        <Slider
          label="Aproximar"
          min={1}
          max={3}
          step={0.05}
          value={design.imageZoom}
          factor={100}
          unit="%"
          onChange={(imageZoom) =>
            patchBrutal({ imageZoom }, { tag: "imageZoom" })
          }
        />
        <Slider
          label="Enquadrar na horizontal"
          min={-1}
          max={1}
          step={0.05}
          value={design.imageX}
          factor={100}
          onChange={(imageX) => patchBrutal({ imageX }, { tag: "imageX" })}
        />
        <Slider
          label="Enquadrar na vertical"
          min={-1}
          max={1}
          step={0.05}
          value={design.imageY}
          factor={100}
          onChange={(imageY) => patchBrutal({ imageY }, { tag: "imageY" })}
        />
      </Section>

      <Section title="Visual">
        <OptionGroup
          label="Composição"
          columns={3}
          options={COMPOSITION_OPTIONS}
          value={design.composition}
          action={pinButton("composition", "composição")}
          onChange={(composition) =>
            patchBrutal({ composition }, { pin: "composition" })
          }
        />
        <div className="field" role="group" aria-label="Cor">
          <span className="field-label">
            Cor
            {pinButton("palette", "cor")}
          </span>
          <div className="swatches">
            {PALETTES.map((palette) => (
              <button
                key={palette.id}
                type="button"
                className="swatch"
                aria-label={palette.label}
                title={palette.label}
                aria-pressed={palette.id === design.palette}
                style={{
                  background: `linear-gradient(135deg, ${palette.accent} 50%, ${palette.light} 50%)`,
                }}
                onClick={() =>
                  patchBrutal({ palette: palette.id }, { pin: "palette" })
                }
              />
            ))}
          </div>
        </div>
        <OptionGroup
          label="Fonte"
          options={FONT_OPTIONS}
          value={design.font}
          action={pinButton("font", "fonte")}
          onChange={(font) => patchBrutal({ font }, { pin: "font" })}
        />
        <OptionGroup
          label="Desgaste"
          options={WEAR_OPTIONS}
          value={design.wear}
          onChange={(wear) => patchBrutal({ wear })}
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
