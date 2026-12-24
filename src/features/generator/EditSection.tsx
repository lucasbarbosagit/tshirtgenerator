import { Section } from "./controls";
import { type ArtPart } from "./renderArt";
import { type GeneratorController } from "./useGeneratorState";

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
  const { offsets } = generator;

  return (
    <Section
      title="Edição"
      action={
        <button
          type="button"
          className="link-btn"
          onClick={generator.resetOffsets}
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
    </Section>
  );
}
