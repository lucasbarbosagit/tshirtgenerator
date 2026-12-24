import { useState, type ReactNode } from "react";

interface OptionGroupProps<T extends string | number> {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  columns?: 2 | 3;
  action?: ReactNode;
}

export function OptionGroup<T extends string | number>({
  label,
  options,
  value,
  onChange,
  columns = 2,
  action,
}: OptionGroupProps<T>) {
  return (
    <div className="field" role="group" aria-label={label}>
      <span className="field-label">
        {label}
        {action}
      </span>
      <div className="option-grid" data-columns={columns}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className="btn"
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** Mostra o valor multiplicado: 100 exibe 1.25 como 125. */
  factor?: number;
  unit?: string;
  /** Faixa aceita na digitacao, quando maior que a do controle visual. */
  typedRange?: [number, number];
  onChange: (value: number) => void;
}

const formatValue = (value: number) =>
  String(Number(value.toFixed(2))).replace(".", ",");

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  factor = 1,
  unit = "",
  typedRange = [min, max],
  onChange,
}: SliderProps) {
  const [draft, setDraft] = useState<string | null>(null);

  const commit = () => {
    if (draft === null) return;
    setDraft(null);
    const typed = Number(draft.trim().replace(",", "."));
    if (draft.trim() === "" || !Number.isFinite(typed)) return;
    const next = Math.max(
      typedRange[0],
      Math.min(typedRange[1], typed / factor),
    );
    // Sem casas decimais quando o controle so anda de um em um.
    const rounded = step >= 1 ? Math.round(next) : next;
    if (rounded !== value) onChange(rounded);
  };

  return (
    <div className="field">
      <span className="field-label">
        {label}
        <span className="value-field">
          <input
            type="text"
            inputMode="decimal"
            aria-label={`${label}: digitar valor`}
            title="Clique para digitar"
            value={draft ?? formatValue(value * factor)}
            onFocus={(event) => event.target.select()}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={commit}
            onKeyDown={(event) => {
              // Sair do campo confirma e deixa o proximo clique selecionar tudo.
              if (event.key === "Enter") event.currentTarget.blur();
              if (event.key === "Escape") setDraft(null);
            }}
          />
          {unit}
        </span>
      </span>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}

interface ColorFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export function ColorField({ label, value, onChange }: ColorFieldProps) {
  return (
    <label className="field">
      <span className="field-label">
        {label}
        <output>{value}</output>
      </span>
      <input
        type="color"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

export function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="panel-section">
      <div className="section-head">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
