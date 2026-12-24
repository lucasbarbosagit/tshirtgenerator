import { memo, useDeferredValue, useMemo, useState } from "react";
import { usePhoto } from "./brutal/photos";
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
  const photo = usePhoto(
    deferred.style === "brutal" ? deferred.brutal.photoId : null,
  );
  const src = useMemo(() => {
    const art = renderArt(deferred, {
      photo,
      background: true,
      draft: true,
    }).markup;
    const svg = `<svg viewBox="0 0 400 480" width="400" height="480" xmlns="http://www.w3.org/2000/svg">${art}</svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }, [deferred, photo]);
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
  const seed = String(entry.state.seed).padStart(5, "0");
  const name = `${getArtName(entry.state)} ${seed}`;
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
        <Thumbnail state={entry.state} />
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
