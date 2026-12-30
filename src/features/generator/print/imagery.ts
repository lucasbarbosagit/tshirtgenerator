import { SKULL_HEIGHT, SKULL_TONES, SKULL_WIDTH } from "./skullData";
import { type ToneMap } from "./tone";

// Imagens centrais livres de direitos: a caveira parte de uma foto CC0 e as
// outras sao geradas por codigo.

export const IMAGE_IDS = [
  "skull",
  "eye",
  "flower",
] as const;
export type ImageId = (typeof IMAGE_IDS)[number];

const WIDTH = 250;
const HEIGHT = 300;

/** Math.hypot e correto, mas lento demais para milhoes de chamadas. */
export const length = (x: number, y: number, z = 0) =>
  Math.sqrt(x * x + y * y + z * z);
const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
export const smooth = (a: number, b: number, value: number) => {
  const t = clamp01((value - a) / (b - a));
  return t * t * (3 - 2 * t);
};
function hash(x: number, y: number) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function noise(x: number, y: number) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const tx = smooth(0, 1, x - x0);
  const ty = smooth(0, 1, y - y0);
  return (
    (hash(x0, y0) * (1 - tx) + hash(x0 + 1, y0) * tx) * (1 - ty) +
    (hash(x0, y0 + 1) * (1 - tx) + hash(x0 + 1, y0 + 1) * tx) * ty
  );
}

export function fbm(x: number, y: number, octaves: number) {
  let sum = 0;
  let amplitude = 0.5;
  for (let i = 0; i < octaves; i += 1) {
    sum += amplitude * noise(x, y);
    x = x * 2.03 + 17.1;
    y = y * 2.03 + 9.7;
    amplitude *= 0.5;
  }
  return sum;
}

export function createMap(
  paint: (x: number, y: number) => { tone: number; alpha: number } | null,
): ToneMap {
  const tone = new Float32Array(WIDTH * HEIGHT);
  const alpha = new Float32Array(WIDTH * HEIGHT);
  for (let py = 0; py < HEIGHT; py += 1) {
    for (let px = 0; px < WIDTH; px += 1) {
      // Eixo x de -1 a 1; y de -1.2 (base) a 1.2 (topo).
      const x = ((px + 0.5) / WIDTH) * 2 - 1;
      const y = 1.2 - ((py + 0.5) / HEIGHT) * 2.4;
      const pixel = paint(x, y);
      if (!pixel) continue;
      tone[py * WIDTH + px] = clamp01(pixel.tone);
      alpha[py * WIDTH + px] = pixel.alpha;
    }
  }
  return { width: WIDTH, height: HEIGHT, tone, alpha };
}

function skull(): ToneMap {
  const packed = atob(SKULL_TONES);
  const size = SKULL_WIDTH * SKULL_HEIGHT;
  const tone = new Float32Array(size);
  const alpha = new Float32Array(size);
  for (let i = 0; i < size; i += 1) {
    const byte = packed.charCodeAt(i >> 1);
    const level = i % 2 === 0 ? byte >> 4 : byte & 15;
    if (level === 0) continue;
    tone[i] = (level - 1) / 14;
    alpha[i] = 1;
  }
  return { width: SKULL_WIDTH, height: SKULL_HEIGHT, tone, alpha };
}

/** Pinta um fio curvo que afina ate a ponta: cilios e sobrancelha. */
function paintHair(
  map: ToneMap,
  [from, bend, to]: [number, number][],
  thickness: number,
  darkness: number,
) {
  const toPixel = ([x, y]: [number, number]) => [
    ((x + 1) / 2) * WIDTH,
    ((1.2 - y) / 2.4) * HEIGHT,
  ];
  const [a, b, c] = [from, bend, to].map(toPixel);
  const steps = 26;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const s = 1 - t;
    const px = s * s * a[0] + 2 * s * t * b[0] + t * t * c[0];
    const py = s * s * a[1] + 2 * s * t * b[1] + t * t * c[1];
    const radius = thickness * (1 - t * 0.88);
    const reach = Math.ceil(radius + 1);
    for (let y = Math.floor(py) - reach; y <= py + reach; y += 1) {
      for (let x = Math.floor(px) - reach; x <= px + reach; x += 1) {
        if (x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT) continue;
        const cover = clamp01(radius + 0.5 - length(x + 0.5 - px, y + 0.5 - py));
        const index = y * WIDTH + x;
        if (cover > 0 && map.alpha[index] > 0) {
          map.tone[index] = Math.min(
            map.tone[index],
            map.tone[index] * (1 - cover * darkness),
          );
        }
      }
    }
  }
}

