import { mixColors } from "../customColor";
import { paintMask } from "../print/figures";
import { type Rect } from "../print/tone";

// Desenhos de litoral das composicoes Triangulo e Noite neon.

type Point = [number, number];
const f = (value: number) => value.toFixed(1);
const at = ([x, y]: Point) => `${f(x)} ${f(y)}`;

export interface PalmTones {
  /** Folha do lado da luz. */
  leaf: string;
  /** Folha do lado da sombra. */
  dark: string;
  trunk: string;
  /** Contorno que separa a planta do fundo e do tecido. */
  edge: string;
}

/** Uma folha: nervura curva com foliolos dos dois lados, caindo na ponta. */
function frond([cx, cy]: Point, angle: number, length: number) {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const tip: Point = [cx + cos * length, cy + sin * length * 0.62 + length * 0.36];
  const bend: Point = [cx + cos * length * 0.52, cy + sin * length * 0.98 - length * 0.12];
  const point = (t: number): Point => {
    const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
    return [a * cx + b * bend[0] + c * tip[0], a * cy + b * bend[1] + c * tip[1]];
  };
  const count = 15;
  const sides = { light: "", dark: "" };
  for (let i = 1; i <= count; i += 1) {
    const t = i / (count + 0.4);
    const here = point(t);
    const before = point(t - 0.045);
    const after = point(Math.min(1, t + 0.045));
    const along = Math.atan2(after[1] - before[1], after[0] - before[0]);
    const reach = length * 0.31 * Math.sin(Math.PI * (0.16 + t * 0.76)) ** 0.7;
    // Abertos perto do tronco e deitados na ponta.
    const spread = 1.12 - t * 0.62;
    for (const side of [1, -1]) {
      const turn = along + side * spread;
      const end: Point = [
        here[0] + Math.cos(turn) * reach,
        here[1] + Math.sin(turn) * reach + reach * 0.26,
      ];
      const leaflet = `M${at(before)}L${at(after)}L${at(end)}z`;
      const isUp = Math.sin(turn) < Math.sin(along - side * spread);
      sides[isUp ? "light" : "dark"] += leaflet;
    }
  }
  return {
    ...sides,
    spine: `M${f(cx)} ${f(cy)}Q${at(bend)} ${at(tip)}`,
  };
}

const CROWN = [-1.9, -1.2, -2.35, -0.76, -2.78, -0.34, 3.04, 0.1, 2.72, 0.42];

/** Coqueiro com folhas desenhadas uma a uma: `lean` curva o tronco e `crown` e o raio da copa. */
export function coconutPalm(
  x: number,
  base: number,
  height: number,
  lean: number,
  { leaf, dark, trunk, edge }: PalmTones,
  random: () => number,
  crown = height * 0.4,
) {
  const top: Point = [x + lean, base - height];
  const w = Math.max(2.6, height * 0.021);
  const middle: Point = [x + lean * 0.12, base - height * 0.55];
  const on = (t: number): Point => [
    (1 - t) ** 2 * x + 2 * t * (1 - t) * middle[0] + t * t * top[0],
    (1 - t) ** 2 * base + 2 * t * (1 - t) * middle[1] + t * t * top[1],
  ];
  const left: string[] = [];
  const right: string[] = [];
  let rings = "";
  const steps = 16;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const [px, py] = on(t);
    const half = w * (1.45 - t * 0.75);
    left.push(at([px - half, py]));
    right.unshift(at([px + half, py]));
    if (i > 0 && i < steps) {
      rings += `M${f(px - half)} ${f(py - 1)}Q${f(px)} ${f(py + 2.6)} ${f(px + half)} ${f(py - 1)}`;
    }
  }
  const stem = `M${left.join("L")}L${right.join("L")}z`;
  const leaves = CROWN.map((angle, i) =>
    frond(top, angle + (random() - 0.5) * 0.16, crown * (i < 2 ? 0.86 : 1) * (0.94 + random() * 0.12)),
  );
  const outline = leaves.map((item) => item.light + item.dark + item.spine).join("");
  const nuts = [[-0.9, 0.8], [0.9, 0.9], [0, 1.7]]
    .map(([dx, dy]) => `<circle cx="${f(top[0] + dx * w * 1.3)}" cy="${f(top[1] + dy * w * 1.3)}" r="${f(w * 1.05)}"/>`)
    .join("");
  return (
    `<path d="${outline}${stem}" fill="${edge}" stroke="${edge}" stroke-width="3.6" stroke-linejoin="round"/>` +
    `<path d="${stem}" fill="${trunk}"/><path d="${rings}" fill="none" stroke="${edge}" stroke-width="1.1"/>` +
    leaves
      .map(
        (item) =>
          `<path d="${item.dark}" fill="${dark}"/><path d="${item.light}" fill="${leaf}"/><path d="${item.spine}" fill="none" stroke="${edge}" stroke-width="0.9"/>`,
      )
      .join("") +
    `<g fill="${trunk}" stroke="${edge}" stroke-width="1.1">${nuts}</g>`
  );
}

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
    paintMask("e80Car-gloss", "/figures/sport-gloss.webp", rect, gloss)
  );
}

/** Asfalto molhado sob o carro, com o reflexo da pintura. */
export function wetRoad(cx: number, y: number, half: number, shade: string, colors: string[]) {
  const road = `M${f(cx - half)} ${f(y - 9)}C${f(cx - half * 0.7)} ${f(y - 27)} ${f(cx + half * 0.7)} ${f(y - 27)} ${f(cx + half)} ${f(y - 9)}C${f(cx + half * 0.92)} ${f(y + 25)} ${f(cx - half * 0.92)} ${f(y + 25)} ${f(cx - half)} ${f(y - 9)}z`;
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

/** Tons do coqueiro a partir das duas tintas da paleta. */
export const palmTones = (leaf: string, trunk: string, edge: string): PalmTones => ({
  leaf,
  dark: mixColors(leaf, edge, 0.45),
  trunk,
  edge,
});
