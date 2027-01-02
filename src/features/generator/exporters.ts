import { buildEmbeddedFontCss, toDataUrl } from "./fontEmbedding";
import { loadArtAssets } from "./assets";
import { setPngDensity } from "./pngDensity";
import { showSide } from "./presets";
import { getSheetWidth } from "./printSize";
import { ART_WIDTH, getArtSlug, renderArt } from "./renderArt";
import { STYLES } from "./styles";
import { type GeneratorState } from "./types";

export const PNG_WIDTHS = [1200, 2400, 3600] as const;
export type PngWidth = (typeof PNG_WIDTHS)[number];

/** O que as estamparias pedem. */
const PRINT_DPI = 300;
/** Pixels que um canvas aguenta; no iPhone o limite e bem menor. */
const MAX_PIXELS = { touch: 16_000_000, desktop: 60_000_000 };

/** Largura da folha comum para imprimir, sem passar do que o aparelho aguenta. */
export function getPrintWidth(state: GeneratorState, frame: { w: number; h: number }) {
  const ideal = (getSheetWidth(state.scale) / 2.54) * PRINT_DPI;
  const isTouch = window.matchMedia("(pointer: coarse)").matches;
  const pixels = isTouch ? MAX_PIXELS.touch : MAX_PIXELS.desktop;
  const limit = ART_WIDTH * Math.sqrt(pixels / (frame.w * frame.h));
  return Math.floor(Math.min(ideal, limit));
}

export interface ExportOptions {
  transparent: boolean;
}

export interface ExportResult {
  /** false quando as fontes nao puderam ser baixadas (ex.: sem internet). */
  fontsEmbedded: boolean;
}

function makeBaseFilename(state: GeneratorState) {
  const seed = String(state.seed).padStart(5, "0");
  const layout = state.kind === "logo" ? "logo" : getArtSlug(state);
  const side = state.side === "front" ? "frente" : "costas";
  return `estampai-${seed}-${side}-${layout}`;
}

/** Um arquivo para cada lado estampado. */
export function getPrintedSides(state: GeneratorState) {
  return [showSide(state, "front"), showSide(state, "back")].filter(
    (side) => side.kind !== "none",
  );
}

/** O arquivo nao pode depender da pagina: as imagens viram data URI. */
async function inlineImages(markup: string) {
  const hrefs = [
    ...new Set([...markup.matchAll(/href="(blob:[^"]+|\/figures\/[^"]+)"/g)].map(([, href]) => href)),
  ];
  const data = await Promise.all(
    hrefs.map(async (href) => [href, await fetch(href).then(toDataUrl)] as const),
  );
  return data.reduce(
    (result, [href, value]) => result.replaceAll(href, value),
    markup,
  );
}

/** Arte que funciona fora da pagina, com imagens e fontes dentro dela. */
export async function embedArt(markup: string) {
  const art = await inlineImages(markup);
  let fontCss = "";
  // Os outros estilos usam contornos: nao dependem de fonte nenhuma.
  const needsFonts = art.includes("<text");
  try {
    if (needsFonts) fontCss = await buildEmbeddedFontCss(art);
  } catch (error) {
    console.warn("Arte sem fontes embutidas", error);
  }
  return {
    art,
    style: fontCss ? `<style>${fontCss}</style>` : "",
    fontsEmbedded: !needsFonts || fontCss !== "",
  };
}

async function makeSvgDocument(
  state: GeneratorState,
  { transparent }: ExportOptions,
  /** Pixels para a largura da folha comum; a arte esticada sai maior. */
  width?: number,
) {
  const assets = await loadArtAssets(state);
  const { markup, frame } = renderArt(state, {
    ...assets,
    background: !transparent,
  });
  const { art, style, fontsEmbedded } = await embedArt(markup);
  const unit = (width ?? ART_WIDTH) / ART_WIDTH;
  const pixels = {
    width: Math.round(frame.w * unit),
    height: Math.round(frame.h * unit),
  };
  const size = width
    ? ` width="${pixels.width}" height="${pixels.height}"`
    : "";

  return {
    svg: `<svg viewBox="${frame.x} ${frame.y} ${frame.w} ${frame.h}"${size} xmlns="http://www.w3.org/2000/svg">${style}${art}</svg>`,
    fontsEmbedded,
    frame,
    pixels,
  };
}