// Palpebras: canto interno (esquerda) mais baixo, arco alto fora do centro.
const inner = -0.8;
const outer = 0.8;
const span = (x: number) => clamp01((x - inner) / (outer - inner));
const tilt = (x: number) => -0.07 + (x - inner) * 0.075;
const upper = (x: number) => {
  const t = span(x);
  return tilt(x) + 0.42 * Math.sin(Math.PI * t ** 0.86) ** 0.82;
};
const lower = (x: number) => {
  const t = span(x);
  return tilt(x) - 0.27 * Math.sin(Math.PI * t ** 1.18) ** 0.9;
};

/** Olho em foto fechada: a pele vai ate a borda do quadro. */
function eye() {
  const [ix, iy, iris] = [0.02, 0.09, 0.35];

  const map = createMap((x, y) => {
    const top = upper(x);
    const bottom = lower(x);
    const isOpen = x > inner && x < outer && y < top && y > bottom;
    if (isOpen) {
      const radius = length(x - ix, y - iy);
      const angle = Math.atan2(y - iy, x - ix);
      // A palpebra de cima faz sombra sobre o globo.
      const shadow = 0.22 + 0.78 * smooth(0, 0.2, top - y);
      if (length((x - ix + 0.12) / 0.075, (y - iy - 0.13) / 0.095) < 1) {
        return { tone: 1, alpha: 1 };
      }
      if (radius < 0.135) return { tone: 0, alpha: 1 };
      if (radius < iris) {
        const fibers =
          0.35 +
          0.5 * noise(angle * 22 + 80, radius * 4) +
          0.35 * noise(angle * 9 + 40, radius * 14);
        const edge = smooth(iris, iris - 0.075, radius);
        const collar = smooth(0.135, 0.2, radius);
        const glow = 0.5 + 0.6 * clamp01(0.45 - (y - iy) * 1.7);
        return { tone: fibers * edge * collar * glow * shadow * 1.05, alpha: 1 };
      }
      const roundness = 1 - 0.5 * Math.abs((x - 0.02) / 0.8) ** 2.2;
      const vein =
        smooth(0.028, 0, Math.abs(fbm(x * 6 + 9, y * 10, 3) - 0.45)) *
        smooth(0.45, 0.75, Math.abs(x)) *
        0.3;
      const duct = smooth(0.13, 0.02, x - inner) * 0.35;
      return { tone: (roundness - vein - duct) * shadow, alpha: 1 };
    }

    const edge = length(x * 0.98, (y - 0.06) * 0.94);
    // Pele iluminada de cima, com volume em volta do globo.
    const ball = length(x * 0.95, (y - 0.05) * 1.25);
    let skin = 0.88 - 0.4 * smooth(0.62, 1.45, edge) - 0.1 * x;
    // O nariz comeca no canto de dentro, e a maca do rosto fecha embaixo.
    skin -= smooth(-0.72, -1.05, x) * smooth(0.75, -0.1, y) * 0.24;
    skin -= smooth(-0.62, -1.2, y) * 0.16;
    skin += 0.16 * smooth(0.75, 0.35, ball) * (y > 0 ? 1 : 0.4);
    if (y >= top) {
      const over = y - top;
      const reach = smooth(-0.92, -0.6, x) * smooth(0.98, 0.7, x);
      // Dobra da palpebra: linha fina e sombra que se desfaz para cima.
      const crease = 0.115 + 0.05 * Math.sin(Math.PI * span(x));
      const above = over - crease;
      if (above >= 0) skin -= smooth(0.17, 0, above) * 0.42 * reach;
      skin -= smooth(0.016, 0, Math.abs(above)) * 0.5 * reach;
      skin -= smooth(0.028, 0, over) * 0.95 * reach;
      // Sombra do osso, entre a dobra e a sobrancelha.
      skin -= smooth(0.16, 0, Math.abs(y - 0.6 + 0.12 * x)) * 0.12;
    } else {
      const under = bottom - y;
      const reach = smooth(-0.85, -0.5, x) * smooth(0.9, 0.6, x);
      skin -= smooth(0.02, 0, under) * 0.5 * reach;
      skin += smooth(0.03, 0, Math.abs(under - 0.045)) * 0.14 * reach;
      skin -= smooth(0.05, 0, Math.abs(under - 0.16 - 0.05 * x)) * 0.24 * reach;
      skin -= smooth(0.09, 0, Math.abs(under - 0.31)) * 0.1 * reach;
    }
    skin += (fbm(x * 26 + 7, y * 26, 2) - 0.38) * 0.14;
    return { tone: skin, alpha: 1 };
  });

  // Cilios: nascem na borda, sobem abrindo em leque e curvam para fora.
  const upperCount = 46;
  for (let i = 0; i < upperCount; i += 1) {
    const t = (i + 0.5 + (hash(i, 3) - 0.5) * 0.7) / upperCount;
    const x = inner + 0.1 + t * (outer - inner - 0.1);
    const y = upper(x) + 0.004;
    const fan = (t - 0.4) * 1.5 + (hash(i, 9) - 0.5) * 0.22;
    const size = (0.13 + 0.13 * t) * (0.75 + 0.45 * hash(i, 5));
    paintHair(
      map,
      [
        [x, y],
        [x + fan * size * 0.55, y + size * 0.35],
        [x + fan * size * 1.35, y + size],
      ],
      1.5,
      0.97,
    );
  }
  const lowerCount = 26;
  for (let i = 0; i < lowerCount; i += 1) {
    const t = (i + 0.5 + (hash(i, 13) - 0.5) * 0.8) / lowerCount;
    const x = inner + 0.28 + t * (outer - inner - 0.34);
    const y = lower(x) - 0.012;
    const size = 0.055 + 0.05 * hash(i, 15);
    paintHair(
      map,
      [
        [x, y],
        [x + (t - 0.4) * size * 0.4, y - size * 0.6],
        [x + (t - 0.35) * size * 1.6, y - size],
      ],
      0.95,
      0.85,
    );
  }
  // Sobrancelha: fios inclinados sobre um arco que afina para fora.
  for (let i = 0; i < 230; i += 1) {
    const t = hash(i, 21) ** 0.9;
    const arc = 0.66 + 0.17 * Math.sin(Math.PI * (0.12 + t * 0.72)) - t * 0.1;
    const thick = 0.075 * (1 - t * 0.78);
    const x = -0.74 + t * 1.5;
    const y = arc + (hash(i, 23) - 0.5) * 2 * thick;
    const size = 0.1 + 0.07 * hash(i, 27);
    const rise = 0.75 - t * 1.05 + (hash(i, 29) - 0.5) * 0.3;
    paintHair(
      map,
      [
        [x, y],
        [x + size * 0.5, y + size * rise * 0.65],
        [x + size, y + size * rise * 0.6],
      ],
      1.15,
      0.8,
    );
  }
  return map;
}

