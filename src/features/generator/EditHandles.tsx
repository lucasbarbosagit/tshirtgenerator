import {
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { type ArtPart } from "./art";
import { getPartBox, getPartStyle, keepInside } from "./partBox";
import { ART_WIDTH } from "./renderArt";
import { type Offset, type PartEdit } from "./types";
import { type GeneratorController } from "./useGeneratorState";

const ARROWS: Record<string, Offset> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

/** Distancia em que a peca gruda no centro da arte. */
const SNAP = 4;
const SNAP_ANGLE = 4;
const MIN_SCALE = 0.1;
const MAX_SCALE = 6;

const GRIPS = ["rotate", "nw", "ne", "sw", "se"];

type Action = "move" | "resize" | "rotate";

interface Session {
  action: Action;
  part: ArtPart;
  tag: string;
  start: Offset;
  origin: PartEdit;
  /** Centro da peca na tela. */
  center: Offset;
  unitsPerPixel: number;
}

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

/** Angulo de -180 a 180, grudando em 0, 90 e 180. */
function tidyAngle(value: number, isStepped: boolean) {
  const turn = ((((value + 180) % 360) + 360) % 360) - 180;
  if (isStepped) return Math.round(turn / 15) * 15;
  const right = Math.round(turn / 90) * 90;
  return Math.abs(turn - right) < SNAP_ANGLE ? right : Math.round(turn);
}

interface EditHandlesProps {
  generator: GeneratorController;
  parts: ArtPart[];
  artHeight: number;
  selectedPart: string | null;
  onSelectPart: (part: string) => void;
  onEditText: (part: ArtPart, anchor: HTMLElement) => void;
}

export function EditHandles({
  generator,
  parts,
  artHeight,
  selectedPart,
  onSelectPart,
  onEditText,
}: EditHandlesProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sessionRef = useRef<Session | null>(null);
  const [guides, setGuides] = useState({ x: false, y: false });
  const { getEdit, editPart } = generator;

  const start = (
    event: ReactPointerEvent<HTMLElement>,
    part: ArtPart,
    action: Action,
  ) => {
    if (event.button !== 0 || !containerRef.current) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    onSelectPart(part.id);
    const area = containerRef.current.getBoundingClientRect();
    const origin = getEdit(part.id);
    const { cx, cy } = getPartBox(part, origin);
    sessionRef.current = {
      action,
      part,
      // Tag unica por arraste: o movimento inteiro e um passo de desfazer.
      tag: `${action}:${part.id}:${event.timeStamp}`,
      start: { x: event.clientX, y: event.clientY },
      origin,
      center: {
        x: area.left + (cx / ART_WIDTH) * area.width,
        y: area.top + (cy / artHeight) * area.height,
      },
      unitsPerPixel: ART_WIDTH / area.width,
    };
  };

  const move = (event: ReactPointerEvent) => {
    const session = sessionRef.current;
    if (!session) return;
    const { part, tag, origin, center, unitsPerPixel } = session;

    if (session.action === "move") {
      const x = Math.round(
        origin.x + (event.clientX - session.start.x) * unitsPerPixel,
      );
      const y = Math.round(
        origin.y + (event.clientY - session.start.y) * unitsPerPixel,
      );
      const toCenterX = ART_WIDTH / 2 - (part.x + part.w / 2);
      const toCenterY = artHeight / 2 - (part.y + part.h / 2);
      const near = {
        x: Math.abs(x - toCenterX) <= SNAP,
        y: Math.abs(y - toCenterY) <= SNAP,
      };
      if (near.x !== guides.x || near.y !== guides.y) setGuides(near);
      editPart(
        part.id,
        keepInside(
          part,
          { x: near.x ? toCenterX : x, y: near.y ? toCenterY : y },
          artHeight,
        ),
        tag,
      );
      return;
    }

    const from = { x: session.start.x - center.x, y: session.start.y - center.y };
    const to = { x: event.clientX - center.x, y: event.clientY - center.y };
    if (session.action === "resize") {
      const ratio =
        Math.hypot(to.x, to.y) / Math.max(1, Math.hypot(from.x, from.y));
      const scale = clamp((origin.scale ?? 1) * ratio, MIN_SCALE, MAX_SCALE);
      editPart(part.id, { scale: Math.round(scale * 100) / 100 }, tag);
      return;
    }
    const turned = Math.atan2(to.y, to.x) - Math.atan2(from.y, from.x);
    const rotate = tidyAngle(
      (origin.rotate ?? 0) + (turned * 180) / Math.PI,
      event.shiftKey,
    );
    editPart(part.id, { rotate }, tag);
  };

  const end = () => {
    sessionRef.current = null;
    setGuides({ x: false, y: false });
  };

  const nudge = (event: ReactKeyboardEvent, part: ArtPart) => {
    const arrow = ARROWS[event.key];
    if (!arrow) return;
    event.preventDefault();
    const { x, y } = getEdit(part.id);
    const step = event.shiftKey ? 10 : 1;
    editPart(
      part.id,
      keepInside(
        part,
        { x: x + arrow.x * step, y: y + arrow.y * step },
        artHeight,
      ),
      `nudge:${part.id}`,
    );
  };

  const visible = parts.filter(
    (part) => !part.isBackdrop && !getEdit(part.id).isHidden,
  );
  const area = (part: ArtPart) =>
    part.w * part.h * (getEdit(part.id).scale ?? 1) ** 2;
  // As menores por cima, para nenhuma ficar presa atras de uma maior.
  const handles = [...visible].sort((a, b) => area(b) - area(a));
  const selected = visible.find((part) => part.id === selectedPart);

  return (
    <div
      className="edit-handles"
      ref={containerRef}
      style={{ aspectRatio: ART_WIDTH / artHeight }}
    >
      {guides.x && <span className="edit-guide vertical" />}
      {guides.y && <span className="edit-guide horizontal" />}
      {handles.map((part) => (
        <button
          key={part.id}
          type="button"
          className="edit-handle"
          data-selected={part.id === selectedPart || undefined}
          aria-label={`Mover ${part.label}`}
          style={getPartStyle(part, getEdit(part.id), artHeight)}
          onFocus={() => onSelectPart(part.id)}
          onPointerDown={(event) => start(event, part, "move")}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          onDoubleClick={(event) => onEditText(part, event.currentTarget)}
          onKeyDown={(event) => nudge(event, part)}
        >
          <span>{part.label}</span>
        </button>
      ))}
      {selected && (
        <div
          className="edit-frame"
          style={getPartStyle(selected, getEdit(selected.id), artHeight)}
        >
          {GRIPS.map((grip) => {
            const action = grip === "rotate" ? "rotate" : "resize";
            return (
              <span
                key={grip}
                className={`edit-grip ${grip}`}
                title={
                  action === "rotate"
                    ? "Girar (Shift: de 15 em 15 graus)"
                    : "Mudar o tamanho"
                }
                onPointerDown={(event) => start(event, selected, action)}
                onPointerMove={move}
                onPointerUp={end}
                onPointerCancel={end}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
