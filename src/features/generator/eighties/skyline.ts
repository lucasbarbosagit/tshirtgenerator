import { mixColors } from "../customColor";
import { type SkylineId } from "./design";
import { coconutPalm, palmTones } from "../print/palms";
import { type DrawingInks } from "./drawings";

// O horizonte tem sempre dois planos: o de tras, chapado e mais claro, como
// coberto pela luz do sol, e o da frente, escuro e com detalhes.

export interface SkylineInks extends DrawingInks {
  /** Amarelo do sol: janelas acesas e faces iluminadas. */
  glow: string;
}

type Point = [number, number];
const f = (value: number) => value.toFixed(1);
const shape = (points: Point[]) =>
  `M${points.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}z`;

const LEFT = 14;
const RIGHT = 386;
/** 1 no meio do desenho, 0 nas bordas. */
const toCenter = (x: number) => 1 - Math.min(1, Math.abs(x - 200) / 186);

function farCity(y: number, color: string, random: () => number) {
  let path = `M${LEFT} ${f(y)}`;
  for (let x = LEFT; x < RIGHT; ) {
    const right = Math.min(RIGHT, x + 9 + random() * 13);
    const rise = 26 + toCenter((x + right) / 2) ** 0.8 * 72;
    const top = y - rise * (0.62 + random() * 0.5);
    path += `V${f(top)}`;
    // Alguns predios terminam em degrau ou agulha.
    const roll = random();
    const middle = (x + right) / 2;
    if (roll > 0.8) path += `H${f(middle - 1)}v-13h2v13`;
    else if (roll > 0.55) path += `H${f(middle - 3)}v-6h6v6`;
    path += `H${f(right)}`;
    x = right;
  }
  return `<path d="${path}V${f(y)}z" fill="${color}"/>`;
}

type Roof = "flat" | "steps" | "slant" | "spire";

interface Tower {
  x: number;
  w: number;
  h: number;
  roof: Roof;
}

/** Silhuetas pensadas, e nao sorteadas: a cidade tem um ponto mais alto. */
const TOWERS: Tower[] = [
  { x: 14, w: 26, h: 34, roof: "flat" },
  { x: 40, w: 22, h: 52, roof: "slant" },
  { x: 62, w: 32, h: 42, roof: "flat" },
  { x: 94, w: 27, h: 74, roof: "steps" },
  { x: 121, w: 24, h: 56, roof: "flat" },
  { x: 145, w: 34, h: 108, roof: "spire" },
  { x: 179, w: 26, h: 64, roof: "slant" },
  { x: 205, w: 30, h: 88, roof: "steps" },
  { x: 235, w: 22, h: 54, roof: "flat" },
  { x: 257, w: 30, h: 98, roof: "slant" },
  { x: 287, w: 25, h: 60, roof: "flat" },
  { x: 312, w: 27, h: 72, roof: "steps" },
  { x: 339, w: 25, h: 44, roof: "flat" },
  { x: 364, w: 22, h: 32, roof: "slant" },
];

/** Contorno do predio; `body` e a altura onde comeca a parte reta. */
function towerOutline({ x, w, h, roof }: Tower, y: number) {
  const right = x + w;
  const top = y - h;
  const middle = x + w / 2;
  const wall = (points: Point[]): Point[] => [[x, y], ...points, [right, y]];
  switch (roof) {
    case "flat":
      return { body: top, points: wall([[x, top], [right, top]]) };
    case "slant":
      return { body: top + w * 0.5, points: wall([[x, top + w * 0.5], [right, top]]) };
    case "steps":
      return {
        body: top + 16,
        points: wall([
          [x, top + 16], [x + 4, top + 16], [x + 4, top + 7], [x + 8, top + 7],
          [x + 8, top], [right - 8, top], [right - 8, top + 7],
          [right - 4, top + 7], [right - 4, top + 16], [right, top + 16],
        ]),
      };
    case "spire":
      return {
        body: top + 34,
        points: wall([
          [x, top + 34], [x + 5, top + 34], [x + 5, top + 23], [x + 10, top + 23],
          [middle - 2, top + 6], [middle - 0.9, top - 14], [middle + 0.9, top - 14],
          [middle + 2, top + 6], [right - 10, top + 23], [right - 5, top + 23],
          [right - 5, top + 34], [right, top + 34],
        ]),
      };
  }
}

