/** Imagem em tons de cinza com recorte; a base de toda reticula. */
export interface ToneMap {
  width: number;
  height: number;
  /** Luminosidade, 0 a 1. */
  tone: Float32Array;
  /** 1 onde existe assunto, 0 no fundo. */
  alpha: Float32Array;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Crop {
  zoom: number;
  /** Deslocamento do enquadramento, de -1 a 1. */
  x: number;
  y: number;
}

export const FULL_CROP: Crop = { zoom: 1, x: 0, y: 0 };

export const TREATMENTS = ["dots", "lines", "pixels"] as const;
export type Treatment = (typeof TREATMENTS)[number];

export type CutShape = "rect" | "circle";

type Sampler = (px: number, py: number) => { tone: number; alpha: number };

function createSampler(
  map: ToneMap,
  rect: Rect,
  crop: Crop,
  shape: CutShape,
): Sampler {
  // Preenche o retangulo sem distorcer, como object-fit: cover.
  const scale =
    Math.max(rect.w / map.width, rect.h / map.height) * Math.max(1, crop.zoom);
  const spareX = map.width - rect.w / scale;
  const spareY = map.height - rect.h / scale;
  const left = (spareX / 2) * (1 + crop.x);
  const top = (spareY / 2) * (1 + crop.y);
  const radius = Math.min(rect.w, rect.h) / 2;

  return (px, py) => {
    const dx = px - rect.x;
    const dy = py - rect.y;
    if (dx < 0 || dy < 0 || dx > rect.w || dy > rect.h) {
      return { tone: 0, alpha: 0 };
    }
    if (
      shape === "circle" &&
      Math.hypot(dx - rect.w / 2, dy - rect.h / 2) > radius
    ) {
      return { tone: 0, alpha: 0 };
    }
    const fx = Math.max(0, Math.min(map.width - 1.001, left + dx / scale));
    const fy = Math.max(0, Math.min(map.height - 1.001, top + dy / scale));
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const tx = fx - x0;
    const ty = fy - y0;
    const index = y0 * map.width + x0;
    const mix = (data: Float32Array) =>
      (data[index] * (1 - tx) + data[index + 1] * tx) * (1 - ty) +
      (data[index + map.width] * (1 - tx) + data[index + map.width + 1] * tx) *
        ty;
    return { tone: mix(map.tone), alpha: mix(map.alpha) };
  };
}

export interface ScreenOptions {
  color: string;
  treatment: Treatment;
  /** Tinta onde a imagem e clara (tecido escuro) ou escura (bloco de cor). */
  ink: "light" | "dark";
  pitch?: number;
  crop?: Crop;
  shape?: CutShape;
}

const LEVELS = 14;
const n = (value: number) => String(Math.round(value * 10) / 10);

const screenCache = new WeakMap<ToneMap, Map<string, string>>();
const CACHE_LIMIT = 12;

/** Converte a imagem em vetores de uma cor so, prontos para impressao. */
export function screenPrint(
  map: ToneMap,
  rect: Rect,
  options: ScreenOptions,
): string {
  // Mover uma peca ou editar o texto nao deve recalcular a reticula.
  let entries = screenCache.get(map);
  if (!entries) {
    entries = new Map();
    screenCache.set(map, entries);
  }
  const key = JSON.stringify([rect, options]);
  const cached = entries.get(key);
  if (cached !== undefined) return cached;
  const markup = drawScreen(map, rect, options);
  if (entries.size >= CACHE_LIMIT) {
    entries.delete(entries.keys().next().value ?? "");
  }
  entries.set(key, markup);
  return markup;
}

function drawScreen(
  map: ToneMap,
  rect: Rect,
  {
    color,
    treatment,
    ink,
    pitch = 2.5,
    crop = FULL_CROP,
    shape = "rect",
  }: ScreenOptions,
): string {
  const sample = createSampler(map, rect, crop, shape);
  const inkAt = (px: number, py: number) => {
    const { tone, alpha } = sample(px, py);
    if (alpha < 0.5) return 0;
    return ink === "light" ? tone : 1 - tone;
  };

  if (treatment === "pixels") {
    return ditherRuns(inkAt, rect, color, pitch * 0.62);
  }

  const buckets: string[] = Array.from({ length: LEVELS + 1 }, () => "");
  if (treatment === "lines") {
    const step = pitch * 0.9;
    for (let y = rect.y + pitch / 2; y < rect.y + rect.h; y += pitch) {
      let start = rect.x;
      let level = 0;
      for (let x = rect.x; x <= rect.x + rect.w + step; x += step) {
        const next =
          x > rect.x + rect.w ? 0 : Math.round(inkAt(x, y) * LEVELS);
        if (next === level) continue;
        if (level > 0) buckets[level] += `M${n(start)} ${n(y)}H${n(x)}`;
        start = x;
        level = next;
      }
    }
  } else {
    // Reticula a 45 graus: linhas alternadas deslocadas meio passo.
    const rowStep = pitch / 2;
    let row = 0;
    for (let y = rect.y + rowStep; y < rect.y + rect.h; y += rowStep) {
      const shift = row % 2 === 0 ? pitch / 2 : 0;
      for (let x = rect.x + shift; x < rect.x + rect.w; x += pitch) {
        const level = Math.round(inkAt(x, y) * LEVELS);
        if (level > 0) buckets[level] += `M${n(x)} ${n(y)}h0`;
      }
      row += 1;
    }
  }

  const cap = treatment === "dots" ? "round" : "butt";
  const paths = buckets
    .map((path, level) => {
      if (!path) return "";
      const amount = level / LEVELS;
      const width =
        treatment === "dots"
          ? pitch * 1.06 * Math.sqrt(amount)
          : pitch * 0.96 * amount;
      return `<path d="${path}" stroke-width="${width.toFixed(2)}"/>`;
    })
    .join("");
  return `<g fill="none" stroke="${color}" stroke-linecap="${cap}">${paths}</g>`;
}

/** Pontilhado Atkinson: visual de fotocopia / tela de 1 bit. */
function ditherRuns(
  inkAt: (px: number, py: number) => number,
  rect: Rect,
  color: string,
  size: number,
) {
  const cols = Math.floor(rect.w / size);
  const rows = Math.floor(rect.h / size);
  const values = new Float32Array(cols * rows);
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      values[y * cols + x] = inkAt(
        rect.x + (x + 0.5) * size,
        rect.y + (y + 0.5) * size,
      );
    }
  }
  const spread = (x: number, y: number, error: number) => {
    if (x >= 0 && x < cols && y < rows && values[y * cols + x] > 0) {
      values[y * cols + x] += error;
    }
  };
  let path = "";
  for (let y = 0; y < rows; y += 1) {
    let start = -1;
    for (let x = 0; x <= cols; x += 1) {
      let on = false;
      if (x < cols) {
        const value = values[y * cols + x];
        on = value > 0.5;
        const error = (value - (on ? 1 : 0)) / 8;
        spread(x + 1, y, error);
        spread(x + 2, y, error);
        spread(x - 1, y + 1, error);
        spread(x, y + 1, error);
        spread(x + 1, y + 1, error);
        spread(x, y + 2, error);
      }
      if (on && start < 0) start = x;
      if (!on && start >= 0) {
        path += `M${n(rect.x + start * size)} ${n(rect.y + (y + 0.5) * size)}h${n((x - start) * size)}`;
        start = -1;
      }
    }
  }
  return `<path d="${path}" fill="none" stroke="${color}" stroke-width="${(size * 1.04).toFixed(2)}"/>`;
}

/** Silhueta chapada do assunto, para separar a imagem do que esta atras. */
export function silhouette(
  map: ToneMap,
  rect: Rect,
  color: string,
  crop: Crop = FULL_CROP,
  shape: CutShape = "rect",
  grow = 2,
): string {
  const sample = createSampler(map, rect, crop, shape);
  const step = 1.5;
  let path = "";
  for (let y = rect.y; y < rect.y + rect.h; y += step) {
    let start = -1;
    for (let x = rect.x; x <= rect.x + rect.w + step; x += step) {
      const inside = sample(x, y).alpha >= 0.5;
      if (inside && start < 0) start = x;
      if (!inside && start >= 0) {
        path += `M${n(start)} ${n(y)}H${n(x)}`;
        start = -1;
      }
    }
  }
  return `<path d="${path}" fill="none" stroke="${color}" stroke-linecap="round" stroke-width="${(step + grow * 2).toFixed(1)}"/>`;
}
