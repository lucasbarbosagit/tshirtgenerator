import { type ReactNode } from "react";
import { LETTERS, type LetterId } from "./letters";
import { drawText, inkWidth, setText } from "./typo/setText";

/** Nome da letra desenhado com ela mesma. */
function Sample({ id, text }: { id: LetterId; text: string }) {
  const setting = setText(text, LETTERS[id]);
  const height = 700;
  const scale = height / setting.cap;
  const margin = 260;
  return (
    <svg
      viewBox={`0 ${-height - margin} ${inkWidth(setting) * scale} ${height + margin * 2}`}
      aria-hidden="true"
    >
      <path d={drawText(setting, 0, 0, scale)} fill="currentColor" />
    </svg>
  );
}

interface FontPickerProps<T extends LetterId> {
  label: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
  action?: ReactNode;
}

export function FontPicker<T extends LetterId>({
  label,
  options,
  value,
  onChange,
  action,
}: FontPickerProps<T>) {
  return (
    <div className="field" role="group" aria-label={label}>
      <span className="field-label">
        {label}
        {action}
      </span>
      <div className="option-grid">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            className="btn font-option"
            aria-label={option.label}
            title={option.label}
            aria-pressed={option.id === value}
            onClick={() => onChange(option.id)}
          >
            {/* Maiusculas: nem toda letra tem as minusculas. */}
            <Sample
              id={option.id}
              text={
                option.id === "tall" || option.id === "slab" || option.id === "heavy"
                  ? option.label.toUpperCase()
                  : option.label
              }
            />
          </button>
        ))}
      </div>
    </div>
  );
}