function city(y: number, inks: SkylineInks, random: () => number) {
  const { hot, cool, shade, glow } = inks;
  const side = mixColors(shade, cool, 0.3);
  let markup = farCity(y, mixColors(shade, hot, 0.72), random);
  // Os mais altos primeiro: os vizinhos passam pela frente deles.
  for (const tower of [...TOWERS].sort((a, b) => b.h - a.h)) {
    const { x, w, roof } = tower;
    const h = tower.h * (0.92 + random() * 0.16);
    const { body, points } = towerOutline({ ...tower, h }, y);
    markup += `<path d="${shape(points)}" fill="${shade}" stroke="${cool}" stroke-width="1.5" stroke-linejoin="round"/>`;
    // Face lateral mais clara da volume ao bloco.
    const edge = x + w * 0.74;
    markup += `<path d="${shape([[edge, body + 1], [x + w - 0.8, body + 1], [x + w - 0.8, y], [edge, y]])}" fill="${side}"/>`;

    // Cada predio tem um so tipo de janela, com andares acesos em grupo.
    const isBanded = roof === "slant";
    let lit = "";
    let warm = "";
    for (let wy = body + 6; wy < y - 5; wy += isBanded ? 6 : 5.6) {
      const isFull = random() < 0.24;
      if (isBanded) {
        const from = x + 3.5;
        const to = edge - 3;
        const cut = from + (to - from) * (isFull ? 1 : 0.35 + random() * 0.4);
        warm += `M${f(from)} ${f(wy)}H${f(cut)}v2.1H${f(from)}z`;
        continue;
      }
      const columns = Math.floor((edge - x - 5) / 4.4);
      const inset = (edge - x - columns * 4.4 + 1.8) / 2;
      for (let i = 0; i < columns; i += 1) {
        if (!isFull && random() > 0.5) continue;
        const pane = `M${f(x + inset + i * 4.4)} ${f(wy)}h2.6v3h-2.6z`;
        if (random() < 0.4) lit += pane;
        else warm += pane;
      }
    }
    markup += `<path d="${warm}" fill="${hot}"/><path d="${lit}" fill="${glow}"/>`;
    if (roof === "flat" && random() < 0.6) {
      const mast = x + w * (0.3 + random() * 0.3);
      markup += `<path d="M${f(mast)} ${f(y - h)}v-10M${f(mast - 3)} ${f(y - h - 6)}h6" stroke="${cool}" stroke-width="1.3"/>`;
    }
  }
  return markup;
}

/** Montanha facetada: lado do sol claro, lado oposto escuro. */
function peak(
  x: number,
  y: number,
  height: number,
  half: number,
  { hot, cool, shade, glow }: SkylineInks,
) {
  const at = (u: number, v: number): Point => [x + u * half, y - v * height];
  const summit = at(0, 1);
  // A aresta desce em ziguezague e separa a luz da sombra.
  const spine = [at(0.1, 0.74), at(-0.08, 0.52), at(0.14, 0.27), at(0.02, 0)];
  // O sol esta no meio da arte: a face clara e a que olha para ele.
  const sun = x < 200 ? 1 : -1;
  const face = (side: 1 | -1) =>
    shape([summit, ...spine, at(side, 0), at(side * 0.62, 0.36), at(side * 0.34, 0.68)]);
  const dark = -sun as 1 | -1;
  const bright = sun as 1 | -1;
  const facets = (side: 1 | -1, color: string) =>
    `<path d="M${[spine[1], at(side * 0.34, 0.68)].map((p) => p.map(f).join(" ")).join("L")}M${[spine[1], at(side * 0.62, 0.36), spine[2], at(side, 0)].map((p) => p.map(f).join(" ")).join("L")}" fill="none" stroke="${color}" stroke-width="1.1" stroke-linejoin="round"/>`;
  return (
    `<path d="${face(dark)}" fill="${shade}"/>` +
    `<path d="${face(bright)}" fill="${mixColors(shade, hot, 0.5)}"/>` +
    `<path d="${shape([summit, spine[0], spine[1], at(bright * 0.34, 0.68)])}" fill="${mixColors(hot, glow, 0.45)}"/>` +
    facets(dark, mixColors(shade, cool, 0.55)) +
    facets(bright, hot) +
    `<path d="${shape([summit, at(1 * 0.34, 0.68), at(0.62, 0.36), at(1, 0), at(-1, 0), at(-0.62, 0.36), at(-0.34, 0.68)])}" fill="none" stroke="${cool}" stroke-width="1.7" stroke-linejoin="round"/>`
  );
}

