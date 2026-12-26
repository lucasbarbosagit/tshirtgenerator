import { listColors, type ArtPart } from "../art";
import { Section, Slider } from "../controls";
import { keepInside } from "../partBox";
import { ART_WIDTH } from "../renderArt";
import { TextFields } from "../TextFields";
import { type GeneratorController } from "../useGeneratorState";
import { LayerSettings } from "./LayerSettings";

/** Desenhos em muitos tons mostram so as cores principais. */
const MAX_COLORS = 8;

interface PartSettingsProps {
  generator: GeneratorController;
  part: ArtPart;
  isFresh: boolean;
  artHeight: number;
  onSelectPart: (part: string | null) => void;
  onRemovePart: (part: string) => void;
  onMessage: (message: string) => void;
}

/** Ajustes da peca escolhida, do estilo ou criada pela pessoa. */
export function PartSettings({
  generator,
  part,
  isFresh,
  artHeight,
  onSelectPart,
  onRemovePart,
  onMessage,
}: PartSettingsProps) {
  const { state, getEdit, editPart } = generator;
  const edit = getEdit(part.id);
  const layer = state.layers.find(({ id }) => id === part.id);
  const colors = layer ? [] : listColors(part.markup).slice(0, MAX_COLORS);
  const isEdited =
    edit.x !== 0 ||
    edit.y !== 0 ||
    (edit.scale ?? 1) !== 1 ||
    (edit.rotate ?? 0) !== 0 ||
    Object.keys(edit.colors ?? {}).length > 0;

  return (
    <Section title={part.label}>
      {layer ? (
        <LayerSettings
          generator={generator}
          layer={layer}
          isFresh={isFresh}
          onMessage={onMessage}
        />
      ) : (
        part.fields && <TextFields generator={generator} fields={part.fields} />
      )}
      {colors.length > 0 && (
        <div className="field" role="group" aria-label="Cores da peça">
          <span className="field-label">Cores</span>
          <div className="swatches">
            {colors.map((color, i) => {
              const current = edit.colors?.[color] ?? color;
              return (
                <label
                  key={color}
                  className="swatch custom"
                  title="Trocar esta cor"
                  style={{ background: current }}
                >
                  <input
                    type="color"
                    aria-label={`Cor ${i + 1}`}
                    value={current}
                    onChange={(event) =>
                      editPart(
                        part.id,
                        {
                          colors: { ...edit.colors, [color]: event.target.value },
                        },
                        `color:${part.id}:${color}`,
                      )
                    }
                  />
                </label>
              );
            })}
          </div>
        </div>
      )}
      {!part.isBackdrop && (
        <>
          <Slider
            label="Tamanho"
            min={0.1}
            max={3}
            step={0.01}
            factor={100}
            unit="%"
            typedRange={[0.1, 6]}
            value={edit.scale ?? 1}
            onChange={(scale) => editPart(part.id, { scale }, `scale:${part.id}`)}
          />
          <Slider
            label="Girar"
            min={-180}
            max={180}
            unit="°"
            value={edit.rotate ?? 0}
            onChange={(rotate) =>
              editPart(part.id, { rotate }, `turn:${part.id}`)
            }
          />
        </>
      )}
      <div className="button-row">
        {!part.isBackdrop && (
          <button
            type="button"
            className="btn"
            onClick={() =>
              editPart(
                part.id,
                keepInside(
                  part,
                  { x: ART_WIDTH / 2 - (part.x + part.w / 2), y: edit.y },
                  artHeight,
                ),
              )
            }
          >
            Centralizar
          </button>
        )}
        {layer ? (
            <button
              type="button"
              className="btn"
              onClick={() => onSelectPart(generator.duplicateLayer(layer.id))}
            >
              Duplicar
            </button>
        ) : (
          <button
            type="button"
            className="btn"
            disabled={!isEdited}
            onClick={() => generator.resetPart(part.id)}
          >
            Restaurar peça
          </button>
        )}
      </div>
      <button
        type="button"
        className="btn"
        title="Remover (Delete)"
        onClick={() => onRemovePart(part.id)}
      >
        Remover
      </button>
    </Section>
  );
}
