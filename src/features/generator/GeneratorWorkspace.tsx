import { useEffect, useMemo, useState } from "react";
import { useArtAssets } from "./assets";
import { TextHotspots, TextPopover } from "./brutal/TextEditing";
import { ConfigPanel } from "./ConfigPanel";
import { EditHandles } from "./EditHandles";
import { EditSection } from "./EditSection";
import { ExportSection } from "./ExportSection";
import { HistoryStrip } from "./HistoryStrip";
import { showMainArt } from "./presets";
import { getArtName, renderArt, type ArtPart } from "./renderArt";
import { SeedField } from "./SeedField";
import { type GeneratorController } from "./useGeneratorState";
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

interface GeneratorWorkspaceProps {
  generator: GeneratorController;
}

export function GeneratorWorkspace({ generator }: GeneratorWorkspaceProps) {
  const { state, isFavorite, undo, redo } = generator;
  const { canvasRef, view, isPanning, zoomIn, zoomOut, resetZoom, panHandlers } =
    useZoomPan();
  const [isEditing, setIsEditing] = useState(false);
  const [selectedPart, setSelectedPart] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [textEdit, setTextEdit] = useState<{
    partId: string;
    left: number;
    top: number;
  } | null>(null);

  const assets = useArtAssets(state, "preview");
  const art = useMemo(
    () => renderArt(state, { ...assets, background: false }),
    [assets, state],
  );
  // Objeto estavel: o React so reescreve o SVG quando a arte muda.
  const artHtml = useMemo(() => ({ __html: art.markup }), [art.markup]);

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(""), 3000);
    return () => window.clearTimeout(timer);
  }, [message]);

  useEffect(() => {
    const shortcuts: Record<string, () => void> = {
      g: () => generator.generate(),
      r: generator.resetVisualState,
      e: () => setIsEditing((prev) => !prev),
      v: () => generator.showSide(state.side === "front" ? "back" : "front"),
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

  const editedPart = textEdit
    ? art.parts.find((part) => part.id === textEdit.partId)
    : undefined;

  const openTextEditor = (part: ArtPart, anchor: HTMLElement) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const area = canvas.getBoundingClientRect();
    const box = anchor.getBoundingClientRect();
    const width = 280;
    const height = 80 + 60 * (part.fields?.length ?? 1);
    const clamp = (value: number, max: number) =>
      Math.max(8, Math.min(max, value));
    // Ao lado da peca quando ha espaco, para nao esconder o que muda.
    const right = box.right - area.left + 12;
    setTextEdit({
      partId: part.id,
      left:
        right + width < area.width
          ? right
          : clamp(box.left - area.left - width - 12, area.width - width - 8),
      top: clamp(box.top - area.top, area.height - height - 8),
    });
  };

  const isFront = state.side === "front";
  const mainArt = showMainArt(state);

  const artPlacement = {
    width: `${state.scale}%`,
    transform: `translate(calc(-50% + ${state.posX}px), ${state.posY}px)`,
  };

  return (
    <div className="generator-shell">
      <ConfigPanel generator={generator} onMessage={setMessage} />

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
          <div className="side-switch" role="group" aria-label="Lado da camiseta">
            <button
              type="button"
              className="btn"
              aria-pressed={isFront}
              title="Trocar de lado (V)"
              onClick={() => generator.showSide("front")}
            >
              Frente
            </button>
            <button
              type="button"
              className="btn"
              aria-pressed={!isFront}
              title="Trocar de lado (V)"
              onClick={() => generator.showSide("back")}
            >
              Costas
            </button>
          </div>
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
              src={isFront ? "/shirt.jpg" : "/shirt-back.webp"}
              className="shirt-img"
              alt=""
              draggable={false}
            />
            <div className="art-overlay" style={artPlacement}>
              <svg
                viewBox={`0 0 400 ${art.height}`}
                role="img"
                aria-label={`${isFront ? "Frente" : "Costas"}: ${
                  state.kind === "none" ? "sem estampa" : getArtName(state)
                }`}
                dangerouslySetInnerHTML={artHtml}
              />
            </div>
            {!isEditing && (
              <div className="handles-overlay" style={artPlacement}>
                <TextHotspots
                  parts={art.parts}
                  artHeight={art.height}
                  offsets={generator.offsets}
                  onEditText={openTextEditor}
                />
              </div>
            )}
            {isEditing && (
              <div className="handles-overlay" style={artPlacement}>
                <EditHandles
                  generator={generator}
                  parts={art.parts}
                  artHeight={art.height}
                  selectedPart={selectedPart}
                  onSelectPart={setSelectedPart}
                  onEditText={openTextEditor}
                />
              </div>
            )}
          </div>
          {textEdit && editedPart?.fields && (
            <TextPopover
              key={editedPart.id}
              generator={generator}
              part={editedPart}
              fields={editedPart.fields}
              left={textEdit.left}
              top={textEdit.top}
              onClose={() => setTextEdit(null)}
            />
          )}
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
          <SeedField seed={mainArt.seed} onCommit={generator.generate} />
          <button
            type="button"
            className="generate-btn"
            title="Nova seed (G)"
            onClick={() => generator.generate()}
          >
            Gerar novo
          </button>
        </section>

        {isEditing && state.kind === "art" && (
          <EditSection
            generator={generator}
            parts={art.parts}
            selectedPart={selectedPart}
            onSelectPart={setSelectedPart}
          />
        )}
        <ExportSection state={state} onMessage={setMessage} />
      </aside>
    </div>
  );
}
