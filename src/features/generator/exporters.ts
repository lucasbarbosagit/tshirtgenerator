import { type GeneratorState, type LayoutType } from "./types";

function sanitizeName(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function makeBaseFilename(state: GeneratorState, layoutName: LayoutType) {
  const seed = String(state.seed).padStart(5, "0");
  const geo = sanitizeName(state.geometry);
  const layout = sanitizeName(layoutName);
  return `stmpd-${geo}-${layout}-${seed}`;
}

function makeSvgDocument(artMarkup: string) {
  return `<svg viewBox="0 0 400 480" xmlns="http://www.w3.org/2000/svg">${artMarkup}</svg>`;
}

function triggerDownload(blob: Blob, filename: string) {
  const href = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(href);
}

export function exportArtAsSvg(
  artMarkup: string,
  state: GeneratorState,
  layoutName: LayoutType,
) {
  const svg = makeSvgDocument(artMarkup);
  const filename = `${makeBaseFilename(state, layoutName)}.svg`;
  triggerDownload(new Blob([svg], { type: "image/svg+xml" }), filename);
}

export async function exportArtAsPng(
  artMarkup: string,
  state: GeneratorState,
  layoutName: LayoutType,
  width = 1200,
  height = 1440,
) {
  const svg = makeSvgDocument(artMarkup);
  const sourceUrl = URL.createObjectURL(
    new Blob([svg], { type: "image/svg+xml" }),
  );

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () =>
        reject(new Error("Falha ao carregar SVG para exportacao PNG"));
      img.src = sourceUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas 2D indisponivel para exportacao PNG");
    }

    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(image, 0, 0, width, height);

    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error("Falha ao gerar PNG"));
          return;
        }
        resolve(blob);
      }, "image/png");
    });

    const filename = `${makeBaseFilename(state, layoutName)}.png`;
    triggerDownload(pngBlob, filename);
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}
