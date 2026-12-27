import { useMemo, useRef, useState, type FormEvent } from "react";
import { getArtName } from "../renderArt";
import { type GeneratorState } from "../types";
import { type GeneratorController } from "../useGeneratorState";
import { createInitialState, randomSeed, showMainArt } from "../presets";
import { createDesign, createOptions } from "./createOptions";
import { HOME_STYLES } from "./homeStyles";
import { parsePrompt } from "./parsePrompt";
import { EMPTY_SESSION, type HomeSession } from "./session";
import { ShirtCard } from "./ShirtCard";
import "./home.css";

function StyleCaption({ name, about }: { name: string; about: string }) {
  return (
    <>
      <strong>{name}</strong>
      <span>{about}</span>
    </>
  );
}

interface HomePageProps {
  generator: GeneratorController;
  session: HomeSession;
  onSessionChange: (session: HomeSession) => void;
  onOpenEditor: () => void;
}

export function HomePage({
  generator,
  session,
  onSessionChange,
  onOpenEditor,
}: HomePageProps) {
  const [draft, setDraft] = useState(session.prompt);
  const pageRef = useRef<HTMLDivElement>(null);
  const showcase = useMemo(
    () =>
      HOME_STYLES.map(({ example, ...style }) => ({
        ...style,
        state: createDesign(parsePrompt(example.prompt), example.seed),
      })),
    [],
  );
  const empty = useMemo<GeneratorState>(
    () => ({ ...createInitialState(), style: "blank", shirtColor: "white" }),
    [],
  );
  const { brief, options } = session;
  const recent = generator.gallery.slice(0, 6);

  const show = (next: HomeSession) => {
    onSessionChange(next);
    pageRef.current?.scrollTo(0, 0);
  };

  const search = (event: FormEvent) => {
    event.preventDefault();
    const prompt = draft.trim();
    if (!prompt) return;
    const next = parsePrompt(prompt);
    show({ prompt, brief: next, options: createOptions(next) });
  };

  const chooseStyle = (prompt: string) => {
    const next = parsePrompt(prompt);
    setDraft("");
    show({ prompt: "", brief: next, options: createOptions(next) });
  };

  const startBlank = () =>
    open({ ...createInitialState(randomSeed()), style: "blank" });

  const open = (state: GeneratorState) => {
    generator.openDesign(state);
    onOpenEditor();
  };

  return (
    <div className="home" ref={pageRef}>
      <div className="home-top">
        <h1>{brief ? "Escolha uma para ajustar" : "Escolha um estilo"}</h1>
        <form className="home-search" role="search" onSubmit={search}>
          <label htmlFor="home-prompt">Já tem uma ideia? Descreva</label>
          <div className="home-field">
            <input
              id="home-prompt"
              type="text"
              placeholder="Gótico com rosa, escrito “Luto”"
              maxLength={200}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <button type="submit" disabled={draft.trim() === ""}>
              Criar
            </button>
          </div>
        </form>
      </div>

      {brief && (
        <section className="home-section" aria-label="Opções">
          <div className="home-styles" role="group" aria-label="Estilo">
            <button
              type="button"
              className="btn"
              onClick={() => show(EMPTY_SESSION)}
            >
              ← Todos
            </button>
            {HOME_STYLES.map(({ id, name, prompt }) => (
              <button
                key={id}
                type="button"
                className="btn"
                aria-pressed={id === brief.style}
                onClick={() => chooseStyle(prompt)}
              >
                {name}
              </button>
            ))}
          </div>
          {session.prompt && (
            <p className="home-brief">
              Entendi: {brief.understood.join(", ")}.
              {brief.notes.map((note) => ` ${note}`)}
            </p>
          )}
          <div className="shirt-grid">
            {options.map((state) => (
              <ShirtCard
                key={state.designId}
                state={state}
                caption={getArtName(showMainArt(state))}
                onOpen={() => open(state)}
              />
            ))}
          </div>
          <button
            type="button"
            className="home-more"
            onClick={() =>
              show({ ...session, options: createOptions(brief) })
            }
          >
            Ver outras 6
          </button>
        </section>
      )}

      {!brief && (
        <section className="home-section" aria-label="Estilos">
          <div className="shirt-grid styles">
            {showcase.map(({ id, name, about, prompt, state }) => (
              <ShirtCard
                key={id}
                state={state}
                caption={<StyleCaption name={name} about={about} />}
                onOpen={() => chooseStyle(prompt)}
              />
            ))}
            <ShirtCard
              state={empty}
              caption={
                <StyleCaption
                  name="Do zero"
                  about="Camiseta vazia para você montar"
                />
              }
              onOpen={startBlank}
            />
          </div>
        </section>
      )}

      {!brief && recent.length > 1 && (
        <section className="home-section" aria-label="Suas artes">
          <div className="home-section-head">
            <h2>Suas últimas artes</h2>
          </div>
          <div className="shirt-grid small">
            {recent.map((entry) => (
              <ShirtCard
                key={entry.id}
                state={entry.state}
                caption={String(showMainArt(entry.state).seed).padStart(5, "0")}
                onOpen={() => {
                  generator.restoreDesign(entry.id);
                  onOpenEditor();
                }}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
