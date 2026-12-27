import { type ReactNode } from "react";
import { fitCase, LETTERS, type LetterId } from "./letters";
import { drawText, inkWidth, setText } from "./letters/setText";
import {
  getFontLabel,
  getFontPool,
  groupFonts,
  isOffStyle,
  setTitleText,
  type Theme,
  type TitleFont,
} from "./letters/titleFonts";

/** Nome da letra desenhado com ela mesma. */
function Sample({ id, text }: { id: LetterId | "thorns"; text: string }) {
  if (id === "thorns") {
    // As raizes ja sao a margem deste letreiro.
    const logo = setTitleText(text, id, { seed: 0, thorns: 1 });
    return (
      <svg
        viewBox={`0 ${logo.top} ${logo.right} ${-logo.top}`}
        aria-hidden="true"
      >
        <path d={drawText(logo, 0, 0, 1)} fill="currentColor" />
      </svg>
    );
  }
  const setting = setText(fitCase(text, id), LETTERS[id]);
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

interface FontPickerProps<T extends LetterId | "thorns"> {
  label: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
  action?: ReactNode;
}

function FontGrid<T extends LetterId | "thorns">({
  options,
  value,
  onChange,
}: Pick<FontPickerProps<T>, "options" | "value" | "onChange">) {
  return (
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
          <Sample id={option.id} text={option.label} />
        </button>
      ))}
    </div>
  );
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
      <FontGrid options={options} value={value} onChange={onChange} />
    </div>
  );
}

interface TitleFontPickerProps {
  label: string;
  /** Assunto da arte: decide o que aparece primeiro e o que gera aviso. */
  theme: Theme;
  value: TitleFont;
  onChange: (id: TitleFont) => void;
  action?: ReactNode;
}

/** A colecao inteira, com as que combinam com a arte na frente. */
export function TitleFontPicker({
  label,
  theme,
  value,
  onChange,
  action,
}: TitleFontPickerProps) {
  const { suited, others } = groupFonts(theme);
  const [best] = getFontPool(theme);
  return (
    <div className="field" role="group" aria-label={label}>
      <span className="field-label">
        {label}
        {action}
      </span>
      {isOffStyle(theme, value) && (
        <div className="font-notice" role="status">
          <p>“{getFontLabel(value)}” foge do estilo desta arte.</p>
          <button type="button" className="btn" onClick={() => onChange(best)}>
            Usar {getFontLabel(best)}
          </button>
        </div>
      )}
      <FontGrid options={suited} value={value} onChange={onChange} />
      <details
        className="more-options"
        open={others.some(({ id }) => id === value)}
      >
        <summary>Outras letras ({others.length})</summary>
        <div className="more-options-body">
          <FontGrid options={others} value={value} onChange={onChange} />
        </div>
      </details>
    </div>
  );
}
