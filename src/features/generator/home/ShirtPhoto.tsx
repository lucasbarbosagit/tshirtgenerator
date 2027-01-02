import { useId, useMemo } from "react";
import { useArtAssets } from "../assets";
import { getMockup, HUNG, PHOTO } from "../mockups";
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

/** A camiseta no cabide com a arte, em versao leve. */
export function ShirtPhoto({ state }: { state: GeneratorState }) {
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
  const width = ((main.scale * mockup.size) / 100) * PHOTO.width;

  return (
    <span
      className="shirt-photo"
      style={{ aspectRatio: HUNG.width / HUNG.height }}
    >
      <img src={mockup.hung} alt="" draggable={false} />
      <svg
        viewBox={`0 0 ${ART_WIDTH} ${height}`}
        style={{
          top: `${(((mockup.top / 100) * PHOTO.height - HUNG.y) / HUNG.height) * 100}%`,
          left: `${((PHOTO.width - width) / 2 / PHOTO.width) * 100}%`,
          width: `${(width / PHOTO.width) * 100}%`,
          mixBlendMode: mockup.blend,
        }}
        role="img"
        aria-label={getArtName(main)}
        dangerouslySetInnerHTML={html}
      />
    </span>
  );
}
