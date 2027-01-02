import { loadArtAssets } from "../assets";
import { embedArt } from "../exporters";
import { FOLDED, getMockup, HUNG, PHOTO } from "../mockups";
import { showMainArt } from "../presets";
import { ART_WIDTH, renderArt } from "../renderArt";
import { getShirtHex } from "../shirtColors";
import { type GeneratorState } from "../types";
import { listColors } from "./laneColor";

/** Uma camiseta ja estampada, aberta no cabide e dobrada. */
export interface Garment {
  key: number;
  state: GeneratorState;
  /** As partes da camiseta; `--open` no CSS diz quanto ela abriu. */
  picture: HTMLElement;
  /** Cores de parede que combinam, da preferida para a ultima. */
  colors: string[];
  /** Fundo em uso; vazio enquanto ela esta fora da fila. */
  color: string;
}

const SCALE = 2.5;

const WIDTH = HUNG.width;
/** Folga para a estampa ficar nitida em tela grande. */
const ZOOM = 1.25;

interface Strip {
  x: number;
  width: number;
}

let lastKey = 0;

async function loadImage(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

async function loadArt(state: GeneratorState, getTurn?: () => Promise<void>) {
  const assets = await loadArtAssets(state);
  await getTurn?.();
  const { markup, height } = renderArt(state, { ...assets, background: false });
  const { art, style } = await embedArt(markup);
  await getTurn?.();
  const svg = `<svg viewBox="0 0 ${ART_WIDTH} ${height}" width="${ART_WIDTH * SCALE}" height="${height * SCALE}" xmlns="http://www.w3.org/2000/svg">${style}${art}</svg>`;
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    return await loadImage(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Camisetas ja baixadas: sao poucas, e todas voltam o tempo todo. */
const photos = new Map<string, Promise<HTMLImageElement>>();
function loadPhoto(src: string) {
  const known = photos.get(src);
  if (known) return known;
  const photo = loadImage(src);
  photos.set(src, photo);
  photo.catch(() => photos.delete(src));
  return photo;
}

async function toCanvas(sheet: HTMLCanvasElement, name: string, { x, width }: Strip) {
  const canvas = document.createElement("canvas");
  canvas.className = name;
  canvas.width = width * ZOOM;
  canvas.height = sheet.height;
  const bitmap = await createImageBitmap(sheet, x * ZOOM, 0, canvas.width, sheet.height);
  canvas.getContext("bitmaprenderer")?.transferFromImageBitmap(bitmap);
  return canvas;
}

/** So as cores de parede, sem montar a camiseta. */
export async function loadGarmentColors(state: GeneratorState) {
  const main = showMainArt(state);
  return listColors(await loadArt(main), main.seed, getShirtHex(main.shirtColor));
}

/** `getTurn` segura as partes pesadas enquanto a fila anda. */
export async function makeGarment(
  state: GeneratorState,
  getTurn?: () => Promise<void>,
): Promise<Garment> {
  const main = showMainArt(state);
  const mockup = getMockup(main);
  const [art, hung, folded] = await Promise.all([
    loadArt(main, getTurn),
    loadPhoto(mockup.hung),
    loadPhoto(mockup.folded ?? mockup.hung),
  ]);
  const artWidth = ((main.scale * mockup.size) / 100) * WIDTH;

  /** Estampa a foto; `x` e `y` sao o canto dela no quadro da camiseta. */
  const print = (photo: HTMLImageElement, x: number, y: number) => {
    const sheet = document.createElement("canvas");
    sheet.width = photo.width * ZOOM;
    sheet.height = photo.height * ZOOM;
    // Desenha na hora; na placa de video o trabalho ficaria para o meio da corrida.
    const context = sheet.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Canvas indisponivel");
    context.scale(ZOOM, ZOOM);
    context.drawImage(photo, 0, 0);
    context.globalCompositeOperation =
      mockup.blend === "normal" ? "source-over" : mockup.blend;
    context.drawImage(
      art,
      (WIDTH - artWidth) / 2 - x,
      (mockup.top / 100) * PHOTO.height - y,
      artWidth,
      (artWidth * art.height) / art.width,
    );
    return sheet;
  };

  await getTurn?.();
  const open = print(hung, 0, HUNG.y);
  await getTurn?.();
  const closed = print(folded, FOLDED.x, FOLDED.y);
  const right = FOLDED.x + folded.width;
  const picture = document.createElement("span");
  picture.append(
    await toCanvas(open, "sleeve left", { x: 0, width: FOLDED.x }),
    await toCanvas(open, "sleeve right", { x: right, width: WIDTH - right }),
    await toCanvas(open, "body", { x: FOLDED.x, width: folded.width }),
    await toCanvas(closed, "folded", { x: 0, width: folded.width }),
  );
  await getTurn?.();
  return {
    key: ++lastKey,
    state,
    picture,
    colors: listColors(art, main.seed, getShirtHex(main.shirtColor)),
    color: "",
  };
}
