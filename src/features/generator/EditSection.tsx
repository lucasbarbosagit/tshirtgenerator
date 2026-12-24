import { ColorField, OptionGroup, Section, Slider } from "./controls";
import { type ArtPart } from "./renderArt";
import { type GeneratorController } from "./useGeneratorState";

const PALETTES = [
  { value: -1, label: "Da seed" },
  { value: 0, label: "Azul" },
  { value: 1, label: "Verde" },
  { value: 2, label: "Vermelho" },
  { value: 3, label: "Roxo" },
  { value: 4, label: "Oliva" },
];

interface EditSectionProps {
  generator: GeneratorController;
  parts: ArtPart[];
  selectedPart: string | null;
  onSelectPart: (part: string) => void;
}

export function EditSection({
  generator,
  parts,
  selectedPart,
  onSelectPart,
}: EditSectionProps) {
  const { state, layoutName, patchEdits, offsets } = generator;
  const { edits } = state;
  const isClassic = state.style === "classic";

  return (
    <Section
      title="Edição"
      action={
        <button
          type="button"
          className="link-btn"
          onClick={generator.resetEdits}
        >
          Limpar
        </button>
      }
    >
      <p className="hint">
        Arraste as peças na arte, ou use as setas (Shift = 10). Duplo clique em
        um texto abre a edição, e ↺ devolve a peça ao lugar.
      </p>
      <ul className="parts-list">
        {parts.map((part) => {
          const offset = offsets[part.id] ?? { x: 0, y: 0 };
          const moved = offset.x !== 0 || offset.y !== 0;
          return (
            <li key={part.id}>
              <button
                type="button"
                className="part-row"
                aria-pressed={part.id === selectedPart}
                onClick={() => onSelectPart(part.id)}
              >
                {part.label}
                <span>
                  {offset.x}, {offset.y}
                </span>
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label={`Restaurar posição: ${part.label}`}
                title="Restaurar posição"
                disabled={!moved}
                onClick={() => generator.setPartOffset(part.id, { x: 0, y: 0 })}
              >
                ↺
              </button>
            </li>
          );
        })}
      </ul>

      {isClassic && layoutName !== "Drake" && (
        <>
          <Slider
            label="Rotação da geometria"
            min={0}
            max={355}
            step={5}
            value={edits.geometryRotation}
            unit="°"
            onChange={(geometryRotation) =>
              patchEdits({ geometryRotation }, "geometryRotation")
            }
          />
          <Slider
            label="Escala da geometria"
            min={0.4}
            max={1.6}
            step={0.05}
            value={edits.geometryScale}
            factor={100}
            unit="%"
            onChange={(geometryScale) =>
              patchEdits({ geometryScale }, "geometryScale")
            }
          />
        </>
      )}

      {isClassic && layoutName === "Diagrama" && (
        <>
          <label className="check-row">
            <input
              type="checkbox"
              checked={edits.accentColor === null}
              onChange={(event) =>
                patchEdits({
                  accentColor: event.target.checked ? null : "#39ff6e",
                })
              }
            />
            Cor de acento sorteada pela seed
          </label>
          {edits.accentColor !== null && (
            <ColorField
              label="Cor de acento"
              value={edits.accentColor}
              onChange={(accentColor) =>
                patchEdits({ accentColor }, "accentColor")
              }
            />
          )}
        </>
      )}

      {isClassic && layoutName === "Drake" && (
        <>
          <OptionGroup
            label="Paleta do cosmos"
            columns={3}
            options={PALETTES}
            value={edits.cosmosPalette ?? -1}
            onChange={(value) =>
              patchEdits({ cosmosPalette: value < 0 ? null : value })
            }
          />
          <label className="field">
            <span className="field-label">Título</span>
            <input
              type="text"
              className="uppercase"
              maxLength={18}
              placeholder="Texto original"
              value={edits.drakeTitle}
              onChange={(event) =>
                patchEdits(
                  { drakeTitle: event.target.value.toUpperCase() },
                  "drakeTitle",
                )
              }
            />
          </label>
          <label className="field">
            <span className="field-label">Descrição</span>
            <textarea
              rows={4}
              maxLength={190}
              placeholder="Texto original"
              value={edits.drakeDesc}
              onChange={(event) =>
                patchEdits({ drakeDesc: event.target.value }, "drakeDesc")
              }
            />
          </label>
        </>
      )}
    </Section>
  );
}
