import { listColors, type ArtPart } from "../art";
import { Section, Slider } from "../controls";
import { Icon, type IconName } from "../Icon";
import { ART_WIDTH } from "../renderArt";
import { STYLE_PANELS } from "../stylePanels";
import { TextFields } from "../TextFields";
import { type GeneratorController } from "../useGeneratorState";
import { LayerSettings } from "./LayerSettings";
import { listRows, moveRow } from "./order";

/** Desenhos em muitos tons mostram so as cores principais. */
const MAX_COLORS = 8;

interface PartSettingsProps {
  generator: GeneratorController;
  /** Todas as pecas, de tras para frente. */
  parts: ArtPart[];
  part: ArtPart;
  /** Abre com o cursor no texto. */
  hasFocus: boolean;
  onSelectPart: (part: string | null) => void;
  onRemovePart: (part: string) => void;
  /** Abre o acervo para por outra figura no lugar. */
  onSwapFigure: () => void;
  onMessage: (message: string) => void;
}

/** Ajustes da peca escolhida, do estilo ou criada pela pessoa. */
export function PartSettings({
  generator,
  parts,
  part,
  hasFocus,
  onSelectPart,
  onRemovePart,
  onSwapFigure,
  onMessage,
}: PartSettingsProps) {
  const { state, getEdit, editPart } = generator;
  const { Part, figureParts } = STYLE_PANELS[state.style];
  const edit = getEdit(part.id);
  const layer = state.layers.find(({ id }) => id === part.id);
  const colors = layer ? [] : listColors(part.markup).slice(0, MAX_COLORS);
  const isEdited =
    edit.x !== 0 ||
    edit.y !== 0 ||
    (edit.scale ?? 1) !== 1 ||
    (edit.rotate ?? 0) !== 0 ||
    Object.keys(edit.colors ?? {}).length > 0;
  const rows = listRows(generator, parts);
  const row = rows.findIndex(({ id }) => id === part.id);

  const action = (
    icon: IconName,
    label: string,
    onClick: () => void,
    isDisabled = false,
  ) => (
    <button
      type="button"
      className="btn"
      aria-label={label}
      title={label}
      disabled={isDisabled}
      onClick={onClick}
    >
      <Icon name={icon} />
    </button>
  );

  return (
    <Section
      title={part.label}
      action={
        <button
          type="button"
          className="icon-btn"
          aria-label="Soltar a peça"
          title="Voltar à estampa inteira (Esc)"
          onClick={() => onSelectPart(null)}
        >
          <Icon name="close" />
        </button>
      }
    >
      <div className="part-actions" role="group" aria-label="Ações da peça">
        {action("up", "Trazer para frente", () => moveRow(generator, parts, row, row - 1), row <= 0)}
        {action(
          "down",
          "Mandar para trás",
          () => moveRow(generator, parts, row, row + 1),
          row === rows.length - 1,
        )}
        {!part.isBackdrop &&
          action("center", "Centralizar", () =>
            editPart(part.id, { x: ART_WIDTH / 2 - (part.x + part.w / 2) }),
          )}
        {layer
          ? action("copy", "Duplicar", () =>
              onSelectPart(generator.duplicateLayer(layer.id)),
            )
          : action(
              "undo",
              "Restaurar peça",
              () => generator.resetPart(part.id),
              !isEdited,
            )}
        {action("trash", "Remover (Delete)", () => onRemovePart(part.id))}
      </div>
      {figureParts?.test(part.id) && (
        <button type="button" className="btn swap-btn" onClick={onSwapFigure}>
          <Icon name="swap" />
          Trocar figura
        </button>
      )}
      {layer ? (
        <LayerSettings
          generator={generator}
          layer={layer}
          hasFocus={hasFocus}
          onMessage={onMessage}
        />
      ) : (
        part.fields && (
          <TextFields
            generator={generator}
            fields={part.fields}
            autoFocus={hasFocus}
          />
        )
      )}
      {Part && !layer && (
        <Part generator={generator} partId={part.id} onMessage={onMessage} />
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
    </Section>
  );
}