function farHills(y: number, color: string) {
  const tops: Point[] = [
    [14, 22], [36, 40], [58, 28], [84, 56], [108, 34], [134, 46], [162, 20],
    [200, 12], [236, 22], [262, 48], [290, 32], [318, 60], [344, 34], [366, 44],
    [386, 20],
  ];
  return `<path d="${shape([[LEFT, y], ...tops.map(([x, h]): Point => [x, y - h]), [RIGHT, y]])}" fill="${color}"/>`;
}

/** So os morros ao longe, quando os coqueiros ja estao na frente. */
export const drawHills = (y: number, { shade, hot }: SkylineInks) =>
  farHills(y, mixColors(shade, hot, 0.72));

export function drawSkyline(
  id: SkylineId,
  y: number,
  inks: SkylineInks,
  random: () => number,
) {
  const haze = mixColors(inks.shade, inks.hot, 0.72);
  switch (id) {
    case "city":
      return city(y, inks, random);
    case "mountains":
      return (
        farHills(y, haze) +
        peak(70, y, 92, 56, inks) +
        peak(334, y, 102, 52, inks) +
        peak(128, y, 48, 42, inks) +
        peak(270, y, 56, 46, inks)
      );
    case "palms": {
      const tones = palmTones(inks.cool, inks.hot, inks.shade);
      return (
        farHills(y, haze) +
        coconutPalm(70, y + 4, 176, 26, tones, random) +
        coconutPalm(300, y + 4, 104, 10, tones, random) +
        coconutPalm(344, y + 4, 150, -22, tones, random)
      );
    }
  }
}

/** Brilho de quatro pontas. */
export function sparkle(x: number, y: number, r: number, color: string) {
  const t = r * 0.13;
  return `<path d="M${f(x)} ${f(y - r)}Q${f(x + t)} ${f(y - t)} ${f(x + r)} ${f(y)}Q${f(x + t)} ${f(y + t)} ${f(x)} ${f(y + r)}Q${f(x - t)} ${f(y + t)} ${f(x - r)} ${f(y)}Q${f(x - t)} ${f(y - t)} ${f(x)} ${f(y - r)}z" fill="${color}"/>`;
}

/** Ceu em volta do sol: estrelas e riscos de nuvem que cruzam a borda dele. */
export function drawSky(
  sun: { cx: number; cy: number; r: number },
  y: number,
  { cool, hot, glow }: SkylineInks,
  random: () => number,
) {
  let stars = "";
  for (let i = 0; i < 90; i += 1) {
    const x = LEFT + 4 + random() * (RIGHT - LEFT - 8);
    const sy = 16 + random() * (y - 120);
    const size = 0.8 + random() ** 3 * 1.3;
    if (Math.hypot(x - sun.cx, sy - sun.cy) < sun.r + 12) continue;
    stars += `<circle cx="${f(x)}" cy="${f(sy)}" r="${f(size)}" fill="${i % 3 === 0 ? glow : cool}"/>`;
  }
  const bars: [number, number, number, string][] = [
    [30, 118, 70, cool],
    [52, 126, 34, hot],
    [300, 84, 74, cool],
    [326, 92, 40, hot],
  ];
  const clouds = bars
    .map(([x, by, w, color]) => `<path d="M${x} ${by}h${w}" stroke="${color}"/>`)
    .join("");
  return `${stars}<g stroke-width="3" stroke-linecap="round">${clouds}</g>${sparkle(52, 54, 11, glow)}${sparkle(352, 38, 8, cool)}`;
}
