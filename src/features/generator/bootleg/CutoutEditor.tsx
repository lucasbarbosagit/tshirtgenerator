import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { OptionGroup, Slider } from "../controls";
import { openForEditing, saveEdit, type EditableCutout } from "./cutouts";
import { type BootPhoto } from "./design";

type Tool = "restore" | "erase";

const TOOLS: { value: Tool; label: string }[] = [
  { value: "restore", label: "Restaurar" },
  { value: "erase", label: "Apagar" },
];

const UNDO_LIMIT = 12;
const MIN_SIZE = 1;
const MAX_SIZE = 25;

interface CutoutEditorProps {
  photo: BootPhoto;
  onSave: (photo: BootPhoto) => void;
  onClose: () => void;
  onError: (message: string) => void;
}

function getContext(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D indisponivel");
  return context;
}

function copyCanvas(source: HTMLCanvasElement) {
  const copy = document.createElement("canvas");
  copy.width = source.width;
  copy.height = source.height;
  getContext(copy).drawImage(source, 0, 0);
  return copy;
}

/** Correcao manual do recorte: pinta de volta ou apaga partes da foto. */
export function CutoutEditor({
  photo,
  onSave,
  onClose,
  onError,
}: CutoutEditorProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const viewRef = useRef<HTMLCanvasElement>(null);
  const editRef = useRef<EditableCutout | null>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const undoRef = useRef<HTMLCanvasElement[]>([]);
  const redoRef = useRef<HTMLCanvasElement[]>([]);
  const lastRef = useRef<{ x: number; y: number } | null>(null);
  const [tool, setTool] = useState<Tool>("restore");
  const [size, setSize] = useState(6);
  const [isReady, setIsReady] = useState(false);
  const [undoCount, setUndoCount] = useState(0);
  const [redoCount, setRedoCount] = useState(0);
  const [shape, setShape] = useState({ width: 1, height: 1 });
  const [isSaving, setIsSaving] = useState(false);

  const redraw = () => {
    const view = viewRef.current;
    const edit = editRef.current;
    if (!view || !edit) return;
    const { original, mask } = edit;
    const context = getContext(view);
    context.globalCompositeOperation = "source-over";
    context.clearRect(0, 0, view.width, view.height);
    context.drawImage(mask, 0, 0);
    context.globalCompositeOperation = "source-in";
    context.drawImage(original, 0, 0);
    // A foto apagada ao fundo mostra o que ainda pode ser recuperado.
    context.globalCompositeOperation = "destination-over";
    context.globalAlpha = 0.28;
    context.drawImage(original, 0, 0);
    context.globalAlpha = 1;
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    let isCurrent = true;
    openForEditing(photo)
      .then((edit) => {
        const view = viewRef.current;
        if (!isCurrent || !view) return;
        editRef.current = edit;
        view.width = edit.original.width;
        view.height = edit.original.height;
        setShape({ width: view.width, height: view.height });
        redraw();
        setIsReady(true);
      })
      .catch(() => {
        if (!isCurrent) return;
        onError("Não foi possível abrir essa foto para corrigir");
        onClose();
      });
    return () => {
      isCurrent = false;
    };
    // Abre uma vez por foto; as funcoes do pai mudam a cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photo]);

  const toImage = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const view = event.currentTarget;
    const box = view.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width) * view.width,
      y: ((event.clientY - box.top) / box.height) * view.height,
    };
  };

  const paint = (to: { x: number; y: number }) => {
    const edit = editRef.current;
    if (!edit) return;
    const { mask } = edit;
    const from = lastRef.current ?? to;
    const context = getContext(mask);
    const radius = (Math.max(mask.width, mask.height) * size) / 200;
    context.save();
    context.globalCompositeOperation =
      tool === "restore" ? "source-over" : "destination-out";
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = "#fff";
    // Borda macia, para o retoque nao aparecer.
    context.filter = `blur(${Math.max(1, radius * 0.12).toFixed(1)}px)`;
    context.lineWidth = radius * 2;
    context.beginPath();
    context.moveTo(from.x, from.y);
    context.lineTo(to.x + 0.01, to.y);
    context.stroke();
    context.restore();
    lastRef.current = to;
    redraw();
  };

  const syncHistory = () => {
    setUndoCount(undoRef.current.length);
    setRedoCount(redoRef.current.length);
  };

  /** Troca o recorte atual pelo ultimo de uma pilha e guarda ele na outra. */
  const step = (from: HTMLCanvasElement[], to: HTMLCanvasElement[]) => {
    // Desfazer no meio de um traco deixaria metade dele para tras.
    const next = lastRef.current ? undefined : from.pop();
    if (!next || !editRef.current) return;
    to.push(editRef.current.mask);
    editRef.current.mask = next;
    syncHistory();
    redraw();
  };
  const undo = () => step(undoRef.current, redoRef.current);
  const redo = () => step(redoRef.current, undoRef.current);

  /** Circulo do tamanho exato do pincel, acompanhando o ponteiro. */
  const placeCursor = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const cursor = cursorRef.current;
    if (!cursor) return;
    cursor.hidden = false;
    cursor.style.left = `${event.clientX}px`;
    cursor.style.top = `${event.clientY}px`;
    const box = event.currentTarget.getBoundingClientRect();
    cursor.style.width = `${(Math.max(box.width, box.height) * size) / 100}px`;
  };
  const hideCursor = () => {
    if (cursorRef.current) cursorRef.current.hidden = true;
  };
  const resize = (next: number) => {
    const value = Math.max(MIN_SIZE, Math.min(MAX_SIZE, next));
    setSize(value);
    const cursor = cursorRef.current;
    if (cursor && !cursor.hidden) {
      cursor.style.width = `${(parseFloat(cursor.style.width) / size) * value}px`;
    }
  };

  const save = async () => {
    if (!editRef.current) return;
    setIsSaving(true);
    try {
      onSave(await saveEdit(photo, editRef.current));
      onClose();
    } catch (error) {
      onError(error instanceof Error ? error.message : "Falha ao salvar");
      setIsSaving(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="cutout-editor"
      aria-label="Corrigir recorte"
      onClose={onClose}
      onKeyDown={(event) => {
        event.stopPropagation();
        const key = event.key.toLowerCase();
        if (event.ctrlKey || event.metaKey) {
          if (key !== "z" && key !== "y") return;
          event.preventDefault();
          if (key === "y" || event.shiftKey) redo();
          else undo();
          return;
        }
        if (key === "[") resize(size - 1);
        if (key === "]") resize(size + 1);
      }}
    >
      <div className="cutout-stage">
        {!isReady && <p className="hint">Abrindo a foto...</p>}
        <canvas
          ref={viewRef}
          hidden={!isReady}
          style={{
            // Foto pequena cresce ate encher o espaco: da para pintar com calma.
            width: `min(100cqw, calc(100cqh * ${shape.width / shape.height}))`,
          }}
          aria-label="Pinte sobre a foto para corrigir o recorte"
          onPointerDown={(event) => {
            if (event.button !== 0 || !editRef.current) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            undoRef.current = [
              ...undoRef.current,
              copyCanvas(editRef.current.mask),
            ].slice(-UNDO_LIMIT);
            redoRef.current = [];
            syncHistory();
            lastRef.current = null;
            placeCursor(event);
            paint(toImage(event));
          }}
          onPointerMove={(event) => {
            placeCursor(event);
            if (lastRef.current) paint(toImage(event));
          }}
          onPointerUp={(event) => {
            lastRef.current = null;
            if (event.pointerType !== "mouse") hideCursor();
          }}
          onPointerCancel={() => {
            lastRef.current = null;
            hideCursor();
          }}
          onPointerLeave={hideCursor}
        />
      </div>
      <div
        ref={cursorRef}
        className="brush-cursor"
        data-tool={tool}
        aria-hidden="true"
        hidden
      />
      <div className="cutout-tools">
        <h2>Corrigir recorte</h2>
        <p className="hint">
          Pinte por cima da foto. A parte apagada é o que foi removido.
        </p>
        <div className="button-row">
          <button
            type="button"
            className="btn"
            disabled={undoCount === 0}
            title="Desfazer (Ctrl+Z)"
            onClick={undo}
          >
            ↶ Desfazer
          </button>
          <button
            type="button"
            className="btn"
            disabled={redoCount === 0}
            title="Refazer (Ctrl+Shift+Z)"
            onClick={redo}
          >
            ↷ Refazer
          </button>
        </div>
        <OptionGroup
          label="Pincel"
          options={TOOLS}
          value={tool}
          onChange={setTool}
        />
        <Slider
          label="Tamanho"
          min={MIN_SIZE}
          max={MAX_SIZE}
          value={size}
          onChange={resize}
        />
        <p className="hint">No teclado, [ diminui e ] aumenta o pincel.</p>
        <div className="button-row">
          <button type="button" className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button
            type="button"
            className="btn primary"
            disabled={!isReady || undoCount === 0 || isSaving}
            onClick={() => void save()}
          >
            {isSaving ? "Salvando..." : "Salvar"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
