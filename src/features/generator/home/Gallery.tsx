import { useEffect, useRef, type RefObject } from "react";
import { getShirtHex } from "../shirtColors";
import { STYLES } from "../styles";
import { type GalleryEntry, type GeneratorState } from "../types";
import { Icon } from "../Icon";
import { pickColor } from "./laneColor";
import { getMood } from "./moods";
import { type Source, type Wall } from "./session";
import { ShirtPhoto } from "./ShirtPhoto";
import { getFacts } from "./shuffle";

/** Ate aqui a parede cresce sozinha; depois, so com o botao. */
const AUTO_LIMIT = 48;

const describe = (state: GeneratorState) => {
  const { style, subject } = getFacts(state);
  return [STYLES[style].label, subject.label].filter(Boolean).join(", ");
};

function getNote(source: Source) {
  if (source.kind === "alike") return `Parecidas com: ${describe(source.like)}.`;
  if (source.kind === "mood") return `${getMood(source.mood).line}.`;
  if (source.kind !== "brief" || !source.prompt) return null;
  const { understood, notes } = source.brief;
  return [`Entendi: ${understood.join(", ")}.`, ...notes].join(" ");
}

function getTitle(source: Source) {
  if (source.kind === "mine") return "Suas artes";
  if (source.kind === "alike") return "Mais assim";
  if (source.kind === "mood") return getMood(source.mood).label;
  if (source.kind === "discover") return "Descobrir";
  if (source.prompt) return `Resultado de “${source.prompt}”`;
  const { mix, style } = source.brief;
  return mix ? "Estampas prontas" : STYLES[style].label;
}

interface GalleryProps {
  wall: Wall;
  mine: GalleryEntry[];
  scrollRoot: RefObject<HTMLDivElement | null>;
  onFindAlike: (state: GeneratorState) => void;
  onMore: () => void;
  onOpen: (state: GeneratorState) => void;
  onRestore: (id: string) => void;
}

export function Gallery({
  wall,
  mine,
  scrollRoot,
  onFindAlike,
  onMore,
  onOpen,
  onRestore,
}: GalleryProps) {
  const { source, items, isDone } = wall;
  const endRef = useRef<HTMLDivElement>(null);
  const isMine = source.kind === "mine";
  const isAuto = !isDone && items.length < AUTO_LIMIT;
  const note = getNote(source);

  useEffect(() => {
    const end = endRef.current;
    if (!end || !isAuto) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) onMore();
      },
      { root: scrollRoot.current, rootMargin: "600px" },
    );
    observer.observe(end);
    return () => observer.disconnect();
  }, [isAuto, onMore, scrollRoot]);

  const cards = isMine
    ? mine.map(({ id, state }) => ({
        id,
        state,
        open: () => onRestore(id),
      }))
    : items.map((state) => ({
        id: state.designId,
        state,
        open: () => onOpen(state),
      }));

  return (
    <section className="gallery" aria-label="Estampas">
      <header className="gallery-head">
        <h2>{getTitle(source)}</h2>
        <p>Clique em uma para editar.</p>
      </header>
      {note && (
        <p className="gallery-note" role="status">
          {note}
        </p>
      )}
      <ul className="wall">
        {cards.map(({ id, state, open }, i) => (
          <li
            key={id}
            className="wall-item"
            style={{ backgroundColor: pickColor(i, getShirtHex(state.shirtColor)) }}
          >
            <button
              type="button"
              className="wall-open"
              aria-label={`Editar: ${describe(state)}`}
              onClick={open}
            >
              <ShirtPhoto state={state} />
            </button>
            <div className="wall-caption glass">
              <span>{describe(state)}</span>
              {state.style !== "blank" && (
                <button
                  type="button"
                  aria-label={`Mais assim: ${describe(state)}`}
                  onClick={() => onFindAlike(state)}
                >
                  <Icon name="similar" />
                  Mais assim
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
      <div ref={endRef} />
      {!isDone && !isAuto && (
        <button type="button" className="wall-more" onClick={onMore}>
          Mostrar mais
        </button>
      )}
    </section>
  );
}
