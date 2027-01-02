import { useMemo, useRef, useState, type ReactNode } from "react";
import { ArtThumb } from "./ArtThumb";
import { Icon } from "./Icon";
import { getPhotoSlot } from "./photoSlot";
import { addPhoto } from "./print/photos";
import { type GeneratorState } from "./types";
import { type GeneratorController } from "./useGeneratorState";

interface UploadTileProps {
  label: string;
  onPick: (files: File[]) => void;
  isDisabled?: boolean;
  isMultiple?: boolean;
  /** Ocupa a largura toda do painel. */
  isWide?: boolean;
}

/** Quadro que abre a escolha de arquivo; tambem aceita soltar em cima. */
export function UploadTile({
  label,
  onPick,
  isDisabled = false,
  isMultiple = false,
  isWide = false,
}: UploadTileProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [isOver, setIsOver] = useState(false);
  return (
    <>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple={isMultiple}
        hidden
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          if (files.length > 0) onPick(files);
          event.target.value = "";
        }}
      />
      <button
        type="button"
        className="upload-tile"
        data-wide={isWide || undefined}
        data-over={isOver || undefined}
        disabled={isDisabled}
        onClick={() => fileRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setIsOver(true);
        }}
        onDragLeave={() => setIsOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsOver(false);
          const files = [...event.dataTransfer.files];
          if (files.length > 0) onPick(isMultiple ? files : files.slice(0, 1));
        }}
      >
        <Icon name="upload" />
        {label}
      </button>
    </>
  );
}

/** A foto da pessoa no lugar da figura, com o efeito do estilo. */
export function PhotoUpload({
  generator,
  onMessage,
  label = "Enviar a sua",
  isWide,
}: {
  generator: GeneratorController;
  onMessage: (message: string) => void;
  label?: string;
  isWide?: boolean;
}) {
  const [isBusy, setIsBusy] = useState(false);
  const slot = getPhotoSlot(generator);
  if (!slot) return null;
  const upload = async ([file]: File[]) => {
    setIsBusy(true);
    try {
      slot.setPhoto(await addPhoto(file));
    } catch (error) {
      onMessage(error instanceof Error ? error.message : "Falha ao abrir foto");
    }
    setIsBusy(false);
  };
  return (
    <UploadTile
      label={isBusy ? "Abrindo..." : label}
      isDisabled={isBusy}
      isWide={isWide}
      onPick={(files) => void upload(files)}
    />
  );
}

function FigureThumb({
  state,
  change,
  parts,
}: {
  state: GeneratorState;
  /** O que a escolha muda, em JSON: o mesmo texto evita redesenhar a toa. */
  change: string;
  parts: readonly string[];
}) {
  const preview = useMemo(
    (): GeneratorState => ({
      ...state,
      [state.style]: { ...state[state.style], ...(JSON.parse(change) as object) },
    }),
    [state, change],
  );
  return <ArtThumb state={preview} width={200} only={parts} isPassive />;
}

interface FigurePickerProps<T extends string> {
  label: string;
  options: readonly { id: T; label: string }[];
  /** null: a foto da pessoa esta no lugar. */
  value: T | null;
  onChange: (id: T) => void;
  state: GeneratorState;
  /** O que a escolha muda no desenho, para a miniatura. */
  preview: (id: T) => object;
  /** Pecas que aparecem na miniatura. */
  parts: readonly string[];
  action?: ReactNode;
  /** Quadros antes das figuras, como o de enviar foto. */
  children?: ReactNode;
}

/** Figuras do estilo, desenhadas com o efeito e as cores da arte. */
export function FigurePicker<T extends string>({
  label,
  options,
  value,
  onChange,
  state,
  preview,
  parts,
  action,
  children,
}: FigurePickerProps<T>) {
  return (
    <div className="field" role="group" aria-label={label}>
      <span className="field-label">
        {label}
        {action}
      </span>
      <div className="figure-grid">
        {children}
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            className="figure-option"
            aria-pressed={option.id === value}
            onClick={() => onChange(option.id)}
          >
            <FigureThumb
              state={state}
              change={JSON.stringify(preview(option.id))}
              parts={parts}
            />
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
