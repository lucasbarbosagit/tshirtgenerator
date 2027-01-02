import { memo, useEffect, useState } from "react";
import { useArtAssets } from "./assets";
import { type Box } from "./art";
import { getFabric } from "./mockups";
import { renderArt } from "./renderArt";
import { type GeneratorState } from "./types";

/** Espera uma pausa: arrastar uma cor muda a arte muitas vezes por segundo. */
const PAUSE = 350;
/** Lado maior das mascaras embutidas; sobra para qualquer miniatura. */
const INLINE_SIDE = 400;

/**
 * Fila de todas as miniaturas: uma por vez e so com a tela parada, para nunca
 * atrasar quem esta mexendo na arte.
 */
let queue: Promise<unknown> = Promise.resolve();

const waitForIdle = () =>
  new Promise<void>((resolve) => {
    // O Safari nao tem requestIdleCallback.
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(() => resolve(), { timeout: 1000 });
    } else {
      setTimeout(resolve, 30);
    }
  });

function enqueue(task: () => Promise<void>) {
  queue = queue
    .then(waitForIdle)
    .then(task)
    .catch((error: unknown) => console.warn("Miniatura", error));
}

const inlined = new Map<string, Promise<string>>();

/** Um SVG usado como imagem nao busca arquivos: eles precisam ir dentro. */
function inlineFile(href: string) {
  const known = inlined.get(href);
  if (known) return known;
  const task = (async () => {
    const image = new Image();
    image.src = href;
    await image.decode();
    const shrink = Math.min(1, INLINE_SIDE / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * shrink);
    canvas.height = Math.round(image.height * shrink);
    canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png");
  })();
  inlined.set(href, task);
  // Falhou por falta de rede: a proxima miniatura tenta de novo.
  task.catch(() => inlined.delete(href));
  return task;
}

async function inlineFiles(markup: string) {
  const hrefs = [...new Set(markup.match(/href="\/[^"]+"/g) ?? [])];
  const pairs = await Promise.all(
    hrefs.map(async (href) => [href, await inlineFile(href.slice(6, -1))] as const),
  );
  return pairs.reduce(
    (result, [href, data]) => result.replaceAll(href, `href="${data}"`),
    markup,
  );
}

/** Pinta a arte uma vez so: como vetor, o navegador refaria a cada mudanca. */
async function paint(
  markup: string,
  { x, y, w, h }: Box,
  width: number,
  paper: string,
) {
  const height = Math.round(width * 1.2);
  // Respiro em volta: ha artes que vao ate a borda da folha.
  const gap = Math.round(width * 0.05);
  const svg = `<svg viewBox="${x} ${y} ${w} ${h}" width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">${await inlineFiles(markup)}</svg>`;
  const image = new Image();
  image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D indisponivel");
  context.fillStyle = paper;
  context.fillRect(0, 0, width, height);
  context.drawImage(image, gap, gap, width - gap * 2, height - gap * 2);
  return canvas.toDataURL("image/png");
}

interface ArtThumbProps {
  state: GeneratorState;
  /** Em pontos da imagem, o dobro do que aparece na tela. */
  width: number;
  /** So usa os recortes de foto que ja existem, sem pedir novos. */
  isPassive?: boolean;
  /** Mostra so estas pecas da arte. */
  only?: readonly string[];
}

export const ArtThumb = memo(function ArtThumb({
  state,
  width,
  isPassive = false,
  only,
}: ArtThumbProps) {
  const assets = useArtAssets(state, "thumb", isPassive);
  const [src, setSrc] = useState("");

  useEffect(() => {
    let isCurrent = true;
    const draw = async () => {
      // A arte mudou enquanto esperava a vez.
      if (!isCurrent) return;
      const { markup, frame } = renderArt(state, {
        ...assets,
        background: false,
        draft: true,
        only,
      });
      const paper = getFabric(state) === "light" ? "#ffffff" : "#0b0b0b";
      const result = await paint(markup, frame, width, paper);
      if (isCurrent) setSrc(result);
    };
    const timer = window.setTimeout(() => enqueue(draw), PAUSE);
    return () => {
      isCurrent = false;
      window.clearTimeout(timer);
    };
  }, [assets, only, state, width]);

  return src ? (
    <img className="art-thumb" src={src} alt="" draggable={false} />
  ) : (
    <span className="art-thumb" />
  );
});
