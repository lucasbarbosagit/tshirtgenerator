import { useState } from "react";
import "./App.css";
import { GeneratorWorkspace } from "./features/generator/GeneratorWorkspace";
import { HomePage } from "./features/generator/home/HomePage";
import { EMPTY_SESSION } from "./features/generator/home/session";
import { useGeneratorState } from "./features/generator/useGeneratorState";
import { useHashView } from "./useHashView";

function App() {
  const { view, openEditor } = useHashView();
  const generator = useGeneratorState();
  // Fica aqui para as opcoes continuarem la quando a pessoa volta do editor.
  const [session, setSession] = useState(EMPTY_SESSION);

  return (
    <main className="app-shell">
      <header className="app-header">
        <a
          className="logo"
          href="#inicio"
          aria-label="Estampaí, página inicial"
          onClick={() => {
            if (view === "home") setSession(EMPTY_SESSION);
          }}
        >
          Estampa<em>í</em>
        </a>
        <span className="hd-tag">Gerador de estampas</span>
        {view === "editor" && (
          <a className="hd-link" href="#inicio">
            {session.brief ? "Voltar às opções" : "Nova camiseta"}
          </a>
        )}
      </header>
      {view === "editor" ? (
        <GeneratorWorkspace generator={generator} />
      ) : (
        <HomePage
          key={session.prompt}
          generator={generator}
          session={session}
          onSessionChange={setSession}
          onOpenEditor={openEditor}
        />
      )}
    </main>
  );
}

export default App;