/**
 * Olho solto, sem quadro em volta: so as palpebras, em um recorte que segue o
 * desenho delas e fecha em ponta nos cantos.
 */
function looseEye(): ToneMap {
  const full = getImage("eye");
  const reach = 0.12;
  const left = Math.floor(((inner - reach + 1) / 2) * WIDTH);
  const right = Math.ceil(((outer + reach + 1) / 2) * WIDTH);
  const row = (y: number) => ((1.2 - y) / 2.4) * HEIGHT;
  const top = Math.floor(row(0.68));
  const bottom = Math.ceil(row(-0.5));
  const width = right - left;
  const height = bottom - top;
  const tone = new Float32Array(width * height);
  const alpha = new Float32Array(width * height);
  for (let py = 0; py < height; py += 1) {
    for (let px = 0; px < width; px += 1) {
      const x = ((left + px + 0.5) / WIDTH) * 2 - 1;
      const y = 1.2 - ((top + py + 0.5) / HEIGHT) * 2.4;
      const t = clamp01((x - inner + reach) / (outer - inner + reach * 2));
      const swell = Math.sin(Math.PI * t) ** 0.55;
      const over = upper(x) + 0.23 * swell - y;
      const under = y - lower(x) + 0.13 * swell;
      const index = py * width + px;
      tone[index] = full.tone[(top + py) * WIDTH + left + px];
      alpha[index] = clamp01(0.5 + Math.min(over, under) * 90);
    }
  }
  return { width, height, tone, alpha, fit: "center" };
}

