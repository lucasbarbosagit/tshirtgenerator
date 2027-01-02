import { useEffect, useLayoutEffect, useRef, type PointerEvent } from "react";
import gsap from "gsap";
import { STYLES } from "../styles";
import { type Garment } from "./garment";
import { getFacts } from "./shuffle";

export interface Row {
  items: Garment[];
  /** Posicao da camiseta do centro. */
  at: number;
  /** Posicao que estava no centro antes, na lista de agora. */
  from: number;
}

/** Largura das faixas, em camisetas abertas. */
const CENTER = 0.98;
const SIDE = 0.66;
/** Tamanho das dobradas. */
const REST = 0.9;
/** A partir daqui o gesto e arrastar, e nao clicar. */
const DRAG_START = 6;
const DRAG_MIN = 40;

const isCalm = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Lugar da faixa a `offset` passos do centro. */
function getPlace(offset: number) {
  if (offset === 0) return { "--x": -CENTER / 2, "--w": CENTER };
  const near = CENTER / 2 + (Math.abs(offset) - 1) * SIDE;
  return { "--x": offset > 0 ? near : -near - SIDE, "--w": SIDE };
}

const getPose = (isCenter: boolean) =>
  isCenter ? { scale: 1, "--open": 1 } : { scale: REST, "--open": 0 };

interface ShirtReelProps {
  row: Row;
  onChoose: (index: number) => void;
  /** Parou: as camisetas que sairam da tela podem ir embora. */
  onSettled: () => void;
}

/** A do centro aberta no cabide; as outras guardadas, cada uma na sua cor. */
export function ShirtReel({ row, onChoose, onSettled }: ShirtReelProps) {
  const lineRef = useRef<HTMLDivElement>(null);
  const drag = useRef({ id: -1, startX: 0, moved: 0 });
  const { items, at, from } = row;

  useLayoutEffect(() => {
    const line = lineRef.current;
    if (!line) return;
    const isRun = at !== from;
    const calm = isCalm();
    const duration = calm ? 0 : 0.6 + Math.min(4, Math.abs(at - from)) * 0.13;
    const run = gsap.timeline({
      // A camiseta nova chega a placa de video antes de a fila andar.
      delay: isRun ? 0.05 : 0,
      defaults: { duration, ease: "power3.inOut", overwrite: "auto" },
    });
    run.to(line, { x: 0 }, 0);
    [...line.children].forEach((lane, i) => {
      const garment = lane.firstElementChild;
      if (!lane.hasAttribute("data-hung")) {
        gsap.set(lane, { ...getPlace(i - from), opacity: isRun || i === from ? 1 : 0 });
        gsap.set(garment, getPose(i === from));
        lane.setAttribute("data-hung", "");
      }
      run.to(lane, getPlace(i - at), 0);
      run.to(lane, { opacity: 1, duration: calm ? 0 : 0.3 }, 0);
      if (i === at) {
        // Chega dobrada e abre no fim do caminho.
        const wait = isRun ? duration * 0.4 : 0;
        run.to(garment, { scale: 1 }, 0);
        run.to(
          garment,
          { "--open": 1, duration: duration - wait, ease: "power2.out" },
          wait,
        );
      } else {
        run.to(garment, { scale: REST, rotation: 0 }, 0);
        run.to(garment, { "--open": 0, duration: duration * 0.6 }, 0);
      }
      if (i !== at || calm) return;
      // No cabide, o tecido fica para tras e balanca ao parar.
      run.to(
        garment,
        isRun
          ? { rotation: Math.sign(at - from) * -2.5, ease: "sine.inOut" }
          : { rotation: 0, duration: 1.1, ease: "elastic.out(1, 0.45)" },
        0,
      );
    });
    if (isRun) run.call(onSettled, undefined, duration);
    return () => {
      run.kill();
    };
  }, [at, from, items, onSettled]);

  useEffect(() => {
    const line = lineRef.current;
    return () => {
      if (line) gsap.killTweensOf([line, ...line.querySelectorAll("*")]);
    };
  }, []);

  /** A dobrada chega um pouco mais perto. */
  const peek = (lane: HTMLElement, index: number, isOpen: boolean) => {
    if (index === at || at !== from || isCalm()) return;
    gsap.to(lane.firstElementChild, {
      scale: isOpen ? 0.94 : REST,
      duration: 0.35,
      ease: "power3.out",
      overwrite: "auto",
    });
  };

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || at !== from) return;
    drag.current = { id: event.pointerId, startX: event.clientX, moved: 0 };
  };

  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    const { id, startX, moved } = drag.current;
    if (id !== event.pointerId) return;
    const distance = event.clientX - startX;
    if (moved === 0 && Math.abs(distance) < DRAG_START) return;
    if (moved === 0) event.currentTarget.setPointerCapture(id);
    drag.current.moved = distance;
    gsap.set(event.currentTarget, { x: distance });
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    const { id, moved } = drag.current;
    if (id !== event.pointerId) return;
    drag.current.id = -1;
    if (moved === 0) return;
    const shirt = event.currentTarget.children[at].clientWidth / CENTER;
    // A vizinha esta a meia faixa larga e meia estreita do centro.
    const extra = Math.abs(moved) / shirt - (CENTER + SIDE) / 2;
    const steps =
      Math.abs(moved) < DRAG_MIN ? 0 : 1 + Math.max(0, Math.round(extra / SIDE));
    const target = at - Math.sign(moved) * steps;
    const index = Math.min(items.length - 1, Math.max(0, target));
    if (index === at || event.type === "pointercancel") {
      gsap.to(event.currentTarget, { x: 0, duration: 0.3, ease: "power3.out" });
    } else {
      onChoose(index);
    }
  };

  return (
    <div className="reel">
      <div
        className="reel-line"
        ref={lineRef}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={(event) => {
          // O clique que sobra no fim do arrasto nao escolhe nada.
          if (drag.current.moved !== 0) event.stopPropagation();
          drag.current.moved = 0;
        }}
      >
        {items.map(({ key, state, picture, color }, i) => {
          const facts = getFacts(state);
          const name = [STYLES[facts.style].label, facts.subject.label, facts.title]
            .filter(Boolean)
            .join(", ");
          return (
            <button
              key={key}
              type="button"
              className="lane"
              style={{ backgroundColor: color }}
              aria-label={i === at ? `Editar: ${name}` : `Trazer para o centro: ${name}`}
              tabIndex={Math.abs(i - at) > 2 ? -1 : undefined}
              onClick={() => onChoose(i)}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") peek(event.currentTarget, i, true);
              }}
              onPointerLeave={(event) => peek(event.currentTarget, i, false)}
            >
              <span
                className="garment"
                ref={(node) => {
                  if (node && picture.parentNode !== node) node.replaceChildren(picture);
                }}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
