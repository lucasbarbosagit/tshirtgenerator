import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type SetStateAction,
} from "react";
import { type GeneratorState, type StyleId } from "../types";
import { type GeneratorController } from "../useGeneratorState";
import { Gallery } from "./Gallery";
import { Icon } from "../Icon";
import { Discover } from "./Discover";
import { MIXED_BRIEF } from "./homeStyles";
import { parsePrompt } from "./parsePrompt";
import {
  createSession,
  createWall,
  growWall,
  type HomeSession,
  type Source,
} from "./session";
import { Chip, StyleBar } from "./StyleBar";
import "./home.css";

interface GalleryPageProps {
  generator: GeneratorController;
  session: HomeSession;
  onSessionChange: Dispatch<SetStateAction<HomeSession>>;
  onOpenEditor: () => void;
}

export function GalleryPage({
  generator,
  session,
  onSessionChange,
  onOpenEditor,
}: GalleryPageProps) {
  const pageRef = useRef<HTMLDivElement>(null);
  const { style, wall } = session;
  const { source } = wall;
  const isSearch = source.kind === "brief" && source.prompt !== "";
  const [draft, setDraft] = useState(isSearch ? source.prompt : "");

  // Volta do editor para o mesmo ponto.
  const startAt = useRef(session.scroll);
  useLayoutEffect(() => {
    pageRef.current?.scrollTo(0, startAt.current);
  }, []);

  const showSource = (next: Source) => {
    onSessionChange((prev) => ({ ...prev, wall: createWall(next) }));
    pageRef.current?.scrollTo(0, 0);
  };

  const leave = () => {
    const scroll = pageRef.current?.scrollTop ?? 0;
    onSessionChange((prev) => ({ ...prev, scroll }));
    onOpenEditor();
  };

  const chooseStyle = (next: StyleId | null) => {
    setDraft("");
    onSessionChange((prev) => ({ ...createSession(next), id: prev.id }));
    pageRef.current?.scrollTo(0, 0);
  };

  const open = (state: GeneratorState) => {
    generator.openDesign(state);
    leave();
  };
  const findAlike = (state: GeneratorState) =>
    showSource({ kind: "alike", like: state });

  const showMore = useCallback(
    () => onSessionChange((prev) => ({ ...prev, wall: growWall(prev.wall) })),
    [onSessionChange],
  );

  const search = (event: FormEvent) => {
    event.preventDefault();
    const prompt = draft.trim();
    if (prompt) showSource({ kind: "brief", brief: parsePrompt(prompt), prompt });
  };

  return (
    <div className="home" ref={pageRef}>
      <div className="gallery-row">
        <StyleBar
          style={
            source.kind === "discover"
              ? null
              : source.kind === "brief" && !isSearch
                ? (style ?? undefined)
                : undefined
          }
          onChange={chooseStyle}
        >
          {generator.gallery.length > 1 && (
            <Chip
              label="Suas artes"
              icon="saved"
              color="#fff"
              isOn={source.kind === "mine"}
              onClick={() => showSource({ kind: "mine" })}
            />
          )}
        </StyleBar>
        <form className="gallery-search glass" role="search" onSubmit={search}>
          <input
            type="search"
            aria-label="Descreva a estampa"
            placeholder="Ex.: gótico com corvo"
            maxLength={200}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <button type="submit" aria-label="Buscar" title="Buscar">
            <Icon name="search" />
          </button>
        </form>
      </div>
      {source.kind === "discover" ? (
        <Discover
          discovery={source.discovery}
          scrollRoot={pageRef}
          onOpen={open}
          onFindAlike={findAlike}
          onChooseStyle={chooseStyle}
          onChooseMood={(mood) => showSource({ kind: "mood", mood })}
          onShowMixed={() =>
            showSource({ kind: "brief", brief: MIXED_BRIEF, prompt: "" })
          }
        />
      ) : (
        <Gallery
          wall={wall}
          mine={generator.gallery}
          scrollRoot={pageRef}
          onFindAlike={findAlike}
          onMore={showMore}
          onOpen={open}
          onRestore={(id) => {
            generator.restoreDesign(id);
            leave();
          }}
        />
      )}
    </div>
  );
}
