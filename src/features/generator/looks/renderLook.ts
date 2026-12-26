import { LOOK_HEIGHT, LOOK_WIDTH, type Look } from "./looks";

// A camiseta das fotos e branca, entao cada ponto dela ja diz quanta luz (e de
// que cor) bate ali. Tecido e tinta recebem essa mesma luz: dai vem as dobras.

const AREA = LOOK_WIDTH * LOOK_HEIGHT;

interface LookPhoto {
  pixels: Uint8ClampedArray;
  /** 0 a 1: quanto do ponto e camiseta. */
  mask: Float32Array;
  /** Luz em cada ponto; 1 e a camiseta bem iluminada. */
  light: Float32Array;
  /** Relevo suave, que entorta a estampa nas dobras. */
  relief: Float32Array;
  /** Cor da luz da cena. */
  tint: [number, number, number];
}

export interface Print {
  image: HTMLCanvasElement;
  /** Em larguras da estampa padrao, a partir do meio e do topo dela. */
  x: number;
  y: number;
  width: number;
}

export interface Fabric {
  color: [number, number, number];
  /** Manchas claras da malha lavada. */
  isWashed: boolean;
}

function createContext() {
  const canvas = document.createElement("canvas");
  canvas.width = LOOK_WIDTH;
  canvas.height = LOOK_HEIGHT;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas 2D indisponivel");
  return context;
}

async function readPixels(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  const context = createContext();
  context.drawImage(image, 0, 0, LOOK_WIDTH, LOOK_HEIGHT);
  return context.getImageData(0, 0, LOOK_WIDTH, LOOK_HEIGHT).data;
}

/** Media movel dentro da camiseta, sem puxar a cor do fundo. */
function smooth(source: Float32Array, mask: Float32Array, radius: number) {
  const pass = (input: Float32Array, step: number, length: number, lanes: number, jump: number) => {
    const output = new Float32Array(AREA);
    for (let lane = 0; lane < lanes; lane += 1) {
      const start = lane * jump;
      let sum = 0;
      let weight = 0;
      for (let i = -radius; i < length; i += 1) {
        const enter = start + (i + radius) * step;
        const leave = start + (i - radius - 1) * step;
        if (i + radius < length) {
          sum += input[enter] * mask[enter];
          weight += mask[enter];
        }
        if (i - radius - 1 >= 0) {
          sum -= input[leave] * mask[leave];
          weight -= mask[leave];
        }
        if (i >= 0) output[start + i * step] = weight > 0.5 ? sum / weight : 1;
      }
    }
    return output;
  };
  const rows = pass(source, 1, LOOK_WIDTH, LOOK_HEIGHT, LOOK_WIDTH);
  return pass(rows, LOOK_WIDTH, LOOK_HEIGHT, LOOK_WIDTH, 1);
}

const loading = new Map<string, Promise<LookPhoto>>();

export function loadLook(look: Look): Promise<LookPhoto> {
  let task = loading.get(look.id);
  if (!task) {
    task = readLook(look);
    task.catch(() => loading.delete(look.id));
    loading.set(look.id, task);
  }
  return task;
}

async function readLook({ id, relief: strength }: Look): Promise<LookPhoto> {
  const [pixels, maskPixels] = await Promise.all([
    readPixels(`/looks/${id}.webp`),
    readPixels(`/looks/${id}-mask.webp`),
  ]);
  const mask = Float32Array.from({ length: AREA }, (_, i) => maskPixels[i * 4] / 255);
  const luma = Float32Array.from(
    { length: AREA },
    (_, i) =>
      pixels[i * 4] * 0.299 + pixels[i * 4 + 1] * 0.587 + pixels[i * 4 + 2] * 0.114,
  );

  const total = [0, 0, 0];
  const levels: number[] = [];
  for (let i = 0; i < AREA; i += 7) {
    if (mask[i] < 0.98) continue;
    levels.push(luma[i]);
    for (let channel = 0; channel < 3; channel += 1) {
      total[channel] += pixels[i * 4 + channel];
    }
  }
  levels.sort((a, b) => a - b);
  const bright = levels[Math.floor(levels.length * 0.75)];
  const mean = (total[0] + total[1] + total[2]) / 3;

  const light = luma.map((value) =>
    Math.max(0.2, Math.min(1.3, 1 + (value / bright - 1) * strength)),
  );
  return {
    pixels,
    mask,
    light,
    relief: smooth(light, mask, 7),
    // Meio caminho: a tinta puxa para a luz da cena sem mudar de cor.
    tint: total.map((value) => 1 + (value / mean - 1) * 0.6) as LookPhoto["tint"],
  };
}

