import { useEffect, useMemo, useState } from "react";
import {
  LAYOUT_NAMES,
  type FontType,
  type LayerId,
  type PresetIntensity,
} from "./types";
import { renderGeneratorArt } from "./renderer";
import { exportArtAsPng, exportArtAsSvg } from "./exporters";
import { useGeneratorState } from "./useGeneratorState";
import "./generator.css";

const FONT_LABELS: Record<FontType, string> = {
  playfair: "Playfair",
  bebas: "Bebas",
  cormorant: "Cormorant",
};

const PRESET_INTENSITY_LABELS: Record<PresetIntensity, string> = {
  soft: "Soft",
  balanced: "Balanced",
  aggressive: "Aggressive",
};

export function GeneratorWorkspace() {
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [draggingLayerId, setDraggingLayerId] = useState<LayerId | null>(null);
  const [dropTargetLayerId, setDropTargetLayerId] = useState<LayerId | null>(
    null,
  );
  const {
    state,
    layoutName,
    setGeometry,
    setLayoutIndex,
    setBrand,
    setNoBrand,
    setTitleFont,
    setPanelBg,
    setPresetIntensity,
    setRange,
    generateNew,
    toggleLayerVisibility,
    moveLayer,
    reorderLayer,
    toggleLayerLock,
    setSelectedLayer,
    setLayerNumericProp,
    setLayerColorProp,
    applyStylePreset,
    resetVisualState,
  } = useGeneratorState();
  const artMarkup = useMemo(
    () => renderGeneratorArt(state, layoutName),
    [layoutName, state],
  );

  const handleExportSvg = () => {
    exportArtAsSvg(artMarkup, state, layoutName);
  };

  const handleExportPng = async () => {
    try {
      setIsExportingPng(true);
      await exportArtAsPng(artMarkup, state, layoutName);
    } finally {
      setIsExportingPng(false);
    }
  };

  const handleToggleLayer = (layerId: LayerId) => {
    toggleLayerVisibility(layerId);
  };

  const handleMoveLayer = (layerId: LayerId, direction: "up" | "down") => {
    moveLayer(layerId, direction);
  };

  const handleDragStart = (layerId: LayerId) => {
    setDraggingLayerId(layerId);
  };

  const handleDropLayer = (targetLayerId: LayerId) => {
    if (!draggingLayerId) return;
    reorderLayer(draggingLayerId, targetLayerId);
    setDraggingLayerId(null);
    setDropTargetLayerId(null);
  };

  const handleDragEnd = () => {
    setDraggingLayerId(null);
    setDropTargetLayerId(null);
  };

  const selectedLayer =
    state.layers.find((layer) => layer.id === state.selectedLayerId) ??
    state.layers[0];

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const target = event.target as HTMLElement | null;
      if (target) {
        const tagName = target.tagName.toLowerCase();
        const isFormField =
          tagName === "input" || tagName === "textarea" || tagName === "select";
        if (isFormField || target.isContentEditable) return;
      }

      if (event.key === "g" || event.key === "G") {
        event.preventDefault();
        generateNew();
        return;
      }

      if (event.key === "p" || event.key === "P") {
        event.preventDefault();
        applyStylePreset();
        return;
      }

      if (event.key === "r" || event.key === "R") {
        event.preventDefault();
        resetVisualState();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [applyStylePreset, generateNew, resetVisualState]);

  const renderLayerProps = () => {
    if (!selectedLayer) return null;

    if (selectedLayer.id === "bg") {
      return (
        <div className="props-panel">
          <label className="prop-item">
            Cor de fundo
            <input
              type="color"
              value={selectedLayer.props?.backgroundColor || "#000000"}
              onChange={(event) =>
                setLayerColorProp(
                  selectedLayer.id,
                  "backgroundColor",
                  event.target.value,
                )
              }
            />
          </label>
          <label className="prop-item">
            Opacidade
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.01}
              value={selectedLayer.props?.backgroundOpacity ?? 1}
              onChange={(event) =>
                setLayerNumericProp(
                  selectedLayer.id,
                  "backgroundOpacity",
                  Number(event.target.value),
                )
              }
            />
          </label>
        </div>
      );
    }

    if (selectedLayer.id === "geometry") {
      return (
        <div className="props-panel">
          <label className="prop-item">
            Cor da geometria
            <input
              type="color"
              value={selectedLayer.props?.geometryColor || "#ffffff"}
              onChange={(event) =>
                setLayerColorProp(
                  selectedLayer.id,
                  "geometryColor",
                  event.target.value,
                )
              }
            />
          </label>
          <label className="prop-item">
            Opacidade
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.01}
              value={selectedLayer.props?.geometryOpacity ?? 1}
              onChange={(event) =>
                setLayerNumericProp(
                  selectedLayer.id,
                  "geometryOpacity",
                  Number(event.target.value),
                )
              }
            />
          </label>
          <label className="prop-item">
            Espessura
            <input
              type="range"
              min={0.4}
              max={2.2}
              step={0.05}
              value={selectedLayer.props?.geometryStrokeScale ?? 1}
              onChange={(event) =>
                setLayerNumericProp(
                  selectedLayer.id,
                  "geometryStrokeScale",
                  Number(event.target.value),
                )
              }
            />
          </label>
        </div>
      );
    }

    if (selectedLayer.id === "brand") {
      return (
        <div className="props-panel">
          <label className="prop-item">
            Cor da marca
            <input
              type="color"
              value={selectedLayer.props?.brandColor || "#ffffff"}
              onChange={(event) =>
                setLayerColorProp(
                  selectedLayer.id,
                  "brandColor",
                  event.target.value,
                )
              }
            />
          </label>
          <label className="prop-item">
            Opacidade
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.01}
              value={selectedLayer.props?.brandOpacity ?? 0.9}
              onChange={(event) =>
                setLayerNumericProp(
                  selectedLayer.id,
                  "brandOpacity",
                  Number(event.target.value),
                )
              }
            />
          </label>
          <label className="prop-item">
            Tamanho
            <input
              type="range"
              min={8}
              max={28}
              step={0.5}
              value={selectedLayer.props?.brandSize ?? 11}
              onChange={(event) =>
                setLayerNumericProp(
                  selectedLayer.id,
                  "brandSize",
                  Number(event.target.value),
                )
              }
            />
          </label>
          <label className="prop-item">
            Tracking
            <input
              type="range"
              min={0}
              max={16}
              step={0.5}
              value={selectedLayer.props?.brandTracking ?? 5}
              onChange={(event) =>
                setLayerNumericProp(
                  selectedLayer.id,
                  "brandTracking",
                  Number(event.target.value),
                )
              }
            />
          </label>
        </div>
      );
    }

    if (selectedLayer.id === "frame") {
      return (
        <div className="props-panel">
          <label className="prop-item">
            Cor da linha
            <input
              type="color"
              value={selectedLayer.props?.strokeColor || "#ffffff"}
              onChange={(event) =>
                setLayerColorProp(
                  selectedLayer.id,
                  "strokeColor",
                  event.target.value,
                )
              }
            />
          </label>
          <label className="prop-item">
            Opacidade
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.01}
              value={selectedLayer.props?.strokeOpacity ?? 0.7}
              onChange={(event) =>
                setLayerNumericProp(
                  selectedLayer.id,
                  "strokeOpacity",
                  Number(event.target.value),
                )
              }
            />
          </label>
          <label className="prop-item">
            Espessura
            <input
              type="range"
              min={0.4}
              max={2.2}
              step={0.05}
              value={selectedLayer.props?.frameStrokeScale ?? 1}
              onChange={(event) =>
                setLayerNumericProp(
                  selectedLayer.id,
                  "frameStrokeScale",
                  Number(event.target.value),
                )
              }
            />
          </label>
        </div>
      );
    }

    if (selectedLayer.id === "meta") {
      return (
        <div className="props-panel">
          <label className="prop-item">
            Cor do texto
            <input
              type="color"
              value={selectedLayer.props?.textColor || "#ffffff"}
              onChange={(event) =>
                setLayerColorProp(
                  selectedLayer.id,
                  "textColor",
                  event.target.value,
                )
              }
            />
          </label>
          <label className="prop-item">
            Opacidade
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.01}
              value={selectedLayer.props?.textOpacity ?? 0.35}
              onChange={(event) =>
                setLayerNumericProp(
                  selectedLayer.id,
                  "textOpacity",
                  Number(event.target.value),
                )
              }
            />
          </label>
          <label className="prop-item">
            Tamanho
            <input
              type="range"
              min={5}
              max={14}
              step={0.5}
              value={selectedLayer.props?.textSize ?? 6}
              onChange={(event) =>
                setLayerNumericProp(
                  selectedLayer.id,
                  "textSize",
                  Number(event.target.value),
                )
              }
            />
          </label>
          <label className="prop-item">
            Tracking
            <input
              type="range"
              min={0}
              max={8}
              step={0.25}
              value={selectedLayer.props?.textTracking ?? 0}
              onChange={(event) =>
                setLayerNumericProp(
                  selectedLayer.id,
                  "textTracking",
                  Number(event.target.value),
                )
              }
            />
          </label>
        </div>
      );
    }

    return (
      <div className="props-panel empty">
        Sem propriedades editaveis nesta camada ainda.
      </div>
    );
  };

  return (
    <section className="generator-shell">
      <aside className="gen-panel left">
        <h2>Config</h2>

        <label className="field-label">Geometria</label>
        <div className="button-grid two">
          <button
            className={state.geometry === "merkaba" ? "active" : ""}
            onClick={() => setGeometry("merkaba")}
            type="button"
          >
            Merkaba
          </button>
          <button
            className={state.geometry === "sriy" ? "active" : ""}
            onClick={() => setGeometry("sriy")}
            type="button"
          >
            Sri Yantra
          </button>
        </div>

        <label className="field-label">Layout</label>
        <div className="button-grid two">
          {LAYOUT_NAMES.map((layout, idx) => (
            <button
              key={layout}
              className={state.layoutIndex === idx ? "active" : ""}
              onClick={() => setLayoutIndex(idx)}
              type="button"
            >
              {layout}
            </button>
          ))}
        </div>

        <label className="field-label">Fonte do titulo</label>
        <div className="button-grid three">
          {(Object.keys(FONT_LABELS) as FontType[]).map((font) => (
            <button
              key={font}
              className={state.titleFont === font ? "active" : ""}
              onClick={() => setTitleFont(font)}
              type="button"
            >
              {FONT_LABELS[font]}
            </button>
          ))}
        </div>

        {layoutName === "Bebop" && (
          <>
            <label className="field-label">Painel Bebop</label>
            <div className="button-grid three">
              <button
                className={state.panelBg === "dark" ? "active" : ""}
                onClick={() => setPanelBg("dark")}
                type="button"
              >
                Dark
              </button>
              <button
                className={state.panelBg === "alt" ? "active" : ""}
                onClick={() => setPanelBg("alt")}
                type="button"
              >
                Alt
              </button>
              <button
                className={state.panelBg === "light" ? "active" : ""}
                onClick={() => setPanelBg("light")}
                type="button"
              >
                Light
              </button>
            </div>
          </>
        )}

        <label className="field-label" htmlFor="brand-input-react">
          Marca
        </label>
        <input
          id="brand-input-react"
          value={state.brand}
          onChange={(event) => setBrand(event.target.value)}
          maxLength={14}
        />

        <label className="check-row">
          <input
            type="checkbox"
            checked={state.noBrand}
            onChange={(event) => setNoBrand(event.target.checked)}
          />
          Sem marca
        </label>

        <div className="slider-list">
          <label>
            Escala {state.scale}%
            <input
              type="range"
              min={10}
              max={90}
              value={state.scale}
              onChange={(event) =>
                setRange("scale", Number(event.target.value))
              }
            />
          </label>
          <label>
            Pos X {state.posX}
            <input
              type="range"
              min={-200}
              max={200}
              value={state.posX}
              onChange={(event) => setRange("posX", Number(event.target.value))}
            />
          </label>
          <label>
            Pos Y {state.posY}
            <input
              type="range"
              min={-200}
              max={200}
              value={state.posY}
              onChange={(event) => setRange("posY", Number(event.target.value))}
            />
          </label>
          <label>
            Detalhe {state.detail}
            <input
              type="range"
              min={1}
              max={5}
              value={state.detail}
              onChange={(event) =>
                setRange("detail", Number(event.target.value))
              }
            />
          </label>
        </div>
      </aside>

      <div className="canvas-panel">
        <div className="mockup-stage">
          <img
            src="/shirt.jpg"
            className="shirt-img"
            alt=""
            aria-hidden="true"
            draggable={false}
          />
          <div
            className="art-overlay"
            style={{
              width: `${state.scale}%`,
              transform: `translateX(calc(-50% + ${state.posX}px)) translateY(${state.posY}px)`,
            }}
          >
            <svg
              viewBox="0 0 400 480"
              role="img"
              aria-label="Design preview"
              dangerouslySetInnerHTML={{ __html: artMarkup }}
            />
          </div>
        </div>
      </div>

      <aside className="gen-panel right">
        <h2>Info</h2>
        <p className="seed">{String(state.seed).padStart(5, "0")}</p>
        <p className="meta">
          {state.geometry.toUpperCase()} // {layoutName.toUpperCase()}
        </p>
        <button className="generate-btn" onClick={generateNew} type="button">
          Gerar novo
        </button>
        <label className="field-label" style={{ marginTop: 10 }}>
          Intensidade do preset
        </label>
        <div className="button-grid three">
          {(Object.keys(PRESET_INTENSITY_LABELS) as PresetIntensity[]).map(
            (intensity) => (
              <button
                key={intensity}
                className={state.presetIntensity === intensity ? "active" : ""}
                onClick={() => setPresetIntensity(intensity)}
                type="button"
              >
                {PRESET_INTENSITY_LABELS[intensity]}
              </button>
            ),
          )}
        </div>
        <div className="export-row" style={{ marginTop: 6 }}>
          <button
            className="export-btn"
            onClick={applyStylePreset}
            type="button"
          >
            Aplicar preset do layout (
            {PRESET_INTENSITY_LABELS[state.presetIntensity]})
          </button>
        </div>
        <div className="export-row" style={{ marginTop: 6 }}>
          <button
            className="export-btn"
            onClick={resetVisualState}
            type="button"
          >
            Resetar visual
          </button>
        </div>
        <div className="export-row">
          <button
            className="export-btn"
            onClick={handleExportSvg}
            type="button"
          >
            Exportar SVG
          </button>
          <button
            className="export-btn"
            onClick={handleExportPng}
            type="button"
            disabled={isExportingPng}
          >
            {isExportingPng ? "Exportando..." : "Exportar PNG"}
          </button>
        </div>
        <div className="layers-block">
          <h3>Camadas</h3>
          <div className="layers-list">
            {state.layers.map((layer, index) => (
              <div
                className={`layer-row ${state.selectedLayerId === layer.id ? "is-selected" : ""} ${draggingLayerId === layer.id ? "is-dragging" : ""} ${dropTargetLayerId === layer.id ? "is-drop-target" : ""}`}
                key={layer.id}
                onClick={() => setSelectedLayer(layer.id)}
                draggable={!layer.locked}
                onDragStart={() => handleDragStart(layer.id)}
                onDragOver={(event) => {
                  if (!draggingLayerId || draggingLayerId === layer.id) return;
                  event.preventDefault();
                  setDropTargetLayerId(layer.id);
                }}
                onDragLeave={() => {
                  if (dropTargetLayerId === layer.id) {
                    setDropTargetLayerId(null);
                  }
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  handleDropLayer(layer.id);
                }}
                onDragEnd={handleDragEnd}
              >
                <button
                  className={`layer-toggle ${layer.visible ? "is-visible" : ""}`}
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    handleToggleLayer(layer.id);
                  }}
                  disabled={layer.locked}
                  title={
                    layer.locked ? "Camada bloqueada" : "Alternar visibilidade"
                  }
                >
                  {layer.visible ? "ON" : "OFF"}
                </button>
                <span className="layer-name">{layer.label}</span>
                <button
                  className="layer-lock"
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    toggleLayerLock(layer.id);
                  }}
                  title={
                    layer.locked ? "Desbloquear camada" : "Bloquear camada"
                  }
                >
                  {layer.locked ? "🔒" : "🔓"}
                </button>
                <button
                  className="layer-move"
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    handleMoveLayer(layer.id, "up");
                  }}
                  disabled={index === 0 || layer.locked}
                  title="Mover para cima"
                >
                  ↑
                </button>
                <button
                  className="layer-move"
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    handleMoveLayer(layer.id, "down");
                  }}
                  disabled={index === state.layers.length - 1 || layer.locked}
                  title="Mover para baixo"
                >
                  ↓
                </button>
              </div>
            ))}
          </div>
          <h3 style={{ marginTop: 10 }}>Propriedades</h3>
          {renderLayerProps()}
        </div>
        <p className="hint">
          Alpha React: esta tela ja usa estado TypeScript e componentes. O
          renderer final do legado sera migrado em blocos nas proximas tasks.
        </p>
        <p className="hint shortcut-hint">
          Atalhos: G = novo seed, P = preset, R = reset visual.
        </p>
      </aside>
    </section>
  );
}
