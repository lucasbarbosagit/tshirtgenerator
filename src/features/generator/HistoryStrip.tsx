import { memo, useDeferredValue, useMemo, useState } from "react";
import { useArtAssets } from "./assets";
import { showMainArt } from "./presets";
import { getArtName, renderArt } from "./renderArt";
import { type GalleryEntry, type GeneratorState } from "./types";
import { type GeneratorController } from "./useGeneratorState";

// Miniaturas sao <img> isoladas: os ids internos do SVG nao colidem com os da
// arte principal.
const Thumbnail = memo(function Thumbnail({
  state,
}: {
  state: GeneratorState;
}) {
  const deferred = useDeferredValue(state);
  const assets = useArtAssets(deferred, "thumb");
  const src = useMemo(() => {
    const art = renderArt(deferred, {
      ...assets,
      background: true,
      draft: true,
    }).markup;
    const svg = `<svg viewBox="0 0 400 480" width="400" height="480" xmlns="http://www.w3.org/2000/svg">${art}</svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }, [deferred, assets]);
  return <img src={src} alt="" draggable={false} />;
});

function HistoryItem({
  entry,
  isCurrent,
  generator,
}: {
  entry: GalleryEntry;
  isCurrent: boolean;
  generator: GeneratorController;
}) {
  const main = useMemo(() => showMainArt(entry.state), [entry.state]);
  const seed = String(main.seed).padStart(5, "0");
  const name = `${getArtName(main)} ${seed}`;
  return (
    <li className="history-item" data-current={isCurrent || undefined}>
      <button
        type="button"
        className="history-open"
        aria-label={`Abrir ${name}`}
        aria-current={isCurrent}
        title={name}
        onClick={() => generator.restoreDesign(entry.id)}
      >
        <Thumbnail state={main} />
        <span>{seed}</span>
      </button>
      <button
        type="button"
        className="history-action favorite"
        aria-pressed={entry.favorite}
        aria-label={`Favoritar ${name}`}
        title={entry.favorite ? "Remover dos favoritos" : "Favoritar"}
        onClick={() => generator.toggleFavorite(entry.id)}
      >
        {entry.favorite ? "★" : "☆"}
      </button>
      {!isCurrent && !entry.favorite && (
        <button
          type="button"
          className="history-action remove"
          aria-label={`Remover ${name} do histórico`}
          title="Remover do histórico"
          onClick={() => generator.removeDesign(entry.id)}
        >
          ×
        </button>
      )}
    </li>
  );
}

export function HistoryStrip({
  generator,
}: {
  generator: GeneratorController;
}) {
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const { gallery, state } = generator;
  const entries = onlyFavorites
    ? gallery.filter((entry) => entry.favorite)
    : gallery;

  return (
    <section className="history" aria-label="Histórico">
      <div className="history-tabs">
        <button
          type="button"
          className="btn"
          aria-pressed={!onlyFavorites}
          onClick={() => setOnlyFavorites(false)}
        >
          Histórico
        </button>
        <button
          type="button"
          className="btn"
          aria-pressed={onlyFavorites}
          onClick={() => setOnlyFavorites(true)}
        >
          Favoritos
        </button>
      </div>
      {entries.length === 0 ? (
        <p className="hint">Nenhum favorito ainda. Clique na ☆ de uma arte.</p>
      ) : (
        <ul className="history-list">
          {entries.map((entry) => (
            <HistoryItem
              key={entry.id}
              entry={entry}
              isCurrent={entry.id === state.designId}
              generator={generator}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
