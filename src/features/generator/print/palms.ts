import { mixColors } from "../customColor";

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
  const tip: Point = [cx + cos * length, cy + sin * length * 0.72 + length * 0.4];
  const bend: Point = [cx + cos * length * 0.52, cy + sin * length * 0.95 - length * 0.2];
  const point = (t: number): Point => {
    const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
    return [a * cx + b * bend[0] + c * tip[0], a * cy + b * bend[1] + c * tip[1]];
  };
  const count = 17;
  const sides = { light: "", dark: "" };
  for (let i = 1; i <= count; i += 1) {
    const t = i / (count + 0.4);
    const here = point(t);
    const before = point(t - 0.026);
    const after = point(Math.min(1, t + 0.026));
    const along = Math.atan2(after[1] - before[1], after[0] - before[0]);
    const reach = length * 0.2 * Math.sin(Math.PI * (0.14 + t * 0.78)) ** 0.7;
    // Abertos perto do tronco e deitados na ponta.
    const spread = 0.95 - t * 0.5;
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

const CROWN = [-1.72, -1.08, -2.3, -0.52, -2.84, 0.02, 3.0, 0.62, 2.4];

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
    `<path d="${outline}${stem}" fill="${edge}" stroke="${edge}" stroke-width="${f(Math.min(3, height * 0.014))}" stroke-linejoin="round"/>` +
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

/** Tons do coqueiro a partir das duas tintas da paleta. */
export const palmTones = (leaf: string, trunk: string, edge: string): PalmTones => ({
  leaf,
  dark: mixColors(leaf, edge, 0.45),
  trunk,
  edge,
});
