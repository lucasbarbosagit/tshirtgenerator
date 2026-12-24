import { useState } from "react";
import { ColorField, Section, Slider } from "./controls";
import {
  type LayerColorPropKey,
  type LayerId,
  type LayerNumericPropKey,
} from "./types";
import { type GeneratorController } from "./useGeneratorState";

interface LayerFields {
  color: { key: LayerColorPropKey; label: string };
  ranges: {
    key: LayerNumericPropKey;
    label: string;
    min: number;
    max: number;
    step: number;
  }[];
}

const opacity = (key: LayerNumericPropKey) => ({
  key,
  label: "Opacidade",
  min: 0.1,
  max: 1,
  step: 0.01,
});
const stroke = (key: LayerNumericPropKey) => ({
  key,
  label: "Espessura",
  min: 0.4,
  max: 2.2,
  step: 0.05,
});

const LAYER_FIELDS: Record<LayerId, LayerFields> = {
  bg: {
    color: { key: "backgroundColor", label: "Cor de fundo" },
    ranges: [opacity("backgroundOpacity")],
  },
  frame: {
    color: { key: "strokeColor", label: "Cor das linhas e textos" },
    ranges: [opacity("strokeOpacity"), stroke("frameStrokeScale")],
  },
  geometry: {
    color: { key: "geometryColor", label: "Cor da geometria" },
    ranges: [opacity("geometryOpacity"), stroke("geometryStrokeScale")],
  },
  brand: {
    color: { key: "brandColor", label: "Cor da marca" },
    ranges: [
      opacity("brandOpacity"),
      { key: "brandSize", label: "Tamanho", min: 8, max: 28, step: 0.5 },
      { key: "brandTracking", label: "Tracking", min: 0, max: 16, step: 0.5 },
    ],
  },
  meta: {
    color: { key: "textColor", label: "Cor do texto" },
    ranges: [
      opacity("textOpacity"),
      { key: "textSize", label: "Tamanho", min: 5, max: 14, step: 0.5 },
      { key: "textTracking", label: "Tracking", min: 0, max: 8, step: 0.25 },
    ],
  },
};

const formatNumber = (value: number) => String(Number(value.toFixed(2)));

export function LayersSection({
  generator,
}: {
  generator: GeneratorController;
}) {
  const { state, layoutName } = generator;
  const [dragging, setDragging] = useState<LayerId | null>(null);
  const [dropTarget, setDropTarget] = useState<LayerId | null>(null);

  // Como em editores graficos: o topo da lista e o que aparece na frente.
  const rows = [...state.layers].reverse();
  const selected =
    state.layers.find((layer) => layer.id === state.selectedLayerId) ??
    state.layers[0];
  const fields = LAYER_FIELDS[selected.id];
  // Diagrama usa a cor de acento e Drake a paleta do cosmos (modo de edicao).
  const hasColor =
    selected.id !== "geometry" ||
    layoutName === "Griffith" ||
    layoutName === "Bebop";

  const endDrag = () => {
    setDragging(null);
    setDropTarget(null);
  };

  return (
    <Section title="Camadas">
      <ul className="layers-list">
        {rows.map((layer, index) => (
          <li
            key={layer.id}
            className="layer-row"
            data-selected={layer.id === selected.id || undefined}
            data-dragging={layer.id === dragging || undefined}
            data-drop-target={layer.id === dropTarget || undefined}
            draggable={!layer.locked}
            onDragStart={() => setDragging(layer.id)}
            onDragOver={(event) => {
              if (!dragging || dragging === layer.id) return;
              event.preventDefault();
              setDropTarget(layer.id);
            }}
            onDrop={(event) => {
              event.preventDefault();
              if (dragging) generator.reorderLayer(dragging, layer.id);
              endDrag();
            }}
            onDragEnd={endDrag}
          >
            <button
              type="button"
              className="icon-btn"
              aria-pressed={layer.visible}
              aria-label={`Mostrar ${layer.label}`}
              title={layer.visible ? "Ocultar" : "Mostrar"}
              disabled={layer.locked}
              onClick={() => generator.toggleLayerVisibility(layer.id)}
            >
              {layer.visible ? "●" : "○"}
            </button>
            <button
              type="button"
              className="layer-name"
              aria-pressed={layer.id === selected.id}
              onClick={() => generator.selectLayer(layer.id)}
            >
              {layer.label}
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label={`Mover ${layer.label} para frente`}
              title="Para frente"
              disabled={index === 0 || layer.locked}
              onClick={() =>
                generator.reorderLayer(layer.id, rows[index - 1].id)
              }
            >
              ↑
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label={`Mover ${layer.label} para trás`}
              title="Para trás"
              disabled={index === rows.length - 1 || layer.locked}
              onClick={() =>
                generator.reorderLayer(layer.id, rows[index + 1].id)
              }
            >
              ↓
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-pressed={Boolean(layer.locked)}
              aria-label={`Bloquear ${layer.label}`}
              title={layer.locked ? "Desbloquear" : "Bloquear"}
              onClick={() => generator.toggleLayerLock(layer.id)}
            >
              {layer.locked ? "🔒" : "🔓"}
            </button>
          </li>
        ))}
      </ul>

      <h3 className="subhead">{selected.label}</h3>
      {hasColor && (
        <ColorField
          label={fields.color.label}
          value={selected.props?.[fields.color.key] ?? "#ffffff"}
          onChange={(value) =>
            generator.setLayerProps(
              selected.id,
              { [fields.color.key]: value },
              fields.color.key,
            )
          }
        />
      )}
      {fields.ranges.map(({ key, ...range }) => (
        <Slider
          key={key}
          {...range}
          value={selected.props?.[key] ?? range.min}
          format={formatNumber}
          onChange={(value) =>
            generator.setLayerProps(selected.id, { [key]: value }, key)
          }
        />
      ))}
    </Section>
  );
}
