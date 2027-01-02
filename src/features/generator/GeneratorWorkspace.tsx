import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { checkArt } from "./checkArt";
import { useArtAssets } from "./assets";
import { EditHandles } from "./EditHandles";
import { EditorPanel } from "./EditorPanel";
import { ExportSection } from "./ExportSection";
import { HistoryStrip } from "./HistoryStrip";
import { Icon, type IconName } from "./Icon";
import { type Layer } from "./layers/layer";
import { LayersPanel } from "./layers/LayersPanel";
import { useAddImage } from "./layers/useAddImage";
import { LookView } from "./looks/LookView";
import { ShirtView } from "./looks/ShirtView";
import { Section } from "./controls";
import { Warnings } from "./panelParts";
import { getMockup, HUNG, PHOTO as FRAME } from "./mockups";
import { ART_LIMIT } from "./partBox";
import { formatCm, getPrintSize, getSheetWidth, type PrintSize } from "./printSize";
import { ART_WIDTH, getArtName, renderArt } from "./renderArt";
import { LOGO_HEIGHT } from "./logo";
import { type PrintArea } from "./types";
import { type GeneratorController } from "./useGeneratorState";
import { shareArt } from "./share/shareArt";
import { type StepId } from "./steps";
import { useZoomPan } from "./useZoomPan";
import "./generator.css";
import "./editor.css";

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

/** As medidas de `posX` e `posY` valem para a foto com esta altura. */
const PHOTO = { width: 578, height: 657.8 };

/** Abaixo disso os paineis ficam embaixo da camiseta, e nao ao lado. */
const isWide = () => window.matchMedia("(min-width: 901px)").matches;

/** Larguras de editor.css, com a folga: a camiseta fica no vao entre elas. */
const LEFT_RAIL = 116;
const LEFT_PANEL = 436;
const RIGHT_PANEL = 316;

/** A arte pronta, fora do editor. */
type Mockup = "shirt" | "look" | "3d";

