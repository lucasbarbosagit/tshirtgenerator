import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { checkArt } from "./checkArt";
import { useArtAssets } from "./assets";
import { type ArtPart } from "./art";
import { TextHotspots, TextPopover } from "./TextEditing";
import { EditHandles } from "./EditHandles";
import { EditorPanel } from "./EditorPanel";
import { HistoryStrip } from "./HistoryStrip";
import { LayersPanel } from "./layers/LayersPanel";
import { useAddImage } from "./layers/useAddImage";
import { LookView } from "./looks/LookView";
import { getMockup } from "./mockups";
import { ART_LIMIT } from "./partBox";
import { formatCm, getPrintSize, getSheetWidth, type PrintSize } from "./printSize";
import { ART_WIDTH, getArtName, renderArt } from "./renderArt";
import { type PrintArea } from "./types";
import { type GeneratorController } from "./useGeneratorState";
import { type StepId } from "./steps";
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

// O 3D pesa: so carrega quando alguem abre.
const Shirt3D = lazy(() => import("./shirt3d/Shirt3D"));

/** So a foto de estudio aceita edicao; look e 3D sao para ver. */
type View = "studio" | "look" | "3d";

const VIEWS: { id: View; label: string }[] = [
  { id: "studio", label: "Foto" },
  { id: "look", label: "Look" },
  { id: "3d", label: "3D" },
];

/** Contorno do limite da estamparia, em volta do que leva tinta. */
function PrintAreaFrame({
  size: { box, cmPerUnit },
  area,
  artHeight,
}: {
  size: PrintSize;
  area: PrintArea;
  artHeight: number;
}) {
  const w = area.w / cmPerUnit;
  const h = area.h / cmPerUnit;
  return (
    <div
      className="print-area"
      style={{ aspectRatio: ART_WIDTH / artHeight }}
    >
      <div
        style={{
          left: `${((box.x + box.w / 2 - w / 2) / ART_WIDTH) * 100}%`,
          top: `${((box.y + box.h / 2 - h / 2) / artHeight) * 100}%`,
          width: `${(w / ART_WIDTH) * 100}%`,
          height: `${(h / artHeight) * 100}%`,
        }}
      >
        <span>{formatCm(area)}</span>
      </div>
    </div>
  );
}

interface GeneratorWorkspaceProps {
  generator: GeneratorController;
}

