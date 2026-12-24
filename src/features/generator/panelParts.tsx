import { useRef, useState, type ReactNode } from "react";
import { addPhoto } from "./brutal/photos";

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
  items: { id: string; label: string; background: string }[];
  value: string;
  onChange: (id: string) => void;
  action?: ReactNode;
}

export function Swatches({ items, value, onChange, action }: SwatchesProps) {
  return (
    <div className="field" role="group" aria-label="Cor">
      <span className="field-label">
        Cor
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
      </div>
    </div>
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
