import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { type ArtPart } from "../art";
import { Icon } from "../Icon";
import { type GeneratorController } from "../useGeneratorState";
import { describePart } from "./describePart";
import { listRows, moveRow } from "./order";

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
}

export function LayerList({
  generator,
  parts,
  selection,
  onSelectPart,
}: LayerListProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const { getEdit } = generator;
  const removed = parts.filter(({ id }) => getEdit(id).isRemoved);
  const rows = listRows(generator, parts);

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
        moveRow(generator, parts, from, drag.to > from ? drag.to - 1 : drag.to);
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
          const { name, icon } = describePart(generator.state, part);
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
                className="part-row"
                aria-pressed={selection.includes(part.id)}
                {...dragProps(part.id, false)}
                aria-label={name === part.label ? name : `${part.label}: ${name}`}
                title={`${part.label}. Shift + clique soma à seleção`}
                onClick={(event) =>
                  onSelectPart(part.id, event.shiftKey || event.ctrlKey)
                }
              >
                <Icon name={icon} />
                <span>{name}</span>
              </button>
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
                <Icon name={isHidden ? "eyeOff" : "eye"} />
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
