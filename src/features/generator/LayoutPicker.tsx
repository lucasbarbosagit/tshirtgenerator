import { useMemo, type ReactNode } from "react";
import { ArtThumb } from "./ArtThumb";
import { type GeneratorState } from "./types";

interface LayoutPickerProps<T extends string> {
  label?: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
  action?: ReactNode;
  state: GeneratorState;
  /** Campo do design que guarda a composicao. */
  field?: "layout" | "composition";
}

function LayoutThumb({
  state,
  field,
  id,
}: {
  state: GeneratorState;
  field: string;
  id: string;
}) {
  const preview = useMemo(
    (): GeneratorState => ({
      ...state,
      [state.style]: { ...state[state.style], [field]: id },
    }),
    [state, field, id],
  );
  return <ArtThumb state={preview} width={186} isPassive />;
}

/** Composicoes mostradas com a arte da pessoa, em vez de so pelo nome. */
export function LayoutPicker<T extends string>({
  label = "Composição",
  options,
  value,
  onChange,
  action,
  state,
  field = "layout",
}: LayoutPickerProps<T>) {
  return (
    <div className="field" role="group" aria-label={label}>
      <span className="field-label">
        {label}
        {action}
      </span>
      <div className="layout-grid">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            className="btn layout-option"
            aria-pressed={option.id === value}
            onClick={() => onChange(option.id)}
          >
            <LayoutThumb state={state} field={field} id={option.id} />
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
