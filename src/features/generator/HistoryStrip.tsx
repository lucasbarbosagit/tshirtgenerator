import { useMemo, useState } from "react";
import { ArtThumb } from "./ArtThumb";
import { Icon } from "./Icon";
import { showMainArt } from "./presets";
import { getArtName } from "./renderArt";
import { type GalleryEntry } from "./types";
import { type GeneratorController } from "./useGeneratorState";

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
        <ArtThumb state={main} width={120} />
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
        <Icon name="star" isFilled={entry.favorite} />
      </button>
      {!isCurrent && !entry.favorite && (
        <button
          type="button"
          className="history-action remove"
          aria-label={`Remover ${name} do histórico`}
          title="Remover do histórico"
          onClick={() => generator.removeDesign(entry.id)}
        >
          <Icon name="close" />
        </button>
      )}
    </li>
  );
}

export function HistoryStrip({
  generator,
  isOpen,
}: {
  generator: GeneratorController;
  /** So vale no celular; no computador ele esta sempre a vista. */
  isOpen: boolean;
}) {
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const { gallery, state } = generator;
  const entries = onlyFavorites
    ? gallery.filter((entry) => entry.favorite)
    : gallery;

  return (
    <section
      className="history glass dense"
      data-open={isOpen || undefined}
      aria-label="Histórico"
    >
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
        <p className="hint">Nenhum favorito ainda. Clique na estrela de uma arte.</p>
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