export function downloadBlob(blob: Blob, filename: string) {
  const href = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(href), 1000);
}

export async function exportArtAsSvg(
  state: GeneratorState,
  options: ExportOptions,
): Promise<ExportResult> {
  const { svg, fontsEmbedded } = await makeSvgDocument(state, options);
  downloadBlob(
    new Blob([svg], { type: "image/svg+xml" }),
    `${makeBaseFilename(state)}.svg`,
  );
  return { fontsEmbedded };
}

/**
 * Troca transparencia parcial por pontos solidos. Na impressao DTF ha tinta
 * branca sob a arte: um brilho translucido sairia como uma mancha clara.
 */
function screenTransparency(context: CanvasRenderingContext2D) {
  const { width, height } = context.canvas;
  // Reticula a 45 graus, com cerca de 37 linhas por polegada em 30 cm.
  const cell = Math.max(3, width / 450);
  const frequency = (Math.PI * 2) / (cell * Math.SQRT2);
  const span = width + height;
  const wave = Float32Array.from({ length: span * 2 }, (_, i) =>
    Math.cos((i - height) * frequency),
  );
  // Em faixas, para nao dobrar o uso de memoria nos tamanhos grandes.
  const band = 512;
  for (let top = 0; top < height; top += band) {
    const rows = Math.min(band, height - top);
    const image = context.getImageData(0, top, width, rows);
    const { data } = image;
    for (let row = 0; row < rows; row += 1) {
      const y = top + row;
      for (let x = 0; x < width; x += 1) {
        const index = (row * width + x) * 4 + 3;
        const alpha = data[index];
        if (alpha === 0 || alpha === 255) continue;
        const threshold =
          0.5 + 0.25 * (wave[x + y + height] + wave[x - y + height]);
        data[index] =
          alpha >= 247 || (alpha > 10 && alpha / 255 > threshold) ? 255 : 0;
      }
    }
    context.putImageData(image, 0, top);
  }
}

/** Desenha o lado em edicao em um canvas, com fontes e fotos embutidas. */
export async function drawArtCanvas(
  state: GeneratorState,
  options: ExportOptions & { width: number },
) {
  const { transparent } = options;
  const { svg, fontsEmbedded, frame, pixels } = await makeSvgDocument(
    state,
    options,
    options.width,
  );
  const { width, height } = pixels;
  const sourceUrl = URL.createObjectURL(
    new Blob([svg], { type: "image/svg+xml" }),
  );
  try {
    const image = new Image();
    image.src = sourceUrl;
    await image.decode();

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D indisponivel");
    if (!transparent) {
      context.fillStyle = "#000";
      context.fillRect(0, 0, width, height);
    }
    context.drawImage(image, 0, 0, width, height);
    return { canvas, context, fontsEmbedded, frame };
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}

export async function exportArtAsPng(
  state: GeneratorState,
  options: ExportOptions & { width: number },
): Promise<ExportResult> {
  const { canvas, context, fontsEmbedded } = await drawArtCanvas(
    state,
    options,
  );
  const hasGlow = state.kind === "art" && STYLES[state.style].hasGlow;
  if (options.transparent && hasGlow) screenTransparency(context);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) =>
        result ? resolve(result) : reject(new Error("Falha ao gerar PNG")),
      "image/png",
    );
  });
  downloadBlob(
    setPngDensity(blob, options.width / getSheetWidth(state.scale)),
    `${makeBaseFilename(state)}-${canvas.width}px.png`,
  );
  return { fontsEmbedded };
}
