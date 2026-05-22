import { useState } from "react";
import "./App.css";
import { GeneratorWorkspace } from "./features/generator/GeneratorWorkspace";

function App() {
  const [viewMode, setViewMode] = useState<"legacy" | "react">("legacy");

  return (
    <main className="app-shell">
      <header className="app-header">
        <span className="logo">
          STMPD<em>GEN</em>
        </span>
        <span className="hd-tag">T-SHIRT GENERATOR</span>
        <div className="view-mode-actions" role="tablist" aria-label="Modo">
          <button
            className={`view-mode-btn ${viewMode === "legacy" ? "active" : ""}`}
            type="button"
            onClick={() => setViewMode("legacy")}
          >
            Legacy
          </button>
          <button
            className={`view-mode-btn ${viewMode === "react" ? "active" : ""}`}
            type="button"
            onClick={() => setViewMode("react")}
          >
            React
          </button>
        </div>
      </header>

      {viewMode === "react" && <GeneratorWorkspace />}

      {viewMode === "legacy" && (
        <iframe
          className="legacy-frame"
          src="/legacy/stmpd-generator.html"
          title="STMPD legacy"
          loading="lazy"
        />
      )}
    </main>
  );
}

export default App;
