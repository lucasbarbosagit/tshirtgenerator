import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type SetStateAction,
} from "react";
import { type GeneratorController } from "../useGeneratorState";
import { Gallery } from "./Gallery";
import { Icon } from "../Icon";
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
          style={source.kind === "brief" && !isSearch ? style : undefined}
          onChange={(next) => {
            setDraft("");
            onSessionChange((prev) => ({ ...createSession(next), id: prev.id }));
            pageRef.current?.scrollTo(0, 0);
          }}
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
            placeholder="Descreva: gótico com corvo"
            maxLength={200}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <button type="submit" aria-label="Buscar" title="Buscar">
            <Icon name="search" />
          </button>
        </form>
      </div>
      <Gallery
        wall={wall}
        mine={generator.gallery}
        scrollRoot={pageRef}
        onFindAlike={(state) => showSource({ kind: "alike", like: state })}
        onMore={showMore}
        onOpen={(state) => {
          generator.openDesign(state);
          leave();
        }}
        onRestore={(id) => {
          generator.restoreDesign(id);
          leave();
        }}
      />
    </div>
  );
}
