import { buildEmbeddedFontCss } from "./fontEmbedding";
import { loadArtAssets } from "./assets";
import { getLayoutName } from "./presets";
import { renderArt } from "./renderArt";
import { type GeneratorState } from "./types";

export const PNG_WIDTHS = [1200, 2400, 3600] as const;
export type PngWidth = (typeof PNG_WIDTHS)[number];

export interface ExportOptions {
  transparent: boolean;
}

export interface ExportResult {
  /** false quando as fontes nao puderam ser baixadas (ex.: sem internet). */
  fontsEmbedded: boolean;
}

function makeBaseFilename(state: GeneratorState) {
  const seed = String(state.seed).padStart(5, "0");
  const layout =
    state.style === "brutal"
      ? state.brutal.composition
      : state.style === "bootleg"
        ? `bootleg-${state.bootleg.layout}`
        : `${getLayoutName(state.layoutIndex).toLowerCase()}-${state.geometry}`;
  return `estampai-${layout}-${seed}`;
}

async function makeSvgDocument(
  state: GeneratorState,
  { transparent }: ExportOptions,
  size = "",
) {
  const assets = await loadArtAssets(state);
  const art = renderArt(state, { ...assets, background: !transparent }).markup;

  let fontCss = "";
  // O bootleg usa contornos: nao depende de fonte nenhuma.
  const needsFonts = art.includes("<text");
  try {
    if (needsFonts) fontCss = await buildEmbeddedFontCss(art);
  } catch (error) {
    console.warn("Exportando sem fontes embutidas", error);
  }
  const style = fontCss ? `<style>${fontCss}</style>` : "";
  return {
    svg: `<svg viewBox="0 0 400 480"${size} xmlns="http://www.w3.org/2000/svg">${style}${art}</svg>`,
    fontsEmbedded: !needsFonts || fontCss !== "",
  };
}

function triggerDownload(blob: Blob, filename: string) {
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
  triggerDownload(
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

export async function exportArtAsPng(
  state: GeneratorState,
  options: ExportOptions & { width: PngWidth },
): Promise<ExportResult> {
  const { width, transparent } = options;
  const height = width * 1.2;
  const { svg, fontsEmbedded } = await makeSvgDocument(
    state,
    options,
    ` width="${width}" height="${height}"`,
  );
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
    if (transparent && state.style === "bootleg") screenTransparency(context);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) =>
          result ? resolve(result) : reject(new Error("Falha ao gerar PNG")),
        "image/png",
      );
    });
    triggerDownload(blob, `${makeBaseFilename(state)}-${width}px.png`);
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
  return { fontsEmbedded };
}
