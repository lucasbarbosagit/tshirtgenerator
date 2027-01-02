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

/** As medidas de `posX` e `posY` valem para a foto com este tamanho. */
const BASE = { width: 578, height: 657.8 };

interface ShirtPhotoProps {
  state: GeneratorState;
  /** Mostra o lado em edicao, com o acabamento e no lugar em que a pessoa pos. */
  isExact?: boolean;
}

/** A camiseta no cabide com a arte; fora de `isExact`, em versao leve. */
export function ShirtPhoto({ state, isExact = false }: ShirtPhotoProps) {
  const prefix = useId().replace(/[^a-zA-Z0-9]/g, "");
  const main = useMemo(() => (isExact ? state : showMainArt(state)), [isExact, state]);
  const assets = useArtAssets(main, "preview");
  const { html, frame } = useMemo(() => {
    const art = renderArt(main, { ...assets, background: false, draft: !isExact });
    return {
      html: { __html: isolateIds(art.markup, `c${prefix}`) },
      frame: isExact ? art.frame : { x: 0, y: 0, w: ART_WIDTH, h: art.height },
    };
  }, [assets, isExact, main, prefix]);

  const mockup = getMockup(main);
  const width = ((main.scale * mockup.size) / 100) * PHOTO.width;
  const unit = width / ART_WIDTH;
  const { posX, posY } = isExact ? main : { posX: 0, posY: 0 };
  const left =
    (0.5 + posX / BASE.width) * PHOTO.width - width / 2 + frame.x * unit;
  const top =
    (mockup.top / 100 + posY / BASE.height) * PHOTO.height - HUNG.y + frame.y * unit;

  return (
    <span
      className="shirt-photo"
      style={{ aspectRatio: HUNG.width / HUNG.height }}
    >
      <img src={mockup.hung} alt="" draggable={false} />
      <svg
        viewBox={`${frame.x} ${frame.y} ${frame.w} ${frame.h}`}
        style={{
          top: `${(top / HUNG.height) * 100}%`,
          left: `${(left / PHOTO.width) * 100}%`,
          width: `${((frame.w * unit) / PHOTO.width) * 100}%`,
          mixBlendMode: mockup.blend,
        }}
        role="img"
        aria-label={getArtName(main)}
        dangerouslySetInnerHTML={html}
      />
    </span>
  );
}
