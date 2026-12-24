import { useEffect, useMemo, useState } from "react";
import { ConfigPanel } from "./ConfigPanel";
import { EditHandles } from "./EditHandles";
import { EditSection } from "./EditSection";
import { ExportSection } from "./ExportSection";
import { HistoryStrip } from "./HistoryStrip";
import { LayersSection } from "./LayersSection";
import { renderGeneratorArt } from "./renderer";
import { SeedField } from "./SeedField";
import { type PartId } from "./types";
import { useGeneratorState } from "./useGeneratorState";
import { useZoomPan } from "./useZoomPan";
import "./generator.css";

function isTextField(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  if (target instanceof HTMLInputElement) return target.type === "text";
  return (
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    target.isContentEditable
  );
}

export function GeneratorWorkspace() {
  const generator = useGeneratorState();
  const { state, layoutName, isFavorite, undo, redo } = generator;
  const { canvasRef, view, isPanning, zoomIn, zoomOut, resetZoom, panHandlers } =
    useZoomPan();
  const [isEditing, setIsEditing] = useState(false);
  const [selectedPart, setSelectedPart] = useState<PartId | null>(null);
  const [message, setMessage] = useState("");

  const artMarkup = useMemo(
    () => renderGeneratorArt(state, layoutName),
    [layoutName, state],
  );

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(""), 3000);
    return () => window.clearTimeout(timer);
  }, [message]);

  useEffect(() => {
    const shortcuts: Record<string, () => void> = {
      g: () => generator.generate(),
      p: generator.applyStylePreset,
      r: generator.resetVisualState,
      e: () => setIsEditing((prev) => !prev),
      f: () => generator.toggleFavorite(state.designId),
      "+": zoomIn,
      "=": zoomIn,
      "-": zoomOut,
      "0": resetZoom,
      escape: () => setIsEditing(false),
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (isTextField(event.target) || event.altKey) return;
      const key = event.key.toLowerCase();

      if (event.ctrlKey || event.metaKey) {
        if (key !== "z" && key !== "y") return;
        event.preventDefault();
        if (key === "y" || event.shiftKey) redo();
        else undo();
        return;
      }

      const action = shortcuts[key];
      if (!action || event.repeat) return;
      event.preventDefault();
      action();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const artPlacement = {
    width: `${state.scale}%`,
    transform: `translate(calc(-50% + ${state.posX}px), ${state.posY}px)`,
  };

  return (
    <div className="generator-shell">
      <ConfigPanel generator={generator} />

      <div className="workspace">
        <div className="toolbar" role="toolbar" aria-label="Ferramentas">
          <button
            type="button"
            className="btn"
            disabled={!generator.canUndo}
            title="Desfazer (Ctrl+Z)"
            onClick={undo}
          >
            ↶ Desfazer
          </button>
          <button
            type="button"
            className="btn"
            disabled={!generator.canRedo}
            title="Refazer (Ctrl+Shift+Z)"
            onClick={redo}
          >
            ↷ Refazer
          </button>
          <button
            type="button"
            className="btn"
            aria-pressed={isEditing}
            title="Mover as peças da arte (E)"
            onClick={() => setIsEditing(!isEditing)}
          >
            ✎ Editar arte
          </button>
          <div className="zoom-controls">
            <button
              type="button"
              className="btn"
              aria-label="Diminuir zoom"
              title="Diminuir zoom (-)"
              onClick={zoomOut}
            >
              −
            </button>
            <button
              type="button"
              className="btn zoom-value"
              title="Voltar a 100% (0)"
              onClick={resetZoom}
            >
              {Math.round(view.zoom * 100)}%
            </button>
            <button
              type="button"
              className="btn"
              aria-label="Aumentar zoom"
              title="Aumentar zoom (+)"
              onClick={zoomIn}
            >
              +
            </button>
          </div>
        </div>

        <div
          className="canvas-panel"
          ref={canvasRef}
          data-pannable={view.zoom > 1 || undefined}
          data-panning={isPanning || undefined}
          {...panHandlers}
        >
          <div
            className="mockup-stage"
            style={{
              transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
            }}
          >
            <img
              src="/shirt.jpg"
              className="shirt-img"
              alt=""
              draggable={false}
            />
            <div className="art-overlay" style={artPlacement}>
              <svg
                viewBox="0 0 400 480"
                role="img"
                aria-label={`Arte ${layoutName}, seed ${state.seed}`}
                dangerouslySetInnerHTML={{ __html: artMarkup }}
              />
            </div>
            {isEditing && (
              <div className="handles-overlay" style={artPlacement}>
                <EditHandles
                  generator={generator}
                  selectedPart={selectedPart}
                  onSelectPart={setSelectedPart}
                />
              </div>
            )}
          </div>
          <p className="toast" role="status">
            {message}
          </p>
        </div>

        <HistoryStrip generator={generator} />
      </div>

      <aside className="gen-panel right" aria-label="Arte atual">
        <section className="panel-section">
          <div className="section-head">
            <h2>Seed</h2>
            <button
              type="button"
              className="link-btn"
              aria-pressed={isFavorite}
              title="Favoritar (F)"
              onClick={() => generator.toggleFavorite(state.designId)}
            >
              {isFavorite ? "★ Favorita" : "☆ Favoritar"}
            </button>
          </div>
          <SeedField seed={state.seed} onCommit={generator.generate} />
          <button
            type="button"
            className="generate-btn"
            title="Nova seed (G)"
            onClick={() => generator.generate()}
          >
            Gerar novo
          </button>
        </section>

        {isEditing && (
          <EditSection
            generator={generator}
            selectedPart={selectedPart}
            onSelectPart={setSelectedPart}
          />
        )}
        <ExportSection state={state} onMessage={setMessage} />
        <LayersSection generator={generator} />
      </aside>
    </div>
  );
}
