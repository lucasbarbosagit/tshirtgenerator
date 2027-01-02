import { AUTO_INK } from "../layers/inks";
import { type Fabric } from "../shirtColors";
import { LETTERINGS, type LetteringId } from "./presets";
import { renderLettering } from "./renderLettering";

interface LetteringGridProps {
  /** Separa os ids dos desenhos quando a grade aparece duas vezes. */
  prefix: string;
  fabric: Fabric;
  accent: string;
  value?: LetteringId;
  /** Palavras de cada modelo na miniatura; sem ele, as de exemplo. */
  getLines?: (id: LetteringId) => readonly string[];
  onPick: (id: LetteringId) => void;
}

/** Os modelos de letreiro, desenhados com as palavras da pessoa. */
export function LetteringGrid({
  prefix,
  fabric,
  accent,
  value,
  getLines,
  onPick,
}: LetteringGridProps) {
  return (
    <div className="lettering-grid" role="group" aria-label="Modelos de letreiro">
      {LETTERINGS.map(({ id, label, lines }) => {
        const { w, h, rise = 0, markup } = renderLettering(id, {
          id: `${prefix}-${id}`,
          lines: getLines?.(id) ?? lines,
          main: AUTO_INK[fabric],
          accent,
        });
        return (
          <button
            key={id}
            type="button"
            className="lettering-option"
            data-fabric={fabric}
            aria-label={label}
            aria-pressed={value === undefined ? undefined : id === value}
            title={label}
            onClick={() => onPick(id)}
          >
            <svg
              viewBox={`-6 ${-rise - 6} ${w + 12} ${h + rise + 12}`}
              aria-hidden="true"
              dangerouslySetInnerHTML={{ __html: markup }}
            />
          </button>
        );
      })}
    </div>
  );
}
