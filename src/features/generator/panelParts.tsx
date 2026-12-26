import { useRef, useState, type ReactNode } from "react";
import { addPhoto } from "./print/photos";
import { isCustomColor } from "./customColor";

interface PinButtonProps {
  name: string;
  isPinned: boolean;
  onToggle: () => void;
}

export function PinButton({ name, isPinned, onToggle }: PinButtonProps) {
  return (
    <button
      type="button"
      className="link-btn"
      aria-pressed={isPinned}
      aria-label={`Manter ${name} ao gerar`}
      title="Fixado: Gerar novo não troca esta escolha"
      onClick={onToggle}
    >
      {isPinned ? "Fixado" : "Fixar"}
    </button>
  );
}

interface SwatchesProps {
  label?: string;
  items: { id: string; label: string; background: string }[];
  value: string;
  /** `tag` junta os passos de quem arrasta o seletor de cor. */
  onChange: (id: string, tag?: string) => void;
  action?: ReactNode;
  /** Mostra tambem um seletor com qualquer cor. */
  allowCustom?: boolean;
}

export function Swatches({
  label = "Cor",
  items,
  value,
  onChange,
  action,
  allowCustom = false,
}: SwatchesProps) {
  const isCustom =
    isCustomColor(value) && !items.some((item) => item.id === value);
  return (
    <div className="field" role="group" aria-label={label}>
      <span className="field-label">
        {label}
        {action}
      </span>
      <div className="swatches">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className="swatch"
            aria-label={item.label}
            title={item.label}
            aria-pressed={item.id === value}
            style={{ background: item.background }}
            onClick={() => onChange(item.id)}
          />
        ))}
        {allowCustom && (
          <label
            className="swatch custom"
            title="Outra cor"
            data-active={isCustom || undefined}
            style={isCustom ? { background: value } : undefined}
          >
            <input
              type="color"
              aria-label="Outra cor"
              value={isCustom ? value : "#ff5a1f"}
              onChange={(event) => onChange(event.target.value, "palette")}
            />
          </label>
        )}
      </div>
    </div>
  );
}

/** Problemas da arte que atrapalham a impressao. */
export function Warnings({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="warnings" aria-label="Avisos da arte">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export function MoreOptions({ children }: { children: ReactNode }) {
  return (
    <details className="more-options">
      <summary>Mais opções</summary>
      <div className="more-options-body">{children}</div>
    </details>
  );
}

interface PhotoPickerProps {
  photoId: string | null;
  onChange: (photoId: string | null) => void;
  onMessage: (message: string) => void;
}

/** Uma foto da pessoa no lugar da imagem do gerador. */
export function PhotoPicker({
  photoId,
  onChange,
  onMessage,
}: PhotoPickerProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(false);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setIsLoading(true);
    try {
      onChange(await addPhoto(file));
    } catch (error) {
      onMessage(error instanceof Error ? error.message : "Falha ao abrir foto");
    }
    setIsLoading(false);
  };

  return (
    <div className="button-row">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          void upload(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <button
        type="button"
        className="btn"
        disabled={isLoading}
        onClick={() => fileRef.current?.click()}
      >
        {isLoading ? "Abrindo..." : photoId ? "Trocar foto" : "Usar minha foto"}
      </button>
      {photoId && (
        <button type="button" className="btn" onClick={() => onChange(null)}>
          Remover
        </button>
      )}
    </div>
  );
}