function flower() {
  // Dalia: aneis de petalas, das internas (na frente) para as externas.
  const rings = [
    { count: 7, inner: 0.0, reach: 0.2, width: 0.085 },
    { count: 10, inner: 0.06, reach: 0.34, width: 0.105 },
    { count: 13, inner: 0.14, reach: 0.5, width: 0.125 },
    { count: 15, inner: 0.24, reach: 0.67, width: 0.14 },
    { count: 17, inner: 0.36, reach: 0.83, width: 0.15 },
    { count: 19, inner: 0.48, reach: 0.98, width: 0.155 },
  ];
  return createMap((x, py) => {
    const y = py / 1.03;
    const radius = length(x, y);
    const angle = Math.atan2(y, x);
    if (radius < 0.055) return { tone: 0.12 + 0.6 * noise(x * 60, y * 60), alpha: 1 };
    for (let r = 0; r < rings.length; r += 1) {
      const ring = rings[r];
      const slot = (Math.PI * 2) / ring.count;
      const turn = r * 0.37;
      const base = Math.round((angle - turn) / slot);
      let best: { tone: number; height: number } | null = null;
      for (let k = base - 1; k <= base + 1; k += 1) {
        const id = ((k % ring.count) + ring.count) % ring.count;
        const wobble = (hash(id, r + 3) - 0.5) * 0.12;
        const petalAngle = k * slot + turn + wobble;
        const along = radius * Math.cos(angle - petalAngle);
        const across = radius * Math.sin(angle - petalAngle);
        const reach = ring.reach * (0.94 + 0.12 * hash(id, r));
        const t = (along - ring.inner) / (reach - ring.inner);
        if (t < 0 || t > 1) continue;
        const half = ring.width * Math.sin(Math.PI * t ** 0.72) ** 0.72;
        const s = across / half;
        if (Math.abs(s) > 1) continue;
        const facing = 0.5 + 0.5 * Math.cos(petalAngle - 2.2);
        const cup = 1 - 0.55 * s * s;
        const veins = 0.12 * Math.abs(Math.sin(s * 9 + t * 2));
        const tone =
          (0.1 + 0.95 * smooth(0, 0.75, t)) * cup * (0.6 + 0.45 * facing) -
          veins -
          smooth(0.82, 1, Math.abs(s)) * 0.5;
        const height = (id % 2) + 1 - Math.abs(s);
        if (!best || height > best.height) best = { tone, height };
      }
      if (best) return { tone: best.tone, alpha: 1 };
    }
    return null;
  });
}

const PAINTERS: Record<ImageId, () => ToneMap> = {
  skull,
  eye,
  flower,
};
const cache = new Map<ImageId, ToneMap>();

export function getImage(id: ImageId): ToneMap {
  let map = cache.get(id);
  if (!map) {
    map = PAINTERS[id]();
    cache.set(id, map);
  }
  return map;
}

let loose: ToneMap | null = null;

/** A imagem para ficar solta sobre a arte, sem um quadro que a corte. */
export function getLooseImage(id: ImageId): ToneMap {
  if (id !== "eye") return getImage(id);
  loose ??= looseEye();
  return loose;
}
