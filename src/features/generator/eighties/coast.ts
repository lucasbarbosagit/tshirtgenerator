import { paintMask } from "../print/figures";
import { type Rect } from "../print/tone";

// Desenhos de litoral das composicoes Triangulo e Noite neon.

const f = (value: number) => value.toFixed(1);

/** Reflexos na agua: riscos que se espalham e afinam conforme descem. */
export function waterLights(
  { x, y, w, h }: Rect,
  colors: string[],
  random: () => number,
) {
  const middle = x + w / 2;
  let markup = "";
  const rows = Math.round(h / 6);
  for (let row = 0; row < rows; row += 1) {
    const t = row / rows;
    const half = (w / 2) * (1 - t ** 2.2 * 0.62);
    let left = middle - half + random() * 26;
    while (left < middle + half) {
      const length = Math.min(14 + random() * 62, middle + half - left);
      if (length > 7) {
        markup += `<path d="M${f(left)} ${f(y + 3 + row * 6)}h${f(length)}" stroke="${colors[Math.floor(random() * colors.length)]}"/>`;
      }
      left += length + 9 + random() * 24;
    }
  }
  return `<g stroke-width="2.3" stroke-linecap="round">${markup}</g>`;
}

export const SPORT_RATIO = 1500 / 764;

/** Esportivo de epoca, de foto em dominio publico: lataria, brilho e farol. */
export function sportCar(
  { x, y, w, h }: Rect,
  { paint, gloss, shade }: { paint: string; gloss: string; shade: string },
) {
  const rect = { x, y, w, h };
  return (
    paintMask("e80Car-shape", "/figures/sport-shape.webp", rect, shade) +
    paintMask("e80Car-light", "/figures/sport.webp", rect, paint) +
    // Brilho cheio deixa a lataria leitosa.
    `<g opacity="0.55">${paintMask("e80Car-gloss", "/figures/sport-gloss.webp", rect, gloss)}</g>`
  );
}

/** Asfalto molhado sob o carro, ate a roda de tras, com o reflexo da pintura. */
export function wetRoad(cx: number, y: number, half: number, shade: string, colors: string[]) {
  const road = `M${f(cx - half)} ${f(y - 9)}C${f(cx - half * 0.7)} ${f(y - 78)} ${f(cx + half * 0.7)} ${f(y - 78)} ${f(cx + half)} ${f(y - 9)}C${f(cx + half * 0.92)} ${f(y + 25)} ${f(cx - half * 0.92)} ${f(y + 25)} ${f(cx - half)} ${f(y - 9)}z`;
  const streaks = [[-0.62, 5, 0.34], [-0.1, 9, 0.5], [0.5, 4, 0.3], [0.2, 14, 0.36], [-0.5, 12.5, 0.2]]
    .map(([dx, dy, w], i) => `<path d="M${f(cx + dx * half - (w * half) / 2)} ${f(y + dy)}h${f(w * half)}" stroke="${colors[i % colors.length]}"/>`)
    .join("");
  return `<path d="${road}" fill="${shade}"/><g stroke-width="2.4" stroke-linecap="round">${streaks}</g>`;
}

/** Gaivotas ao longe. */
export const gulls = (points: [number, number, number][], color: string) =>
  `<path d="${points
    .map(
      ([x, y, s]) =>
        `M${f(x - s)} ${f(y - s * 0.3)}Q${f(x - s * 0.45)} ${f(y - s * 0.62)} ${f(x)} ${f(y)}Q${f(x + s * 0.45)} ${f(y - s * 0.62)} ${f(x + s)} ${f(y - s * 0.3)}`,
    )
    .join("")}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
