import { memo, useEffect, useMemo, useState } from "react";
import { useArtAssets } from "./assets";
import { type Box } from "./art";
import { showMainArt } from "./presets";
import { getArtName, renderArt } from "./renderArt";
import { type GalleryEntry, type GeneratorState } from "./types";
import { type GeneratorController } from "./useGeneratorState";

const THUMB = { width: 120, height: 144 };

/** Pinta a arte uma vez so: como vetor, o navegador refaria a cada mudanca. */
async function paintThumbnail(markup: string, { x, y, w, h }: Box) {
  const svg = `<svg viewBox="${x} ${y} ${w} ${h}" width="${THUMB.width}" height="${THUMB.height}" xmlns="http://www.w3.org/2000/svg">${markup}</svg>`;
  const image = new Image();
  image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = THUMB.width;
  canvas.height = THUMB.height;
  canvas.getContext("2d")?.drawImage(image, 0, 0, THUMB.width, THUMB.height);
  return canvas.toDataURL("image/png");
}

const Thumbnail = memo(function Thumbnail({
  state,
}: {
  state: GeneratorState;
}) {
  const assets = useArtAssets(state, "thumb");
  const [src, setSrc] = useState("");

  useEffect(() => {
    let isCurrent = true;
    // Espera uma pausa: arrastar uma peca muda a arte muitas vezes por segundo.
    const timer = window.setTimeout(() => {
      const { markup, frame } = renderArt(state, {
        ...assets,
        background: true,
        draft: true,
      });
      paintThumbnail(markup, frame)
        .then((result) => {
          if (isCurrent) setSrc(result);
        })
        .catch((error: unknown) => console.warn("Miniatura", error));
    }, 150);
    return () => {
      isCurrent = false;
      window.clearTimeout(timer);
    };
  }, [assets, state]);

  return src ? (
    <img src={src} alt="" draggable={false} />
  ) : (
    <span className="history-empty" />
  );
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
