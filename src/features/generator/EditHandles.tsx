import {
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { type ArtPart } from "./art";
import { ART_WIDTH } from "./renderArt";
import { type Offset } from "./types";
import { type GeneratorController } from "./useGeneratorState";

const ARROWS: Record<string, Offset> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

interface DragSession {
  part: string;
  tag: string;
  startX: number;
  startY: number;
  origin: Offset;
  unitsPerPixel: number;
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
  const dragRef = useRef<DragSession | null>(null);
  const { offsets, setPartOffset } = generator;

  const startDrag = (
    event: ReactPointerEvent<HTMLButtonElement>,
    part: string,
    origin: Offset,
  ) => {
    if (event.button !== 0 || !containerRef.current) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    onSelectPart(part);
    dragRef.current = {
      part,
      // Tag unica por arraste: o movimento inteiro e um passo de desfazer.
      tag: `drag:${part}:${event.timeStamp}`,
      startX: event.clientX,
      startY: event.clientY,
      origin,
      unitsPerPixel:
        ART_WIDTH / containerRef.current.getBoundingClientRect().width,
    };
  };

  const moveDrag = (event: ReactPointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    setPartOffset(
      drag.part,
      {
        x: Math.round(
          drag.origin.x + (event.clientX - drag.startX) * drag.unitsPerPixel,
        ),
        y: Math.round(
          drag.origin.y + (event.clientY - drag.startY) * drag.unitsPerPixel,
        ),
      },
      drag.tag,
    );
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  const nudge = (event: ReactKeyboardEvent, part: string, offset: Offset) => {
    const arrow = ARROWS[event.key];
    if (!arrow) return;
    event.preventDefault();
    const step = event.shiftKey ? 10 : 1;
    setPartOffset(
      part,
      { x: offset.x + arrow.x * step, y: offset.y + arrow.y * step },
      `nudge:${part}`,
    );
  };

  return (
    <div
      className="edit-handles"
      ref={containerRef}
      style={{ aspectRatio: ART_WIDTH / artHeight }}
    >
      {parts.map((part) => {
        const offset = offsets[part.id] ?? { x: 0, y: 0 };
        return (
          <button
            key={part.id}
            type="button"
            className="edit-handle"
            data-selected={part.id === selectedPart || undefined}
            aria-label={`Mover ${part.label}`}
            style={{
              left: `${((part.x + offset.x) / ART_WIDTH) * 100}%`,
              top: `${((part.y + offset.y) / artHeight) * 100}%`,
              width: `${(part.w / ART_WIDTH) * 100}%`,
              height: `${(part.h / artHeight) * 100}%`,
            }}
            onFocus={() => onSelectPart(part.id)}
            onPointerDown={(event) => startDrag(event, part.id, offset)}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onDoubleClick={(event) => {
              if (part.fields) onEditText(part, event.currentTarget);
            }}
            onKeyDown={(event) => nudge(event, part.id, offset)}
          >
            <span>{part.label}</span>
          </button>
        );
      })}
    </div>
  );
}
