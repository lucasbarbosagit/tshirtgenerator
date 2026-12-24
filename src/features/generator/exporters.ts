import { buildEmbeddedFontCss } from "./fontEmbedding";
import { loadPhoto } from "./brutal/photos";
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
      : `${getLayoutName(state.layoutIndex).toLowerCase()}-${state.geometry}`;
  return `estampai-${layout}-${seed}`;
}

async function makeSvgDocument(
  state: GeneratorState,
  { transparent }: ExportOptions,
  size = "",
) {
  const { photoId } = state.brutal;
  const photo =
    state.style === "brutal" && photoId ? await loadPhoto(photoId) : null;
  const art = renderArt(state, { photo, background: !transparent }).markup;

  let fontCss = "";
  try {
    fontCss = await buildEmbeddedFontCss(art);
  } catch (error) {
    console.warn("Exportando sem fontes embutidas", error);
  }
  const style = fontCss ? `<style>${fontCss}</style>` : "";
  return {
    svg: `<svg viewBox="0 0 400 480"${size} xmlns="http://www.w3.org/2000/svg">${style}${art}</svg>`,
    fontsEmbedded: fontCss !== "",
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
