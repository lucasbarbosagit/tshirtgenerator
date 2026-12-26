import { labelRegions } from "./regions";

// Desenho em fundo liso: os modelos sao treinados com fotos e se perdem em um
// personagem de cabelo preto no preto. Aqui sai so o fundo ligado a borda.

const WORK_SIDE = 640;
/** Diferenca que ainda conta como a mesma cor, por ruido do JPG. */
const SAME = 10;
const CLOSE_TO_BACKGROUND = 40;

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

/** Devolve o desenho sem o fundo, ou null quando o fundo nao e liso. */
export function removeFlatBackground(
  source: HTMLCanvasElement,
): HTMLCanvasElement | null {
  const scale = Math.min(1, WORK_SIDE / Math.max(source.width, source.height));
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
  const mask = context.createImageData(width, height);
  for (let i = 0; i < joined.length; i += 1) {
    const isOutside = joined[i] === 0 && outside.regions[outside.labels[i]].touchesEdge;
    mask.data[i * 4 + 3] = isOutside ? 0 : 255;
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
