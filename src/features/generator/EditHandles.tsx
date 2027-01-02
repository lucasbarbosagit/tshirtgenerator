import {
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { type ArtPart } from "./art";
import {
  ART_LIMIT,
  getPartBox,
  getPartStyle,
  getTurnedBox,
  joinEdges,
  limitShift,
  type Edges,
} from "./partBox";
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

/** Distancia, em pixels, que separa um clique de um arraste. */
const DRAG_START = 4;

const CORNERS = ["nw", "ne", "sw", "se"];

type Action = "move" | "resize" | "rotate";

interface Session {
  action: Action;
  /** As pecas escolhidas, como estavam no comeco do arraste. */
  items: { part: ArtPart; origin: PartEdit }[];
  /** O quadro em volta de todas, em unidades da arte. */
  box: Edges;
  tag: string;
  start: Offset;
  /** Centro do quadro na tela. */
  center: Offset;
  unitsPerPixel: number;
  /** Escolha que so vale se for um clique, e nao um arraste. */
  onClick: (() => void) | null;
}

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const getCenter = (box: Edges) => ({
  x: (box.left + box.right) / 2,
  y: (box.top + box.bottom) / 2,
});

const round = (value: number) => Math.round(value * 100) / 100;

/** Onde o quadro aparece, em porcentagem da folha. */
const getEdgesStyle = (box: Edges, artHeight: number) => ({
  left: `${(box.left / ART_WIDTH) * 100}%`,
  top: `${(box.top / artHeight) * 100}%`,
  width: `${((box.right - box.left) / ART_WIDTH) * 100}%`,
  height: `${((box.bottom - box.top) / artHeight) * 100}%`,
});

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
  selection: string[];
  /** `isAdding` soma a peca as ja escolhidas, ou tira ela dali. */
  onSelectPart: (part: string, isAdding?: boolean) => void;
  isPicking: boolean;
  /** Medida do limite; vazio quando a area da estamparia ja aparece. */
  limitLabel: string | null;
  /** Clique duplo: abre a peca com o cursor no texto. */
  onEditText: (part: string) => void;
}

