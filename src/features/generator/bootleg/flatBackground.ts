import { labelRegions } from "./regions";

// Desenho em fundo liso: os modelos sao treinados com fotos e se perdem em um
// personagem de cabelo preto no preto. Aqui sai so o fundo ligado a borda.

const WORK_SIDE = 640;
/** Diferenca que ainda conta como a mesma cor, por ruido do JPG. */
const SAME = 10;
const CLOSE_TO_BACKGROUND = 40;
/** Alcance, em pontos, do alisamento do contorno. */
const SOFT = 3;
/** Fundo ate este brilho pode esconder cabelo preto. */
const DARK = 60;
/** Quanto pode faltar no alto da figura para parecer cabelo escondido. */
const HAIR_GAP = { min: 0.04, max: 0.2 };
/** Mechas claras soltas da figura, sinal de que ha cabelo entre elas. */
const STRANDS = { count: 4, size: 12 };
/** Folga acima das mechas, em relacao a altura da figura. */
const HAIR_VOLUME = 0.07;

/** Alarga (ou, com `value` 0, encolhe) as areas marcadas. */
function spread(
  mask: Uint8Array,
  width: number,
  height: number,
  radius: number,
  value: 0 | 1,
) {
  const result = mask.slice();
  // Bordas de cada linha do circulo, para o contorno sair redondo.
  const spans = Array.from({ length: radius * 2 + 1 }, (_, i) =>
    Math.round(Math.sqrt(radius ** 2 - (i - radius) ** 2)),
  );
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (mask[y * width + x] !== value) continue;
      const isInside =
        x > 0 &&
        x < width - 1 &&
        y > 0 &&
        y < height - 1 &&
        mask[y * width + x - 1] === value &&
        mask[y * width + x + 1] === value &&
        mask[(y - 1) * width + x] === value &&
        mask[(y + 1) * width + x] === value;
      if (isInside) continue;
      spans.forEach((span, i) => {
        const row = y + i - radius;
        if (row < 0 || row >= height) return;
        const start = Math.max(0, x - span);
        const end = Math.min(width - 1, x + span);
        result.fill(value, row * width + start, row * width + end + 1);
      });
    }
  }
  return result;
}

/** Media dos vizinhos com a beirada refeita: arredonda sem embacar. */
function soften(mask: Uint8Array, width: number, height: number) {
  const blur = (source: ArrayLike<number>, step: number, limit: number) =>
    Float32Array.from(source, (_, i) => {
      const place = step === 1 ? i % width : Math.floor(i / width);
      let sum = 0;
      for (let d = -SOFT; d <= SOFT; d += 1) {
        const at = Math.max(0, Math.min(limit - 1, place + d));
        sum += source[i + (at - place) * step];
      }
      return sum / (SOFT * 2 + 1);
    });
  return blur(blur(mask, 1, width), width, height).map((value) =>
    Math.max(0, Math.min(1, (value - 0.3) / 0.4)),
  );
}

/**
 * Cabelo preto no preto nao existe no arquivo: so as mechas claras aparecem.
 * Fecha por cima delas um contorno liso, de um lado ao outro da cabeca, com
 * folga maior no alto. Muda `mask`; figura de outro formato fica como esta.
 */
