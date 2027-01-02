import { useState } from "react";
import { drawIcon, ICON_IDS, ICONS, type IconId } from "./print/icons";

type Choice = IconId | "none";

const nameOf = (id: Choice) => (id === "none" ? "Nenhum" : ICONS[id].label);

function Sample({ id }: { id: Choice }) {
  if (id === "none") return "–";
  return (
    <svg
      viewBox="-54 -54 108 108"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: drawIcon(id, 0, 0, 50, "currentColor") }}
    />
  );
}

/** Todos os icones, para colocar um novo na estampa. */
export function IconGrid({ onPick }: { onPick: (icon: IconId) => void }) {
  return (
    <div className="icon-grid" role="group" aria-label="Ícones">
      {ICON_IDS.map((id) => (
        <button
          key={id}
          type="button"
          className="btn"
          aria-label={nameOf(id)}
          title={nameOf(id)}
          onClick={() => onPick(id)}
        >
          <Sample id={id} />
        </button>
      ))}
    </div>
  );
}

interface IconPickerProps<T extends Choice> {
  label: string;
  value: T;
  onChange: (icon: T) => void;
  allowNone?: boolean;
  startsOpen?: boolean;
}

/** Mostra o icone em uso; clicar abre todos. */
export function IconPicker<T extends Choice>({
  label,
  value,
  onChange,
  allowNone = false,
  startsOpen = false,
}: IconPickerProps<T>) {
  const [isOpen, setIsOpen] = useState(startsOpen);
  const options = (allowNone ? ["none", ...ICON_IDS] : ICON_IDS) as T[];
  return (
    <div className="field" role="group" aria-label={label}>
      <button
        type="button"
        className="btn icon-current"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        <span>{label}</span>
        <Sample id={value} />
        {nameOf(value)}
      </button>
      {isOpen && (
        <div className="icon-grid">
          {options.map((id) => (
            <button
              key={id}
              type="button"
              className="btn"
              aria-label={nameOf(id)}
              title={nameOf(id)}
              aria-pressed={id === value}
              onClick={() => onChange(id)}
            >
              <Sample id={id} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