/** Manchas da lavagem: ruido em duas escalas, sempre igual. */
function createStains() {
  const cell = (x: number, y: number) => {
    const wave = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return wave - Math.floor(wave);
  };
  const noise = (x: number, y: number) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const ease = (t: number) => t * t * (3 - 2 * t);
    const tx = ease(x - x0);
    const ty = ease(y - y0);
    const top = cell(x0, y0) * (1 - tx) + cell(x0 + 1, y0) * tx;
    const bottom = cell(x0, y0 + 1) * (1 - tx) + cell(x0 + 1, y0 + 1) * tx;
    return top * (1 - ty) + bottom * ty;
  };
  return (x: number, y: number, unit: number) =>
    (noise(x / (unit * 0.07), y / (unit * 0.07)) - 0.5) * 0.2 +
    (noise(x / (unit * 0.015), y / (unit * 0.015)) - 0.5) * 0.24;
}

/** Quanto a estampa anda por unidade de relevo, em larguras dela. */
const BEND = 0.11;
/** Dobra funda puxa so ate aqui, para nao rasgar o desenho. */
const MAX_SLOPE = 0.045;
const limitSlope = (value: number) =>
  Math.max(-MAX_SLOPE, Math.min(MAX_SLOPE, value || 0));

/** Veste a camiseta da foto com a cor e a estampa pedidas. */
export function renderLook(
  look: Look,
  photo: LookPhoto,
  fabric: Fabric,
  print: Print | null,
): HTMLCanvasElement {
  const context = createContext();
  const output = context.createImageData(LOOK_WIDTH, LOOK_HEIGHT);
  const { data } = output;
  data.set(photo.pixels);
  const { mask, light, relief, tint } = photo;

  const art = print?.image
    .getContext("2d")
    ?.getImageData(0, 0, print.image.width, print.image.height);
  const { x: centerX, top, width: unit, angle } = look.print;
  const cos = Math.cos((-angle * Math.PI) / 180);
  const sin = Math.sin((-angle * Math.PI) / 180);
  const stain = fabric.isWashed ? createStains() : null;
  // Tecido escuro esconde as dobras: a luz precisa pesar mais nele.
  const depth = Math.max(...fabric.color) < 110 ? 1.7 : 1;
  const isWhite = Math.min(...fabric.color) > 200;

  const ink = [0, 0, 0, 0];
  /** Cor da estampa no ponto, ja misturada pela transparencia. */
  const readInk = (index: number, px: number, py: number) => {
    ink.fill(0);
    if (!art || !print) return;
    const dx = (px - centerX) / unit;
    const dy = (py - top) / unit;
    const slopeX = limitSlope(relief[index + 3] - relief[index - 3]);
    const slopeY = limitSlope(
      relief[index + 3 * LOOK_WIDTH] - relief[index - 3 * LOOK_WIDTH],
    );
    const scale = art.width / print.width;
    const u = (dx * cos - dy * sin - print.x + print.width / 2 + slopeX * BEND) * scale - 0.5;
    const v = (dx * sin + dy * cos - print.y + slopeY * BEND) * scale - 0.5;
    if (u < 0 || v < 0 || u >= art.width - 1 || v >= art.height - 1) return;
    const u0 = Math.floor(u);
    const v0 = Math.floor(v);
    for (let corner = 0; corner < 4; corner += 1) {
      const right = corner % 2;
      const below = corner >> 1;
      const weight = (right ? u - u0 : 1 - u + u0) * (below ? v - v0 : 1 - v + v0);
      const at = ((v0 + below) * art.width + u0 + right) * 4;
      const alpha = (art.data[at + 3] / 255) * weight;
      ink[3] += alpha;
      for (let channel = 0; channel < 3; channel += 1) {
        ink[channel] += art.data[at + channel] * alpha;
      }
    }
  };

  for (let y = 0; y < LOOK_HEIGHT; y += 1) {
    for (let x = 0; x < LOOK_WIDTH; x += 1) {
      const index = y * LOOK_WIDTH + x;
      const cover = mask[index];
      if (cover < 0.01) continue;
      readInk(index, x, y);
      const shade = light[index];
      const dark = shade ** depth;
      const wash = stain ? 1 + stain(x, y, unit) : 1;
      for (let channel = 0; channel < 3; channel += 1) {
        const at = index * 4 + channel;
        // A camiseta branca ja esta na foto.
        const cloth = isWhite
          ? photo.pixels[at]
          : (fabric.color[channel] * wash * dark + 9 * Math.max(0, shade - 0.7)) *
            tint[channel];
        const paint = ink[channel] * 0.95 * Math.min(1.06, shade) * tint[channel];
        const shirt = cloth * (1 - ink[3]) + paint;
        data[at] = photo.pixels[at] * (1 - cover) + shirt * cover;
      }
    }
  }
  context.putImageData(output, 0, 0);
  return context.canvas;
}
