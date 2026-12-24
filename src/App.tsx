import "./App.css";
import { GeneratorWorkspace } from "./features/generator/GeneratorWorkspace";

function App() {
  return (
    <main className="app-shell">
      <header className="app-header">
        <h1 className="logo">
          Estampa<em>í</em>
        </h1>
        <span className="hd-tag">Gerador de estampas</span>
      </header>
      <GeneratorWorkspace />
    </main>
  );
}

export default App;
