import { useState } from "react";
import "./App.css";
import { GeneratorWorkspace } from "./features/generator/GeneratorWorkspace";
import { GalleryPage } from "./features/generator/home/GalleryPage";
import { HomePage } from "./features/generator/home/HomePage";
import { Icon } from "./features/generator/Icon";
import { createSession } from "./features/generator/home/session";
import { createInitialState, randomSeed } from "./features/generator/presets";
import { SharedPage } from "./features/generator/share/SharedPage";
import { useGeneratorState } from "./features/generator/useGeneratorState";
import { useHashView } from "./useHashView";

function App() {
  const { view, hash, open } = useHashView();
  const generator = useGeneratorState();
  // Fica aqui para a home continuar igual quando a pessoa volta do editor.
  const [session, setSession] = useState(createSession);

  const openEditor = () => open("editor");

  const startBlank = () => {
    generator.openDesign({ ...createInitialState(randomSeed()), style: "blank" });
    openEditor();
  };

  return (
    <main className="app-shell">
      <header className="app-header">
        <a
          className="logo"
          href="#inicio"
          aria-label="Estampaí, página inicial"
          onClick={() => {
            if (view === "home") setSession(createSession());
          }}
        >
          Estampa<em>í</em>
        </a>
        {view === "home" && (
          <>
            <h1>Crie a estampa da sua camiseta</h1>
            <p className="steps">Escolha um estilo, embaralhe, edite e baixe.</p>
          </>
        )}
        <nav className="hd-nav" aria-label="Telas">
          <a href="#inicio" aria-current={view === "home" ? "page" : undefined}>
            <Icon name="sparkle" />
            Criar
          </a>
          <a href="#galeria" aria-current={view === "gallery" ? "page" : undefined}>
            <Icon name="all" />
            Descobrir
          </a>
          {(view === "editor" || generator.hasWork) && (
            <a href="#editor" aria-current={view === "editor" ? "page" : undefined}>
              <Icon name="pencil" />
              Sua arte
            </a>
          )}
        </nav>
      </header>
      {view === "editor" && <GeneratorWorkspace generator={generator} />}
      {view === "shared" && (
        <SharedPage
          key={hash}
          hash={hash}
          onEdit={(state) => {
            generator.openDesign(state);
            openEditor();
          }}
        />
      )}
      {view === "gallery" && (
        <GalleryPage
          generator={generator}
          session={session}
          onSessionChange={setSession}
          onOpenEditor={openEditor}
        />
      )}
      {view === "home" && (
        <HomePage
          key={session.id}
          generator={generator}
          session={session}
          onSessionChange={setSession}
          onOpenEditor={openEditor}
          onOpenGallery={() => open("gallery")}
          onStartBlank={startBlank}
        />
      )}
    </main>
  );
}

export default App;
