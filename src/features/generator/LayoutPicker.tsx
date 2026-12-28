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
  /** O que muda junto com a composicao; sem ela, so o campo. */
  follow?: (id: T) => object;
}

function LayoutThumb({
  state,
  change,
}: {
  state: GeneratorState;
  /** O que a escolha muda, em JSON: o mesmo texto evita redesenhar a toa. */
  change: string;
}) {
  const preview = useMemo(
    (): GeneratorState => ({
      ...state,
      [state.style]: { ...state[state.style], ...(JSON.parse(change) as object) },
    }),
    [state, change],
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
  follow = (id) => ({ [field]: id }),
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
            <LayoutThumb state={state} change={JSON.stringify(follow(option.id))} />
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
