import { useId, useMemo, type ReactNode } from "react";
import { useArtAssets } from "../assets";
import { getMockup } from "../mockups";
import { showMainArt } from "../presets";
import { ART_WIDTH, getArtName, renderArt } from "../renderArt";
import { type GeneratorState } from "../types";

/** Evita que ids iguais em varios SVGs da mesma pagina se misturem. */
function isolateIds(markup: string, prefix: string) {
  return markup
    .replace(/\bid="([^"]+)"/g, `id="${prefix}$1"`)
    .replace(/url\(#([^)]+)\)/g, `url(#${prefix}$1)`)
    .replace(/href="#([^"]+)"/g, `href="#${prefix}$1"`);
}

interface ShirtCardProps {
  state: GeneratorState;
  caption: ReactNode;
  onOpen: () => void;
}

export function ShirtCard({ state, caption, onOpen }: ShirtCardProps) {
  const prefix = useId().replace(/[^a-zA-Z0-9]/g, "");
  const main = useMemo(() => showMainArt(state), [state]);
  const assets = useArtAssets(main, "preview");
  const { html, height } = useMemo(() => {
    const art = renderArt(main, { ...assets, background: false, draft: true });
    return {
      html: { __html: isolateIds(art.markup, `c${prefix}`) },
      height: art.height,
    };
  }, [assets, main, prefix]);

  const mockup = getMockup(main);
  const width = main.scale * mockup.size;

  return (
    <button type="button" className="shirt-card" onClick={onOpen}>
      <span className="shirt-card-photo">
        <img
          src={mockup.src}
          alt=""
          draggable={false}
        />
        <svg
          viewBox={`0 0 ${ART_WIDTH} ${height}`}
          style={{
            top: `${mockup.top}%`,
            left: `${(100 - width) / 2}%`,
            width: `${width}%`,
            mixBlendMode: mockup.blend,
          }}
          role="img"
          aria-label={getArtName(main)}
          dangerouslySetInnerHTML={html}
        />
      </span>
      <span className="shirt-card-caption">{caption}</span>
    </button>
  );
}
