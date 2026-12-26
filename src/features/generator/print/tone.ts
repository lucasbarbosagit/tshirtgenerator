/** Imagem em tons de cinza com recorte; a base de toda reticula. */
export interface ToneMap {
  width: number;
  height: number;
  /** Luminosidade, 0 a 1. */
  tone: Float32Array;
  /** 1 onde existe assunto, 0 no fundo. */
  alpha: Float32Array;
  /** Arquivo original, para imprimir sem reticula; os desenhos nao tem. */
  source?: { href: string; thumb: string };
  /**
   * Assunto recortado: cabe inteiro no quadro em vez de preenche-lo. "bottom"
   * apoia embaixo quem foi cortado pela borda da foto.
   */
  fit?: "center" | "bottom";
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

/** Jeitos de imprimir em uma cor so. */
export const SCREENS = ["dots", "lines", "pixels"] as const;
/** "none" deixa a imagem como veio. */
export const TREATMENTS = [...SCREENS, "none"] as const;
export type Treatment = (typeof TREATMENTS)[number];

export type CutShape = "rect" | "circle";

/** Encaixa sem distorcer: preenche o retangulo ou, no recorte, cabe nele. */
function frameMap(map: ToneMap, rect: Rect, crop: Crop) {
  const pick = map.fit ? Math.min : Math.max;
  const scale =
    pick(rect.w / map.width, rect.h / map.height) * Math.max(1, crop.zoom);
  const slackY = map.height - rect.h / scale;
  const y = map.fit === "bottom" && slackY < 0 ? 1 : crop.y;
  return {
    scale,
    left: ((map.width - rect.w / scale) / 2) * (1 + crop.x),
    top: (slackY / 2) * (1 + y),
  };
}

type Sampler = (px: number, py: number) => { tone: number; alpha: number };

function createSampler(
  map: ToneMap,
  rect: Rect,
  crop: Crop,
  shape: CutShape,
): Sampler {
  const { scale, left, top } = frameMap(map, rect, crop);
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
    const mapX = left + dx / scale;
    const mapY = top + dy / scale;
    if (mapX < -1 || mapY < -1 || mapX > map.width || mapY > map.height) {
      return { tone: 0, alpha: 0 };
    }
    const fx = Math.max(0, Math.min(map.width - 1.001, mapX));
    const fy = Math.max(0, Math.min(map.height - 1.001, mapY));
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
  /** Miniatura: usa a versao pequena da imagem. */
  isDraft?: boolean;
}

/** Imagem original no mesmo enquadramento da reticula. */
function drawOriginal(
  map: ToneMap,
  href: string,
  rect: Rect,
  crop: Crop,
  shape: CutShape,
) {
  const { left, top, scale } = frameMap(map, rect, crop);
  const view = [left, top, rect.w / scale, rect.h / scale]
    .map((value) => value.toFixed(2))
    .join(" ");
  const radius = Math.min(rect.w, rect.h) / scale / 2;
  const id = `photo-${Math.round(rect.x)}-${Math.round(rect.y)}`;
  const clip =
    shape === "circle"
      ? `<clipPath id="${id}"><circle cx="${(left + rect.w / scale / 2).toFixed(2)}" cy="${(top + rect.h / scale / 2).toFixed(2)}" r="${radius.toFixed(2)}"/></clipPath>`
      : "";
  return `<svg x="${n(rect.x)}" y="${n(rect.y)}" width="${n(rect.w)}" height="${n(rect.h)}" viewBox="${view}">${clip}<image href="${href}" width="${map.width}" height="${map.height}" preserveAspectRatio="none"${clip ? ` clip-path="url(#${id})"` : ""}/></svg>`;
}

/** Ponto fino o bastante para um desenho do gerador parecer liso. */
const FINE_PITCH = 1.5;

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
  if (options.treatment === "none" && map.source) {
    const { crop = FULL_CROP, shape = "rect", isDraft } = options;
    const { href, thumb } = map.source;
    return drawOriginal(map, isDraft ? thumb : href, rect, crop, shape);
  }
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
    treatment: wanted,
    ink,
    pitch: wantedPitch = 2.5,
    crop = FULL_CROP,
    shape = "rect",
  }: ScreenOptions,
): string {
  const treatment = wanted === "none" ? "dots" : wanted;
  const pitch =
    wanted === "none" ? Math.min(FINE_PITCH, wantedPitch) : wantedPitch;
  const sample = createSampler(map, rect, crop, shape);
  // Os pontos passam um pouco da borda e o recorte apara: terminando nela, a
  // meia-lua do ultimo ponto deixava a cor de baixo aparecer como um contorno.
  const right = rect.x + rect.w;
  const bottom = rect.y + rect.h;
  const inkAt = (px: number, py: number) => {
    const { tone, alpha } = sample(
      Math.max(rect.x, Math.min(right, px)),
      Math.max(rect.y, Math.min(bottom, py)),
    );
    if (alpha < 0.5) return 0;
    const amount = ink === "light" ? tone : 1 - tone;
    // Quase cheio vira cheio, e quase vazio some: sem poeira no fundo liso.
    if (amount > 0.94) return 1;
    return amount < 0.05 ? 0 : amount;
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
    for (let y = rect.y; y < bottom + rowStep; y += rowStep) {
      const shift = row % 2 === 0 ? 0 : pitch / 2;
      for (let x = rect.x + shift; x < right + pitch; x += pitch) {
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
  const dots = `<g fill="none" stroke="${color}" stroke-linecap="${cap}">${paths}</g>`;
  if (treatment !== "dots" || shape === "circle") return dots;
  const [x, y, w, h] = [rect.x, rect.y, rect.w, rect.h].map(n);
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">${dots}</svg>`;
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
