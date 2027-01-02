import { LetteringGrid } from "../letterings/LetteringGrid";
import { findLettering, LINE_LIMIT, moveLines } from "../letterings/presets";
import { getFabric } from "../mockups";
import { Swatches } from "../panelParts";
import { STYLES } from "../styles";
import { type GeneratorController } from "../useGeneratorState";
import { INKS } from "./inks";
import { type LetteringLayer } from "./layer";

interface LetteringSettingsProps {
  generator: GeneratorController;
  layer: LetteringLayer;
  hasFocus: boolean;
}

/** Palavras, modelo e segunda cor de um letreiro pronto. */
export function LetteringSettings({
  generator,
  layer,
  hasFocus,
}: LetteringSettingsProps) {
  const { state, patchLayer } = generator;
  const { label, lines } = findLettering(layer.preset);
  const hasTitle = STYLES[state.style].titlePart !== undefined;
  return (
    <>
      <div className="field" role="group" aria-label="Palavras">
        <span className="field-label">Palavras</span>
        {lines.map((sample, i) => (
          <input
            key={i}
            type="text"
            aria-label={`Linha ${i + 1}`}
            placeholder={sample}
            maxLength={LINE_LIMIT}
            autoFocus={hasFocus && i === 0}
            value={layer.lines[i] ?? ""}
            onFocus={(event) => {
              if (hasFocus) event.target.select();
            }}
            onChange={(event) =>
              patchLayer(
                layer.id,
                { lines: layer.lines.with(i, event.target.value) },
                `line:${layer.id}:${i}`,
              )
            }
          />
        ))}
      </div>
      <details className="more-options">
        <summary>Modelo: {label}</summary>
        <div className="more-options-body">
          <LetteringGrid
            prefix="swap"
            fabric={getFabric(state)}
            accent={layer.accent}
            value={layer.preset}
            getLines={(id) => moveLines(layer.preset, id, layer.lines)}
            onPick={(preset) =>
              patchLayer(layer.id, {
                preset,
                lines: moveLines(layer.preset, preset, layer.lines),
              })
            }
          />
        </div>
      </details>
      <Swatches
        label="Destaque"
        items={INKS}
        value={layer.accent}
        allowCustom
        onChange={(accent, tag) =>
          patchLayer(layer.id, { accent }, tag && `accent:${layer.id}`)
        }
      />
      {hasTitle && (
        <label className="check-row">
          <input
            type="checkbox"
            checked={layer.isTitle}
            onChange={(event) =>
              patchLayer(layer.id, {
                isTitle: event.target.checked,
                edit: { x: 0, y: 0 },
              })
            }
          />
          No lugar do título da arte
        </label>
      )}
    </>
  );
}