export function EditHandles({
  generator,
  parts,
  artHeight,
  selection,
  onSelectPart,
  isPicking,
  limitLabel,
  onEditText,
}: EditHandlesProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sessionRef = useRef<Session | null>(null);
  /** O foco do clique nao pode desfazer a escolha que o clique fez. */
  const isPressing = useRef(false);
  const [guides, setGuides] = useState({ x: false, y: false });
  const { getEdit, editParts } = generator;

  const visible = parts.filter(
    (part) => !part.isBackdrop && !getEdit(part.id).isHidden,
  );
  const area = (part: ArtPart) =>
    part.w * part.h * (getEdit(part.id).scale ?? 1) ** 2;
  // As menores por cima, para nenhuma ficar presa atras de uma maior.
  const handles = [...visible].sort((a, b) => area(b) - area(a));
  const chosen = visible.filter((part) => selection.includes(part.id));
  const single = chosen.length === 1 ? chosen[0] : null;
  const groupBox =
    chosen.length > 1
      ? joinEdges(chosen.map((part) => getTurnedBox(part, getEdit(part.id))))
      : null;

  const start = (
    event: ReactPointerEvent<HTMLElement>,
    targets: ArtPart[],
    action: Action,
    onClick: Session["onClick"] = null,
  ) => {
    if (!containerRef.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const area = containerRef.current.getBoundingClientRect();
    const items = targets.map((part) => ({ part, origin: getEdit(part.id) }));
    const box = joinEdges(
      items.map(({ part, origin }) => getTurnedBox(part, origin)),
    );
    const center = getCenter(box);
    sessionRef.current = {
      action,
      items,
      box,
      onClick,
      // Tag unica por arraste: o movimento inteiro e um passo de desfazer.
      tag: `${action}:${event.timeStamp}`,
      start: { x: event.clientX, y: event.clientY },
      center: {
        x: area.left + (center.x / ART_WIDTH) * area.width,
        y: area.top + (center.y / artHeight) * area.height,
      },
      unitsPerPixel: ART_WIDTH / area.width,
    };
  };

  const press = (event: ReactPointerEvent<HTMLElement>, part: ArtPart) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    isPressing.current = true;
    const isAdding = event.shiftKey || event.ctrlKey || isPicking;
    if (chosen.includes(part)) {
      // Arrastar leva o grupo; so clicar tira a peca dele, ou deixa ela sozinha.
      start(event, chosen, "move", () => onSelectPart(part.id, isAdding));
      return;
    }
    onSelectPart(part.id, isAdding);
    // A escolha ja foi feita; so falta separar o toque do arraste.
    start(event, isAdding ? [...chosen, part] : [part], "move", () => undefined);
  };

  const shift = (items: Session["items"], x: number, y: number, tag: string) =>
    editParts(
      items.map(({ part, origin }) => ({
        id: part.id,
        values: { x: round(origin.x + x), y: round(origin.y + y) },
      })),
      tag,
    );

  const move = (event: ReactPointerEvent) => {
    const session = sessionRef.current;
    if (!session) return;
    const { items, box, tag, center, unitsPerPixel } = session;

    if (session.action === "move") {
      const dx = event.clientX - session.start.x;
      const dy = event.clientY - session.start.y;
      // Mao tremida no clique nao e arraste.
      if (session.onClick && Math.hypot(dx, dy) < DRAG_START) return;
      session.onClick = null;
      const x = Math.round(dx * unitsPerPixel);
      const y = Math.round(dy * unitsPerPixel);
      const middle = getCenter(box);
      const toCenterX = ART_WIDTH / 2 - middle.x;
      const toCenterY = artHeight / 2 - middle.y;
      const near = {
        x: Math.abs(x - toCenterX) <= SNAP,
        y: Math.abs(y - toCenterY) <= SNAP,
      };
      if (near.x !== guides.x || near.y !== guides.y) setGuides(near);
      const next = limitShift(
        box,
        near.x ? toCenterX : x,
        near.y ? toCenterY : y,
      );
      shift(items, next.x, next.y, tag);
      return;
    }

    const from = { x: session.start.x - center.x, y: session.start.y - center.y };
    const to = { x: event.clientX - center.x, y: event.clientY - center.y };
    if (session.action === "resize") {
      const scales = items.map(({ origin }) => origin.scale ?? 1);
      const ratio = clamp(
        Math.hypot(to.x, to.y) / Math.max(1, Math.hypot(from.x, from.y)),
        MIN_SCALE / Math.min(...scales),
        MAX_SCALE / Math.max(...scales),
      );
      const middle = getCenter(box);
      editParts(
        items.map(({ part, origin }, i) => {
          // No grupo, as distancias crescem junto com as pecas.
          const { cx, cy } = getPartBox(part, origin);
          return {
            id: part.id,
            values: {
              scale: round(scales[i] * ratio),
              x: round(origin.x + (cx - middle.x) * (ratio - 1)),
              y: round(origin.y + (cy - middle.y) * (ratio - 1)),
            },
          };
        }),
        tag,
      );
      return;
    }
    const turned = Math.atan2(to.y, to.x) - Math.atan2(from.y, from.x);
    const [{ part, origin }] = items;
    const rotate = tidyAngle(
      (origin.rotate ?? 0) + (turned * 180) / Math.PI,
      event.shiftKey,
    );
    editParts([{ id: part.id, values: { rotate } }], tag);
  };

  const end = () => {
    sessionRef.current?.onClick?.();
    sessionRef.current = null;
    isPressing.current = false;
    setGuides({ x: false, y: false });
  };

  const nudge = (event: ReactKeyboardEvent, part: ArtPart) => {
    const arrow = ARROWS[event.key];
    if (!arrow) return;
    event.preventDefault();
    const items = (chosen.includes(part) ? chosen : [part]).map((item) => ({
      part: item,
      origin: getEdit(item.id),
    }));
    const step = event.shiftKey ? 10 : 1;
    const next = limitShift(
      joinEdges(items.map((item) => getTurnedBox(item.part, item.origin))),
      arrow.x * step,
      arrow.y * step,
    );
    shift(items, next.x, next.y, `nudge:${items.map((item) => item.part.id).join()}`);
  };

  const grip = (name: string, action: Action, targets: ArtPart[]) => (
    <span
      key={name}
      className={`edit-grip ${name}`}
      title={
        action === "rotate"
          ? "Girar (Shift: de 15 em 15 graus)"
          : "Mudar o tamanho"
      }
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.stopPropagation();
        start(event, targets, action);
      }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    />
  );

  return (
    <div
      className="edit-handles"
      ref={containerRef}
      style={{ aspectRatio: ART_WIDTH / artHeight }}
    >
      {limitLabel && (
        <div className="edit-limit" style={getEdgesStyle(ART_LIMIT, artHeight)}>
          <span>{limitLabel}</span>
        </div>
      )}
      {guides.x && <span className="edit-guide vertical" />}
      {guides.y && <span className="edit-guide horizontal" />}
      {handles.map((part) => (
        <button
          key={part.id}
          type="button"
          className="edit-handle"
          data-selected={selection.includes(part.id) || undefined}
          title="Shift + clique seleciona várias"
          aria-label={`Mover ${part.label}`}
          style={getPartStyle(part, getEdit(part.id), artHeight)}
          onFocus={() => {
            if (!isPressing.current && !selection.includes(part.id)) {
              onSelectPart(part.id);
            }
          }}
          onPointerDown={(event) => press(event, part)}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          onDoubleClick={() => onEditText(part.id)}
          onKeyDown={(event) => nudge(event, part)}
        >
          <span>{part.label}</span>
        </button>
      ))}
      {single && (
        <div
          className="edit-frame"
          style={getPartStyle(single, getEdit(single.id), artHeight)}
        >
          {grip("rotate", "rotate", chosen)}
          {CORNERS.map((name) => grip(name, "resize", chosen))}
        </div>
      )}
      {groupBox && (
        <div className="edit-frame group" style={getEdgesStyle(groupBox, artHeight)}>
          {CORNERS.map((name) => grip(name, "resize", chosen))}
        </div>
      )}
    </div>
  );
}