const MOCKUPS: { id: Mockup; label: string; icon: IconName }[] = [
  { id: "shirt", label: "Camiseta", icon: "shirt" },
  { id: "look", label: "Look", icon: "person" },
  { id: "3d", label: "3D", icon: "cube" },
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

/** Onde a camiseta inteira cabe, em fracoes do quadro. */
const SHIRT_BOX = { centerY: 0.5, width: 0.94, height: 0.93 };

/** A foto dentro do quadro em que as medidas da estampa valem. */
const SHIRT_STYLE = {
  top: `${(HUNG.y / FRAME.height) * 100}%`,
  height: `${(HUNG.height / FRAME.height) * 100}%`,
};

export function GeneratorWorkspace({ generator }: GeneratorWorkspaceProps) {
  const { state, isFavorite, undo, redo } = generator;
  const shirt = getMockup(state);
  const artWidth = (state.scale * shirt.size) / 100;
  const artHeight =
    (artWidth * PHOTO.width * (state.kind === "logo" ? LOGO_HEIGHT : 480)) /
    ART_WIDTH /
    PHOTO.height;
  const shellRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<StepId>("models");
  /** No computador o painel da etapa fecha, para sobrar camiseta. */
  const [isPanelOpen, setIsPanelOpen] = useState(true);
  /** Baixar toma o lugar dos ajustes, na direita. */
  const [isExporting, setIsExporting] = useState(false);
  const openStep = (next: StepId) => {
    setStep(next);
    setIsPanelOpen(true);
    if (!isWide()) setIsExporting(false);
  };
  const openExport = () => {
    setMockup(null);
    setSelection([]);
    setIsExporting(true);
    if (!isWide()) setStep("adjust");
  };
  /** null: editando. */
  const [mockup, setMockup] = useState<Mockup | null>(null);
  const isArt = state.kind === "art";
  const { canvasRef, view, isPanning, zoomIn, zoomOut, resetZoom, panHandlers } =
    useZoomPan({
      // No celular a tela e pequena: abre mais perto, na estampa.
      ...(isWide()
        ? SHIRT_BOX
        : {
            centerY: shirt.top / 100 + state.posY / PHOTO.height + artHeight / 2,
            width: artWidth,
            height: artHeight,
          }),
      bars: isWide() ? 72 : 32,
      left: !isWide() ? 0 : isPanelOpen ? LEFT_PANEL : LEFT_RAIL,
      right: isWide() ? RIGHT_PANEL : 0,
    });
  const [selection, setSelection] = useState<string[]>([]);
  /** Cada clique soma uma camada: no celular nao ha Shift. */
  const [isPicking, setIsPicking] = useState(false);
  const [focus, setFocus] = useState<{ id: string; at: number } | null>(null);
  const selectPart = (id: string | null, isAdding = false) => {
    setSelection((prev) => {
      if (id === null) return [];
      if (!isAdding) return [id];
      return prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
    });
    if (id !== focus?.id) setFocus(null);
    if (id === null) return;
    setIsExporting(false);
    // No celular os ajustes sao uma aba: tocar na peca leva ate eles.
    if (isWide()) return;
    setStep("adjust");
    shellRef.current?.scrollTo(0, 0);
  };
  /** Abre a peca com o cursor no texto dela. */
  const writePart = (id: string, at = Date.now()) => {
    selectPart(id);
    setFocus({ id, at });
  };
  const [message, setMessage] = useState("");
  /** No celular o historico abre por cima da camiseta. */
  const [showsHistory, setShowsHistory] = useState(false);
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

  const { isLoading, addImages } = useAddImage(
    generator,
    (id) => selectPart(id),
    setMessage,
  );
  const addLayer = (layer: Layer) => {
    generator.addLayer(layer);
    if (layer.kind === "text" || layer.kind === "lettering") writePart(layer.id);
    else selectPart(layer.id);
  };

  const removePart = (id: string) => {
    generator.removeParts([id]);
    setSelection((prev) => prev.filter((item) => item !== id));
  };
  const removeSelected = () => {
    if (mockup) return;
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
      v: () => generator.showSide(state.side === "front" ? "back" : "front"),
      f: () => generator.toggleFavorite(state.designId),
      "+": zoomIn,
      "=": zoomIn,
      "-": zoomOut,
      "0": resetZoom,
      delete: removeSelected,
      backspace: removeSelected,
      escape: () => {
        if (mockup) setMockup(null);
        else if (isExporting) setIsExporting(false);
        else selectPart(null);
      },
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

  const isFront = state.side === "front";

  const cmPerUnit = getSheetWidth(state.scale) / ART_WIDTH;
  const limitLabel = `Limite ${formatCm({
    w: (ART_LIMIT.right - ART_LIMIT.left) * cmPerUnit,
    h: (ART_LIMIT.bottom - ART_LIMIT.top) * cmPerUnit,
  })}`;

  const artPlacement = {
    top: `${shirt.top + (state.posY / PHOTO.height) * 100}%`,
    left: `${50 + (state.posX / PHOTO.width) * 100}%`,
    width: `${artWidth * 100}%`,
    transform: "translateX(-50%)",
  };

  const undoButtons = (
    <>
      <button
        type="button"
        className="btn undo-btn"
        disabled={!generator.canUndo}
        title="Desfazer (Ctrl+Z)"
        aria-label="Desfazer"
        onClick={undo}
      >
        <Icon name="undo" />
      </button>
      <button
        type="button"
        className="btn undo-btn"
        disabled={!generator.canRedo}
        title="Refazer (Ctrl+Shift+Z)"
        aria-label="Refazer"
        onClick={redo}
      >
        <Icon name="redo" />
      </button>
    </>
  );

  return (
    <div
      ref={shellRef}
      className="generator-shell"
      data-mockup={mockup ?? undefined}
    >
      {!mockup && <EditorPanel
        generator={generator}
        step={step}
        onStepChange={openStep}
        isOpen={isPanelOpen}
        onClose={() => setIsPanelOpen(false)}
        printSize={printSize}
        isLoading={isLoading}
        onMessage={setMessage}
        onAddLayer={addLayer}
        onAddImages={addImages}
      />}

      <div className="workspace">
        <div className="toolbar" role="toolbar" aria-label="Ferramentas">
          <div className="bar bar-bottom glass" hidden={mockup !== null}>
            {undoButtons}
            <div className="zoom-controls">
              <button
                type="button"
                className="btn"
                aria-label="Diminuir zoom"
                title="Diminuir zoom (-)"
                onClick={zoomOut}
              >
                <Icon name="minus" />
              </button>
              <button
                type="button"
                className="btn zoom-value"
                title="Centralizar (0)"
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
                <Icon name="plus" />
              </button>
            </div>
          </div>
          <div className="bar bar-top">
            {mockup && (
              <div className="side-switch glass" role="group" aria-label="Mockup">
                {MOCKUPS.map(({ id, label, icon }) => (
                  <button
                    key={id}
                    type="button"
                    className="btn"
                    aria-pressed={mockup === id}
                    onClick={() => setMockup(id)}
                  >
                    <Icon name={icon} />
                    {label}
                  </button>
                ))}
              </div>
            )}
            <div className="side-switch glass" role="group" aria-label="Lado da camiseta">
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
          </div>
          {mockup ? (
            <div className="bar bar-back glass">
              <button type="button" className="btn" onClick={() => setMockup(null)}>
                <Icon name="back" />
                <span>
                  Voltar<span className="wide-text"> a editar</span>
                </span>
              </button>
            </div>
          ) : (
            <div className="bar bar-end glass">
              <button
                type="button"
                className="btn"
                title="Artes anteriores e favoritas"
                aria-label="Histórico"
                aria-pressed={showsHistory}
                onClick={() => setShowsHistory(!showsHistory)}
              >
                <Icon name="history" />
              </button>
              <button
                type="button"
                className="btn favorite-btn"
                aria-pressed={isFavorite}
                aria-label="Favoritar"
                title={isFavorite ? "Tirar dos favoritos (F)" : "Favoritar (F)"}
                onClick={() => generator.toggleFavorite(state.designId)}
              >
                <Icon name="star" isFilled={isFavorite} />
              </button>
              <button
                type="button"
                className="btn share-btn"
                title="Mandar esta arte para alguém"
                aria-label="Link da arte"
                onClick={() => void shareArt(state).then(setMessage)}
              >
                <Icon name="link" />
                <span className="wide-text">Link</span>
              </button>
              <button
                type="button"
                className="btn mockup-btn"
                onClick={() => {
                  setShowsHistory(false);
                  setMockup("shirt");
                }}
              >
                <Icon name="eye" />
                <span>
                  <span className="wide-text">Ver no </span>mockup
                </span>
              </button>
            </div>
          )}
          <button type="button" className="btn primary" onClick={openExport}>
            <Icon name="download" />
            {mockup ? "Baixar arte" : "Baixar"}
          </button>
        </div>

        {mockup && (
          <div className="canvas-panel">
            {mockup === "shirt" && <ShirtView state={state} onMessage={setMessage} />}
            {mockup === "look" && <LookView state={state} onMessage={setMessage} />}
            {mockup === "3d" && (
              <Suspense
                fallback={<p className="shirt-3d-status">Abrindo o 3D...</p>}
              >
                <Shirt3D
                  state={state}
                  onMessage={setMessage}
                  onFail={() => {
                    setMockup("shirt");
                    setMessage("Este navegador não conseguiu abrir o 3D");
                  }}
                />
              </Suspense>
            )}
          </div>
        )}
        <div
          hidden={mockup !== null}
          className="canvas-panel"
          ref={canvasRef}
          data-pannable
          data-panning={isPanning || undefined}
          {...panHandlers}
          onPointerDown={(event) => {
            // As pecas seguram o clique; o que chega aqui foi fora delas.
            const { target } = event;
            if (target instanceof Element && target.closest("button, input")) {
              return;
            }
            setSelection([]);
            panHandlers.onPointerDown(event);
          }}
          onDragOver={(event) => {
            if (event.dataTransfer.types.includes("Files")) event.preventDefault();
          }}
          onDrop={(event) => {
            const files = [...event.dataTransfer.files];
            if (files.length === 0) return;
            event.preventDefault();
            if (isArt) void addImages(files);
            else setMessage("Vá para o lado da arte para soltar a imagem");
          }}
        >
          {/* Na barra do celular eles ficariam escondidos pela rolagem. */}
          <div className="canvas-undo glass">{undoButtons}</div>
          <div
            className="mockup-stage"
            style={{
              transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
            }}
          >
            <img
              src={shirt.flat}
              className="shirt-img"
              style={SHIRT_STYLE}
              alt=""
              draggable={false}
            />
            <div className="art-overlay" style={artPlacement}>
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
            {state.printArea && printSize && (
              <div className="art-overlay" style={artPlacement}>
                <PrintAreaFrame
                  size={printSize}
                  area={state.printArea}
                  artHeight={art.height}
                />
              </div>
            )}
            {isArt && (
              <div className="handles-overlay" style={artPlacement}>
                <EditHandles
                  generator={generator}
                  parts={art.parts}
                  artHeight={art.height}
                  selection={selection}
                  onSelectPart={selectPart}
                  isPicking={isPicking}
                  limitLabel={
                    state.printArea || selection.length === 0 ? null : limitLabel
                  }
                  onEditText={writePart}
                />
              </div>
            )}
          </div>
        </div>

        <HistoryStrip generator={generator} isOpen={showsHistory && !mockup} />
        <p className="toast" role="status">
          {message}
        </p>
      </div>

      {!mockup && (
        <aside
          className="gen-panel right glass dense"
          aria-label={isExporting ? "Baixar" : "Ajustes"}
          data-active={step === "adjust" || undefined}
        >
          {isExporting ? (
            <>
              {warnings.length > 0 && (
                <Section title="Atenção">
                  <Warnings items={warnings} />
                </Section>
              )}
              <ExportSection
                state={state}
                onMessage={setMessage}
                onClose={() => setIsExporting(false)}
              />
            </>
          ) : (
            <LayersPanel
              generator={generator}
              parts={art.parts}
              selection={selection}
              onSelectPart={(id, isAdding) =>
                selectPart(id, isAdding || (isPicking && id !== null))
              }
              onRemovePart={removePart}
              onRemoveSelected={removeSelected}
              focus={focus}
              isPicking={isPicking}
              onPickingChange={setIsPicking}
              printSize={printSize}
              warnings={warnings}
              onSwapFigure={() =>
                openStep(state.style === "bootleg" ? "upload" : "figures")
              }
              onMessage={setMessage}
            />
          )}
        </aside>
      )}
    </div>
  );
}
