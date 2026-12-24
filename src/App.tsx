import "./App.css";
import { GeneratorWorkspace } from "./features/generator/GeneratorWorkspace";

function App() {
  return (
    <main className="app-shell">
      <header className="app-header">
        <h1 className="logo">
          STMPD<em>GEN</em>
        </h1>
        <span className="hd-tag">T-shirt generator</span>
      </header>
      <GeneratorWorkspace />
    </main>
  );
}

export default App;
