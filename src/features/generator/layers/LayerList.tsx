import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { type ArtPart } from "../art";
import { type GeneratorController } from "../useGeneratorState";

/** Distancia, em pixels, que separa um clique de um arraste. */
const DRAG_START = 4;

interface Drag {
  id: string;
  startY: number;
  isMoving: boolean;
  /** Posicao em que a camada cai, na ordem da lista. */
  to: number;
}

interface LayerListProps {
  generator: GeneratorController;
  /** De tras para frente, como na arte. */
  parts: ArtPart[];
  selection: string[];
  onSelectPart: (part: string | null, isAdding?: boolean) => void;
  onRemove: (part: string) => void;
}

export function LayerList({
  generator,
  parts,
  selection,
  onSelectPart,
  onRemove,
}: LayerListProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const { getEdit } = generator;
  const removed = parts.filter(({ id }) => getEdit(id).isRemoved);
  /** Da frente para tras, como a lista mostra. */
  const rows = parts.filter(({ id }) => !getEdit(id).isRemoved).reverse();

  const move = (from: number, to: number) => {
    if (from === to) return;
    const ids = rows.map(({ id }) => id);
    ids.splice(to, 0, ...ids.splice(from, 1));
    ids.reverse();
    // As removidas guardam o lugar, para voltarem onde estavam.
    generator.setOrder(
      parts.map(({ id }) => (getEdit(id).isRemoved ? id : (ids.shift() ?? id))),
    );
  };

  const findTarget = (y: number) => {
    const items = [...(listRef.current?.children ?? [])];
    return items.filter((item) => {
      const box = item.getBoundingClientRect();
      return y > box.top + box.height / 2;
    }).length;
  };

  const dragProps = (id: string, isHandle: boolean) => ({
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
      // No toque, o nome da camada rola a lista: so a alca arrasta.
      if (event.button !== 0 || (!isHandle && event.pointerType !== "mouse")) {
        return;
      }
      event.currentTarget.setPointerCapture(event.pointerId);
      setDrag({ id, startY: event.clientY, isMoving: false, to: 0 });
    },
    onPointerMove: (event: ReactPointerEvent<HTMLElement>) => {
      if (!drag) return;
      const isMoving =
        drag.isMoving || Math.abs(event.clientY - drag.startY) >= DRAG_START;
      if (isMoving) setDrag({ ...drag, isMoving, to: findTarget(event.clientY) });
    },
    onPointerUp: () => {
      if (drag?.isMoving) {
        const from = rows.findIndex((part) => part.id === drag.id);
        move(from, drag.to > from ? drag.to - 1 : drag.to);
      }
      setDrag(null);
    },
    onPointerCancel: () => setDrag(null),
  });

  return (
    <>
      <ul
        ref={listRef}
        className="parts-list"
        aria-label="Camadas, da frente para trás"
        data-dragging={drag?.isMoving || undefined}
      >
        {rows.map((part, i) => {
          const isHidden = getEdit(part.id).isHidden ?? false;
          const isLast = i === rows.length - 1;
          const drop = !drag?.isMoving
            ? undefined
            : drag.to === i
              ? "before"
              : isLast && drag.to === rows.length
                ? "after"
                : undefined;
          return (
            <li
              key={part.id}
              data-hidden={isHidden || undefined}
              data-dragged={(drag?.isMoving && drag.id === part.id) || undefined}
              data-drop={drop}
            >
              <span
                className="drag-handle"
                title="Arraste para mudar a ordem"
                aria-hidden="true"
                {...dragProps(part.id, true)}
              >
                ⠿
              </span>
              <button
                type="button"
                className="icon-btn"
                aria-pressed={!isHidden}
                aria-label={`${isHidden ? "Mostrar" : "Esconder"} ${part.label}`}
                title={isHidden ? "Mostrar" : "Esconder"}
                onClick={() =>
                  generator.editPart(part.id, { isHidden: !isHidden })
                }
              >
                {isHidden ? "○" : "●"}
              </button>
              <button
                type="button"
                className="part-row"
                aria-pressed={selection.includes(part.id)}
                {...dragProps(part.id, false)}
                title="Shift + clique soma à seleção"
                onClick={(event) =>
                  onSelectPart(part.id, event.shiftKey || event.ctrlKey)
                }
              >
                {part.label}
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label={`Trazer ${part.label} para frente`}
                title="Trazer para frente"
                disabled={i === 0}
                onClick={() => move(i, i - 1)}
              >
                ↑
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label={`Mandar ${part.label} para trás`}
                title="Mandar para trás"
                disabled={isLast}
                onClick={() => move(i, i + 1)}
              >
                ↓
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label={`Remover ${part.label}`}
                title="Remover (Delete)"
                onClick={() => onRemove(part.id)}
              >
                ✕
              </button>
            </li>
          );
        })}
      </ul>
      {removed.length > 0 && (
        <div className="removed-parts" role="group" aria-label="Peças removidas">
          <span className="field-label">Removidas: clique para devolver</span>
          <div>
            {removed.map((part) => (
              <button
                key={part.id}
                type="button"
                className="btn"
                onClick={() => {
                  generator.editPart(part.id, {
                    isHidden: false,
                    isRemoved: false,
                  });
                  onSelectPart(part.id);
                }}
              >
                + {part.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
