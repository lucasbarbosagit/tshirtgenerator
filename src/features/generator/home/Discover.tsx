import { useEffect, useRef, useState, type RefObject } from "react";
import { Icon } from "../Icon";
import { STYLES } from "../styles";
import { type GeneratorState, type StyleId } from "../types";
import { getMood, type Discovery, type MoodId } from "./moods";
import { ShirtPhoto } from "./ShirtPhoto";
import { getFacts } from "./shuffle";
import "./discover.css";

/** Desenhar 28 camisetas de uma vez travaria a pagina: cada faixa espera a vez. */
function useIsNear(scrollRoot: RefObject<HTMLElement | null>) {
  const ref = useRef<HTMLElement>(null);
  const [isNear, setIsNear] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || isNear) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setIsNear(true);
      },
      { root: scrollRoot.current, rootMargin: "500px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [isNear, scrollRoot]);
  return { ref, isNear };
}

interface ChapterProps {
  chapter: Discovery["chapters"][number];
  scrollRoot: RefObject<HTMLElement | null>;
  onOpen: (state: GeneratorState) => void;
  onFindAlike: (state: GeneratorState) => void;
  onChooseStyle: (style: StyleId) => void;
}

function Chapter({
  chapter: { style, color, story, examples },
  scrollRoot,
  onOpen,
  onFindAlike,
  onChooseStyle,
}: ChapterProps) {
  const { ref, isNear } = useIsNear(scrollRoot);
  const { label } = STYLES[style];
  return (
    <section
      ref={ref}
      className="chapter"
      aria-label={label}
      style={{ backgroundColor: color }}
    >
      <ul className="chapter-shirts">
        {examples.map((state) => {
          const name = getFacts(state).subject.label;
          return (
            <li key={state.designId}>
              {isNear && (
                <>
                  <button
                    type="button"
                    className="chapter-open"
                    aria-label={`Editar: ${label}, ${name}`}
                    onClick={() => onOpen(state)}
                  >
                    <ShirtPhoto state={state} />
                  </button>
                  <button
                    type="button"
                    className="chapter-alike glass"
                    aria-label={`Mais assim: ${label}, ${name}`}
                    onClick={() => onFindAlike(state)}
                  >
                    <Icon name="similar" />
                    Mais assim
                  </button>
                </>
              )}
            </li>
          );
        })}
      </ul>
      <div className="chapter-text">
        <h3>{label}</h3>
        <div>
          <p>{story}</p>
          <button type="button" onClick={() => onChooseStyle(style)}>
            Ver mais de {label}
            <Icon name="next" />
          </button>
        </div>
      </div>
    </section>
  );
}

interface DiscoverProps extends Omit<ChapterProps, "chapter"> {
  discovery: Discovery;
  onChooseMood: (mood: MoodId) => void;
  onShowMixed: () => void;
}

/** Para quem nao sabe o nome do que procura: primeiro o gosto, depois os estilos. */
export function Discover({
  discovery: { moods, chapters },
  onChooseMood,
  onShowMixed,
  ...actions
}: DiscoverProps) {
  return (
    <div className="discover">
      <header className="discover-head">
        <h2>Qual é a sua?</h2>
        <p>Escolha pelo gosto. O nome do estilo você descobre depois.</p>
      </header>
      <ul className="moods">
        {moods.map(({ id, state }) => {
          const { label, line, color } = getMood(id);
          return (
            <li key={id}>
              <button
                type="button"
                className="mood"
                style={{ backgroundColor: color }}
                onClick={() => onChooseMood(id)}
              >
                <ShirtPhoto state={state} />
                <span className="mood-text">
                  <strong>{label}</strong>
                  {line}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <header className="discover-head">
        <h2>Os estilos, um por um</h2>
        <p>Clique em uma camiseta para editar.</p>
      </header>
      {chapters.map((chapter) => (
        <Chapter key={chapter.style} chapter={chapter} {...actions} />
      ))}
      <button type="button" className="wall-more" onClick={onShowMixed}>
        Ver tudo misturado
      </button>
    </div>
  );
}
