import { useMemo, useState, type FormEvent } from "react";
import { getArtName } from "../renderArt";
import { type GeneratorState } from "../types";
import { type GeneratorController } from "../useGeneratorState";
import { createInitialState, randomSeed, showMainArt } from "../presets";
import { createDesign, createOptions } from "./createOptions";
import { parsePrompt } from "./parsePrompt";
import { type HomeSession } from "./session";
import { ShirtCard } from "./ShirtCard";
import "./home.css";

const EXAMPLES: { prompt: string; seed: number }[] = [
  { prompt: "Neo-brutalism vermelho com caveira, escrito “Memento mori”", seed: 20376 },
  { prompt: "Gótico vermelho com caveira e asas, escrito “Ossário”", seed: 7100 },
  { prompt: "Streetwear com estátua, escrito “Pedra dura” e “tanto bate”", seed: 20373 },
  { prompt: "Homenagem dourada para minha mãe Pérola, com raios", seed: 51304 },
  { prompt: "Retrô anos 80 colorido, escrito “80” e “Saudade dos”, colagem", seed: 40000 },
  { prompt: "Só texto em vermelho, escrito “Fiado só amanhã” e “A gerência”", seed: 20376 },
];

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
  const examples = useMemo(
    () =>
      EXAMPLES.map(({ prompt, seed }) => ({
        prompt,
        state: createDesign(parsePrompt(prompt), seed),
      })),
    [],
  );
  const { brief, options } = session;
  const recent = generator.gallery.slice(0, 6);

  const search = (event: FormEvent) => {
    event.preventDefault();
    const prompt = draft.trim();
    if (!prompt) return;
    const next = parsePrompt(prompt);
    onSessionChange({ prompt, brief: next, options: createOptions(next) });
  };

  const open = (state: GeneratorState) => {
    generator.openDesign(state);
    onOpenEditor();
  };

  return (
    <div className="home">
      <form className="home-search" role="search" onSubmit={search}>
        <h1>O que vai na sua camiseta?</h1>
        <div className="home-field">
          <input
            type="text"
            aria-label="Descreva a camiseta"
            placeholder="Neo-brutalism vermelho com caveira, escrito “Memento mori”"
            maxLength={200}
            autoFocus
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <button type="submit" disabled={draft.trim() === ""}>
            Criar
          </button>
        </div>
        <div className="home-shortcuts">
          <button
            type="button"
            className="link-btn"
            onClick={() =>
              open({ ...createInitialState(randomSeed()), style: "blank" })
            }
          >
            Criar do zero
          </button>
          <button type="button" className="link-btn" onClick={onOpenEditor}>
            Ir direto para o editor
          </button>
        </div>
      </form>

      {brief && (
        <section className="home-section" aria-label="Opções">
          <div className="home-section-head">
            <h2>Escolha uma para ajustar</h2>
            <button
              type="button"
              className="btn"
              onClick={() =>
                onSessionChange({ ...session, options: createOptions(brief) })
              }
            >
              Ver outras 6
            </button>
          </div>
          <p className="home-brief">
            Entendi: {brief.understood.join(", ")}.
            {brief.notes.map((note) => ` ${note}`)}
          </p>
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
        </section>
      )}

      {!brief && (
        <section className="home-section" aria-label="Exemplos">
          <div className="home-section-head">
            <h2>Ou comece por uma destas</h2>
          </div>
          <div className="shirt-grid">
            {examples.map(({ prompt, state }) => (
              <ShirtCard
                key={prompt}
                state={state}
                caption={prompt}
                onOpen={() => open({ ...state })}
              />
            ))}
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