function completeHair(mask: Uint8Array, width: number, height: number) {
  const tops: { x: number; y: number }[] = [];
  let bottom = 0;
  for (let x = 0; x < width; x += 1) {
    let top = -1;
    for (let y = 0; y < height; y += 1) {
      if (mask[y * width + x] === 0) continue;
      if (top < 0) top = y;
      bottom = Math.max(bottom, y);
    }
    if (top >= 0) tops.push({ x, y: top });
  }
  if (tops.length < 3) return;

  const hull: { x: number; y: number }[] = [];
  for (const point of tops) {
    while (hull.length > 1) {
      const [a, b] = hull.slice(-2);
      const turn =
        (b.x - a.x) * (point.y - a.y) - (b.y - a.y) * (point.x - a.x);
      if (turn > 0) break;
      hull.pop();
    }
    hull.push(point);
  }
  const outline = hull.slice(1).flatMap((b, i) => {
    const a = hull[i];
    return Array.from({ length: b.x - a.x }, (_, step) => ({
      x: a.x + step,
      y: Math.round(a.y + ((b.y - a.y) * step) / (b.x - a.x)),
    }));
  });
  const first = hull[0];
  const last = hull[hull.length - 1];
  const chord = (x: number) =>
    first.y + ((last.y - first.y) * (x - first.x)) / (last.x - first.x);

  let area = 0;
  let missing = 0;
  for (const { x, y } of outline) {
    for (let row = y; row < chord(x); row += 1) {
      area += 1;
      missing += 1 - mask[row * width + x];
    }
  }
  if (missing < area * HAIR_GAP.min || missing > area * HAIR_GAP.max) return;

  const peak = Math.min(...outline.map(({ y }) => y));
  for (const { x, y: strand } of outline) {
    // Entre mechas distantes o contorno seria reto: a cabeca e redonda.
    const side = (2 * (x - first.x)) / (last.x - first.x) - 1;
    const dome = (chord(x) - peak) * (1 - side ** 2) ** 0.7 * 0.95;
    const y = Math.min(strand, Math.round(chord(x) - dome));
    for (let row = y; row < chord(x); row += 1) mask[row * width + x] = 1;
    const rise = Math.max(0, (chord(x) - y) / (chord(x) - peak));
    const radius = Math.round((bottom - peak) * HAIR_VOLUME * Math.sqrt(rise));
    for (let dy = -radius; dy <= radius; dy += 1) {
      const row = y + dy;
      if (row < 0 || row >= height) continue;
      const span = Math.round(Math.sqrt(radius ** 2 - dy ** 2));
      mask.fill(
        1,
        row * width + Math.max(0, x - span),
        row * width + Math.min(width - 1, x + span) + 1,
      );
    }
  }
}

/** Devolve o desenho sem o fundo, ou null quando o fundo nao e liso. */
export function removeFlatBackground(
  source: HTMLCanvasElement,
): HTMLCanvasElement | null {
  // Imagem pequena e ampliada, para o contorno nao sair em degraus.
  const scale = WORK_SIDE / Math.max(source.width, source.height);
  const width = Math.max(8, Math.round(source.width * scale));
  const height = Math.max(8, Math.round(source.height * scale));
  const small = document.createElement("canvas");
  small.width = width;
  small.height = height;
  const context = small.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas 2D indisponivel");
  context.imageSmoothingQuality = "high";
  context.drawImage(source, 0, 0, width, height);
  const { data } = context.getImageData(0, 0, width, height);

  const edge: number[] = [];
  for (let x = 0; x < width; x += 1) edge.push(x, (height - 1) * width + x);
  for (let y = 0; y < height; y += 1) edge.push(y * width, y * width + width - 1);
  const background = [0, 1, 2].map((channel) => {
    const values = edge.map((i) => data[i * 4 + channel]).sort((a, b) => a - b);
    return values[values.length >> 1];
  });
  const distance = (i: number) =>
    Math.max(
      ...background.map((value, channel) => Math.abs(data[i * 4 + channel] - value)),
    );
  const flat = edge.filter((i) => distance(i) <= SAME).length;
  if (flat < edge.length * 0.94) return null;

  const { labels, regions } = labelRegions(
    width,
    height,
    (i) => distance(i) < CLOSE_TO_BACKGROUND,
  );
  const subject = Uint8Array.from(labels, (label) =>
    label !== 0 && regions[label].touchesEdge ? 0 : 1,
  );
  // Junta mechas e tracos soltos ao corpo e deixa uma beirada fina em volta.
  const side = Math.max(width, height);
  const reach = Math.round(side * 0.04);
  const joined = spread(
    spread(subject, width, height, reach, 1),
    width,
    height,
    Math.round(reach * 0.75),
    0,
  );
  const outside = labelRegions(width, height, (i) => joined[i] === 0);
  const solid = joined.map((value, i) =>
    value === 0 && outside.regions[outside.labels[i]].touchesEdge ? 0 : 1,
  );
  const strands = labelRegions(width, height, (i) => subject[i] === 1)
    .regions.filter(({ size }) => size >= STRANDS.size).length - 1;
  if (Math.max(...background) <= DARK && strands >= STRANDS.count) {
    completeHair(solid, width, height);
  }
  const soft = soften(solid, width, height);
  const mask = context.createImageData(width, height);
  for (let i = 0; i < soft.length; i += 1) {
    mask.data[i * 4 + 3] = Math.round(soft[i] * 255);
  }
  context.putImageData(mask, 0, 0);

  const result = document.createElement("canvas");
  result.width = source.width;
  result.height = source.height;
  const output = result.getContext("2d", { willReadFrequently: true });
  if (!output) throw new Error("Canvas 2D indisponivel");
  output.imageSmoothingQuality = "high";
  output.drawImage(source, 0, 0);
  output.globalCompositeOperation = "destination-in";
  output.drawImage(small, 0, 0, source.width, source.height);
  return result;
}
