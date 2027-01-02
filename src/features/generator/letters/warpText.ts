import { OUTLINE_FONTS, type OutlineFontId } from "./outlineFonts";
import { inkWidth, type Setting } from "./setText";

type Point = [number, number];
type Segment = { type: "M" | "L" | "Q" | "C" | "Z"; points: Point[] };

const ARGUMENTS = { M: 1, L: 1, Q: 2, C: 3, Z: 0 } as const;

function parsePath(path: string): Segment[] {
  return [...path.matchAll(/([MLQCZ])([^MLQCZ]*)/g)].map(([, type, rest]) => {
    const numbers = rest.match(/-?\d+/g)?.map(Number) ?? [];
    const kind = type as Segment["type"];
    const points = Array.from(
      { length: ARGUMENTS[kind] },
      (_, i): Point => [numbers[i * 2], numbers[i * 2 + 1]],
    );
    return { type: kind, points };
  });
}

const mix = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];

/** Corta a curva no ponto t (De Casteljau) e devolve as duas metades. */
function splitCurve(points: Point[], t: number): [Point[], Point[]] {
  const left: Point[] = [];
  const right: Point[] = [];
  let level = points;
  while (level.length > 0) {
    left.push(level[0]);
    right.unshift(level[level.length - 1]);
    level = level.slice(1).map((point, i) => mix(level[i], point, t));
  }
  return [left, right];
}

function subdivide(points: Point[], pieces: number): Point[][] {
  const result: Point[][] = [];
  let rest = points;
  for (let left = pieces; left > 1; left -= 1) {
    const [head, tail] = splitCurve(rest, 1 / left);
    result.push(head);
    rest = tail;
  }
  return [...result, rest];
}

const plain = (char: string) =>
  char.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

function layoutText(text: string, fontId: OutlineFontId, tracking: number) {
  const font = OUTLINE_FONTS[fontId];
  const glyphs = font.glyphs as Partial<Record<string, [number, string]>>;
  let x = 0;
  const placed: { x: number; path: string }[] = [];
  for (const char of text) {
    const glyph = glyphs[char] ?? glyphs[plain(char)];
    if (!glyph) continue;
    placed.push({ x, path: glyph[1] });
    x += glyph[0] + tracking;
  }
  return { placed, width: Math.max(1, x - tracking), cap: font.cap };
}

/** Proporcao natural do texto: largura para cada unidade de altura. */
export function textRatio(text: string, font: OutlineFontId, tracking = 0) {
  const { width, cap } = layoutText(text, font, tracking);
  return width / cap;
}

export interface Envelope {
  x: number;
  width: number;
  /** Bordas superior e inferior em funcao de u, de 0 a 1. */
  top: (u: number) => number;
  bottom: (u: number) => number;
}

/** Converte cada ponto do texto: u vai de 0 a 1 na largura, v de 0 a 1 na altura. */
export function mapText(
  text: string,
  font: OutlineFontId,
  tracking: number,
  place: (u: number, v: number) => Point,
): string {
  const { placed, width, cap } = layoutText(text, font, tracking);
  return mapGlyphs(placed, width, cap, place);
}

/** O mesmo para uma linha ja composta, com qualquer letra da colecao. */
export const mapSetting = (
  setting: Setting,
  place: (u: number, v: number) => Point,
) =>
  mapGlyphs(
    setting.glyphs.map(({ path, x }) => ({ path, x: x - setting.left })),
    inkWidth(setting),
    setting.cap,
    place,
  );

function mapGlyphs(
  placed: { x: number; path: string }[],
  width: number,
  cap: number,
  place: (u: number, v: number) => Point,
) {
  const map = ([px, py]: Point) => {
    const [x, y] = place(px / width, -py / cap);
    return `${x.toFixed(2)} ${y.toFixed(2)}`;
  };

  let result = "";
  for (const glyph of placed) {
    const shift = ([px, py]: Point): Point => [px + glyph.x, py];
    let cursor: Point = [0, 0];
    for (const { type, points } of parsePath(glyph.path)) {
      if (type === "Z") {
        result += "Z";
        continue;
      }
      const moved = points.map(shift);
      const end = moved[moved.length - 1];
      if (type === "M") {
        result += `M${map(end)}`;
      } else {
        const span = Math.hypot(end[0] - cursor[0], end[1] - cursor[1]);
        const pieces = Math.max(1, Math.min(6, Math.ceil(span / 130)));
        for (const piece of subdivide([cursor, ...moved], pieces)) {
          result += type + piece.slice(1).map(map).join(" ");
        }
      }
      cursor = end;
    }
  }
  return result;
}

/** Deforma os contornos do texto para preencher o envelope. */
export function warpText(
  text: string,
  font: OutlineFontId,
  envelope: Envelope,
  tracking = 0,
): string {
  return mapText(text, font, tracking, (u, v) => {
    const low = envelope.bottom(u);
    return [
      envelope.x + u * envelope.width,
      low + (envelope.top(u) - low) * v,
    ];
  });
}

export interface Ring {
  cx: number;
  cy: number;
  /** Raio da linha de base e altura das letras. */
  radius: number;
  height: number;
  /** Abertura maxima do arco, em radianos. */
  maxAngle: number;
  /** Texto na parte de baixo, lido da esquerda para a direita. */
  isBottom?: boolean;
}

/** Texto em volta de um circulo, sem distorcer as letras. */
export function ringText(
  text: string,
  font: OutlineFontId,
  { cx, cy, radius, height, maxAngle, isBottom = false }: Ring,
  tracking = 0,
): string {
  const middle = isBottom ? radius - height / 2 : radius + height / 2;
  const natural = (textRatio(text, font, tracking) * height) / middle;
  const angle = Math.min(natural, maxAngle);
  // Textos longos ficam mais baixos em vez de espremidos.
  const used = height * Math.max(0.6, Math.min(1, angle / natural + 0.12));
  return mapText(text, font, tracking, (u, v) => {
    const t = (u - 0.5) * angle;
    if (isBottom) {
      const r = radius - (height - used) / 2 - v * used;
      return [cx + Math.sin(t) * r, cy + Math.cos(t) * r];
    }
    const r = radius + (height - used) / 2 + v * used;
    return [cx + Math.sin(t) * r, cy - Math.cos(t) * r];
  });
}