export function GeneratorWorkspace({ generator }: GeneratorWorkspaceProps) {
  const { state, isFavorite, undo, redo } = generator;
  const { canvasRef, view, isPanning, zoomIn, zoomOut, resetZoom, panHandlers } =
    useZoomPan();
  const [wantsEditing, setWantsEditing] = useState(false);
  const [selection, setSelection] = useState<string[]>([]);
  /** Cada clique soma uma camada: no celular nao ha Shift. */
  const [isPicking, setIsPicking] = useState(false);
  const selectPart = (id: string | null, isAdding = false) =>
    setSelection((prev) => {
      if (id === null) return [];
      if (!isAdding) return [id];
      return prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
    });
  const [message, setMessage] = useState("");
  const [step, setStep] = useState<StepId>("art");
  /** No celular o historico abre por cima da camiseta. */
  const [showsHistory, setShowsHistory] = useState(false);
  const mockup = getMockup(state);
  const [preview, setPreview] = useState<View>("studio");
  const isStudio = preview === "studio";
  // Do zero nao tem outro modo: o painel de camadas fica sempre aberto.
  const isBlank = state.style === "blank";
  const isEditing =
    state.kind === "art" && isStudio && (wantsEditing || isBlank);
  const isLayer = (id: string) => state.layers.some((layer) => layer.id === id);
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
  const warnings = useMemo(
    () => checkArt(state, art, assets.layerImages),
    [art, assets, state],
  );
  const printSize = useMemo(() => getPrintSize(state, art), [art, state]);
  // Objeto estavel: o React so reescreve o SVG quando a arte muda.
  const artHtml = useMemo(() => ({ __html: art.markup }), [art.markup]);

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(""), 3000);
    return () => window.clearTimeout(timer);
  }, [message]);

  // As pecas so podem ser arrastadas na vista plana.
  const toggleEditing = () => {
    if (!isEditing) setPreview("studio");
    setWantsEditing(!isEditing);
  };
  const openPreview = (next: View) => {
    if (next !== "studio") {
      setWantsEditing(false);
      setTextEdit(null);
    }
    setPreview(next);
  };

  const { isLoading, addImages } = useAddImage(
    generator,
    (id) => {
      setPreview("studio");
      setWantsEditing(true);
      setSelection([id]);
    },
    setMessage,
  );

  const removePart = (id: string) => {
    generator.removeParts([id]);
    setSelection((prev) => prev.filter((item) => item !== id));
  };
  const removeSelected = () => {
    if (!isEditing) return;
    // So o que existe nesta arte: trocar de composicao muda as pecas.
    const chosen = art.parts.filter(
      ({ id }) => selection.includes(id) && !generator.getEdit(id).isRemoved,
    );
    generator.removeParts(chosen.map(({ id }) => id));
    setSelection([]);
  };

  useEffect(() => {
    const shortcuts: Record<string, () => void> = {
      g: () => generator.generate(),
      r: generator.resetVisualState,
      e: () => toggleEditing(),
      v: () => generator.showSide(state.side === "front" ? "back" : "front"),
      f: () => generator.toggleFavorite(state.designId),
      "+": zoomIn,
      "=": zoomIn,
      "-": zoomOut,
      "0": resetZoom,
      delete: removeSelected,
      backspace: removeSelected,
      escape: () => setWantsEditing(false),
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
      // Nos controles deslizantes, apagar nao pode levar a camada.
      if (event.target instanceof HTMLInputElement && action === removeSelected) {
        return;
      }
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
    if (isLayer(part.id)) {
      setSelection([part.id]);
      setWantsEditing(true);
      // O campo so existe depois que o painel abre.
      window.setTimeout(() => document.getElementById("layer-text")?.focus());
      return;
    }
    if (!part.fields) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const area = canvas.getBoundingClientRect();
    const box = anchor.getBoundingClientRect();
    const width = 280;
    const height = part.fields.reduce(
      (sum, field) => sum + (field.startsWith("icons") ? 290 : 60),
      80,
    );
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

  const cmPerUnit = getSheetWidth(state.scale) / ART_WIDTH;
  const limitLabel = `Limite ${formatCm({
    w: (ART_LIMIT.right - ART_LIMIT.left) * cmPerUnit,
    h: (ART_LIMIT.bottom - ART_LIMIT.top) * cmPerUnit,
  })}`;

  const artPlacement = {
    top: `${mockup.top}%`,
    width: `${state.scale * mockup.size}%`,
    transform: `translate(calc(-50% + ${state.posX}px), ${state.posY}px)`,
  };

  return (
    <div className="generator-shell">
      <EditorPanel
        generator={generator}
        step={step}
        onStepChange={setStep}
        warnings={warnings}
        printSize={printSize}
        onMessage={setMessage}
      />

      <div className="workspace">
        <div className="toolbar" role="toolbar" aria-label="Ferramentas">
          <button
            type="button"
            className="btn"
            disabled={!generator.canUndo}
            title="Desfazer (Ctrl+Z)"
            aria-label="Desfazer"
            onClick={undo}
          >
            ↶<span className="wide-only"> Desfazer</span>
          </button>
          <button
            type="button"
            className="btn"
            disabled={!generator.canRedo}
            title="Refazer (Ctrl+Shift+Z)"
            aria-label="Refazer"
            onClick={redo}
          >
            ↷<span className="wide-only"> Refazer</span>
          </button>
          <button
            type="button"
            className="btn"
            aria-pressed={isEditing}
            title="Camadas: mover, trocar e adicionar peças (E)"
            disabled={isBlank}
            onClick={toggleEditing}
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
          <button
            type="button"
            className="btn favorite-btn"
            aria-pressed={isFavorite}
            title="Favoritar (F)"
            onClick={() => generator.toggleFavorite(state.designId)}
          >
            {isFavorite ? "★ Favorita" : "☆ Favoritar"}
          </button>
          <div className="side-switch" role="group" aria-label="Visualização">
            {VIEWS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                className="btn"
                aria-pressed={preview === id}
                onClick={() => openPreview(id)}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn narrow-only"
            aria-pressed={showsHistory}
            onClick={() => setShowsHistory(!showsHistory)}
          >
            Histórico
          </button>
          <div className="zoom-controls" hidden={!isStudio}>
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
          <button
            type="button"
            className="btn primary"
            onClick={() => setStep("shirt")}
          >
            Baixar
          </button>
        </div>

        {preview === "look" && (
          <div className="canvas-panel">
            <LookView state={state} onMessage={setMessage} />
            <p className="toast" role="status">
              {message}
            </p>
          </div>
        )}
        {preview === "3d" && (
          <div className="canvas-panel">
            <Suspense
              fallback={<p className="shirt-3d-status">Abrindo o 3D...</p>}
            >
              <Shirt3D
                state={state}
                onMessage={setMessage}
                onFail={() => {
                  setPreview("studio");
                  setMessage("Este navegador não conseguiu abrir o 3D");
                }}
              />
            </Suspense>
            <p className="toast" role="status">
              {message}
            </p>
          </div>
        )}
        <div
          hidden={!isStudio}
          className="canvas-panel"
          ref={canvasRef}
          data-pannable={view.zoom > 1 || undefined}
          data-panning={isPanning || undefined}
          {...panHandlers}
          onDragOver={(event) => {
            if (event.dataTransfer.types.includes("Files")) event.preventDefault();
          }}
          onDrop={(event) => {
            const files = [...event.dataTransfer.files];
            if (files.length === 0) return;
            event.preventDefault();
            if (state.kind === "art") void addImages(files);
            else setMessage("Vá para o lado da arte para soltar a imagem");
          }}
        >
          <div
            className="mockup-stage"
            style={{
              transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
            }}
          >
            <img
              src={mockup.src}
              className="shirt-img"
              alt=""
              draggable={false}
            />
            <div
              className="art-overlay"
              style={{ ...artPlacement, mixBlendMode: mockup.blend }}
            >
              <svg
                viewBox={`${art.frame.x} ${art.frame.y} ${art.frame.w} ${art.frame.h}`}
                style={{
                  width: `${(art.frame.w / ART_WIDTH) * 100}%`,
                  marginLeft: `${(art.frame.x / ART_WIDTH) * 100}%`,
                  marginTop: `${(art.frame.y / ART_WIDTH) * 100}%`,
                }}
                role="img"
                aria-label={`${isFront ? "Frente" : "Costas"}: ${
                  state.kind === "none" ? "sem estampa" : getArtName(state)
                }`}
                dangerouslySetInnerHTML={artHtml}
              />
            </div>
            {state.printArea && printSize && (isEditing || step === "shirt") && (
              <div className="art-overlay" style={artPlacement}>
                <PrintAreaFrame
                  size={printSize}
                  area={state.printArea}
                  artHeight={art.height}
                />
              </div>
            )}
            {!isEditing && (
              <div className="handles-overlay" style={artPlacement}>
                <TextHotspots
                  parts={art.parts}
                  artHeight={art.height}
                  getEdit={generator.getEdit}
                  isLayer={isLayer}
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
                  selection={selection}
                  onSelectPart={selectPart}
                  isPicking={isPicking}
                  limitLabel={state.printArea ? null : limitLabel}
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

        <HistoryStrip generator={generator} isOpen={showsHistory} />
      </div>

      {isEditing && (
        <aside className="gen-panel right" aria-label="Camadas da arte">
          <LayersPanel
            generator={generator}
            parts={art.parts}
            selection={selection}
            onSelectPart={(id, isAdding) => selectPart(id, isAdding || (isPicking && id !== null))}
            onRemovePart={removePart}
            onRemoveSelected={removeSelected}
            isPicking={isPicking}
            onPickingChange={setIsPicking}
            printSize={printSize}
            warnings={warnings}
            isLoading={isLoading}
            onAddImages={(files) => void addImages(files)}
            onMessage={setMessage}
          />
        </aside>
      )}
    </div>
  );
}
