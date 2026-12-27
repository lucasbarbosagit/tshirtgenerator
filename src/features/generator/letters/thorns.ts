import { createRandom } from "../random";
import { type Rect } from "../print/tone";

// Letreiro de banda de metal. Nao e uma fonte: cada letra e um esqueleto de
// tracos que vira laminas, e os espinhos e raizes crescem da palavra digitada.

type Point = [number, number];
type Stroke = Point[];

/** Esqueletos em uma caixa de 1 x 1, com y para baixo. */
const LETTERS: Record<string, { width: number; strokes: Stroke[] }> = {
  A: { width: 0.86, strokes: [[[0.52, 0], [0.32, 0.5], [0.06, 1]], [[0.48, 0], [0.7, 0.5], [0.94, 1]], [[0.2, 0.64], [0.82, 0.6]]] },
  B: { width: 0.74, strokes: [[[0.2, 0], [0.16, 1]], [[0.14, 0.05], [0.78, 0.14], [0.72, 0.4], [0.2, 0.48]], [[0.2, 0.48], [0.92, 0.58], [0.84, 0.9], [0.12, 0.96]]] },
  C: { width: 0.74, strokes: [[[0.94, 0.16], [0.52, 0.02], [0.12, 0.34], [0.14, 0.72], [0.52, 0.98], [0.96, 0.82]]] },
  D: { width: 0.8, strokes: [[[0.2, 0], [0.18, 1]], [[0.1, 0.05], [0.7, 0.14], [0.94, 0.5], [0.7, 0.86], [0.1, 0.96]]] },
  E: { width: 0.68, strokes: [[[0.2, 0], [0.18, 1]], [[0.12, 0.05], [0.94, 0.07]], [[0.16, 0.5], [0.78, 0.46]], [[0.12, 0.95], [0.96, 0.9]]] },
  F: { width: 0.66, strokes: [[[0.22, 0], [0.18, 1]], [[0.12, 0.05], [0.96, 0.08]], [[0.18, 0.5], [0.8, 0.46]]] },
  G: { width: 0.78, strokes: [[[0.92, 0.16], [0.5, 0.02], [0.12, 0.36], [0.14, 0.72], [0.5, 0.98], [0.88, 0.82], [0.88, 0.54]], [[0.54, 0.56], [1, 0.54]]] },
  H: { width: 0.8, strokes: [[[0.16, 0], [0.18, 1]], [[0.84, 0], [0.82, 1]], [[0.14, 0.52], [0.88, 0.48]]] },
  I: { width: 0.36, strokes: [[[0.52, 0], [0.48, 1]]] },
  J: { width: 0.6, strokes: [[[0.8, 0], [0.8, 0.74], [0.46, 0.98], [0.1, 0.74]]] },
  K: { width: 0.78, strokes: [[[0.2, 0], [0.18, 1]], [[0.92, 0.02], [0.54, 0.34], [0.2, 0.54]], [[0.36, 0.44], [0.64, 0.7], [0.96, 1]]] },
  L: { width: 0.64, strokes: [[[0.22, 0], [0.18, 1]], [[0.12, 0.95], [0.98, 0.88]]] },
  M: { width: 1.02, strokes: [[[0.16, 0], [0.08, 1]], [[0.14, 0.02], [0.34, 0.4], [0.5, 0.72]], [[0.86, 0.02], [0.66, 0.4], [0.5, 0.72]], [[0.84, 0], [0.92, 1]]] },
  N: { width: 0.84, strokes: [[[0.16, 0], [0.14, 1]], [[0.14, 0.03], [0.5, 0.5], [0.86, 0.97]], [[0.86, 0], [0.84, 1]]] },
  O: { width: 0.82, strokes: [[[0.54, 0.02], [0.12, 0.3], [0.14, 0.74], [0.5, 0.99]], [[0.46, 0.02], [0.88, 0.28], [0.86, 0.72], [0.46, 0.99]]] },
  P: { width: 0.72, strokes: [[[0.2, 0], [0.18, 1]], [[0.12, 0.05], [0.84, 0.14], [0.8, 0.46], [0.18, 0.56]]] },
  Q: { width: 0.84, strokes: [[[0.54, 0.02], [0.12, 0.3], [0.14, 0.74], [0.5, 0.96]], [[0.46, 0.02], [0.88, 0.28], [0.86, 0.72], [0.46, 0.96]], [[0.54, 0.66], [0.74, 0.86], [1, 1.04]]] },
  R: { width: 0.78, strokes: [[[0.2, 0], [0.18, 1]], [[0.12, 0.05], [0.84, 0.14], [0.78, 0.44], [0.18, 0.54]], [[0.4, 0.5], [0.66, 0.72], [0.96, 1]]] },
  S: { width: 0.7, strokes: [[[0.92, 0.14], [0.5, 0.02], [0.14, 0.24], [0.5, 0.48], [0.86, 0.72], [0.5, 0.98], [0.06, 0.84]]] },
  T: { width: 0.76, strokes: [[[0.52, 0.02], [0.48, 1]], [[0.02, 0.1], [0.5, 0.05], [0.98, 0.1]]] },
  U: { width: 0.8, strokes: [[[0.16, 0], [0.14, 0.7], [0.5, 0.98], [0.86, 0.7], [0.84, 0]]] },
  V: { width: 0.82, strokes: [[[0.08, 0], [0.3, 0.52], [0.52, 1]], [[0.92, 0], [0.7, 0.52], [0.48, 1]]] },
  W: { width: 1.06, strokes: [[[0.06, 0], [0.18, 0.52], [0.3, 1]], [[0.5, 0.26], [0.4, 0.62], [0.28, 1]], [[0.5, 0.26], [0.6, 0.62], [0.72, 1]], [[0.94, 0], [0.82, 0.52], [0.7, 1]]] },
  X: { width: 0.82, strokes: [[[0.08, 0], [0.5, 0.5], [0.92, 1]], [[0.92, 0], [0.5, 0.5], [0.08, 1]]] },
  Y: { width: 0.8, strokes: [[[0.08, 0], [0.3, 0.3], [0.5, 0.52]], [[0.92, 0], [0.7, 0.3], [0.5, 0.52]], [[0.5, 0.46], [0.5, 1]]] },
  Z: { width: 0.76, strokes: [[[0.08, 0.06], [0.94, 0.05]], [[0.92, 0.04], [0.5, 0.5], [0.08, 0.96]], [[0.06, 0.95], [0.96, 0.92]]] },
  0: { width: 0.72, strokes: [[[0.54, 0.02], [0.12, 0.3], [0.14, 0.74], [0.5, 0.99]], [[0.46, 0.02], [0.88, 0.28], [0.86, 0.72], [0.46, 0.99]]] },
  1: { width: 0.46, strokes: [[[0.6, 0], [0.56, 1]], [[0.6, 0.02], [0.14, 0.26]]] },
  2: { width: 0.7, strokes: [[[0.1, 0.22], [0.5, 0.02], [0.88, 0.26], [0.56, 0.6], [0.1, 0.95]], [[0.08, 0.95], [0.96, 0.9]]] },
  3: { width: 0.68, strokes: [[[0.1, 0.12], [0.54, 0.02], [0.82, 0.24], [0.4, 0.46]], [[0.4, 0.46], [0.9, 0.68], [0.54, 0.98], [0.08, 0.86]]] },
  4: { width: 0.74, strokes: [[[0.66, 0], [0.34, 0.36], [0.04, 0.68]], [[0.06, 0.68], [0.98, 0.64]], [[0.7, 0.02], [0.68, 1]]] },
  5: { width: 0.68, strokes: [[[0.2, 0.05], [0.92, 0.04]], [[0.22, 0.02], [0.18, 0.46]], [[0.16, 0.44], [0.84, 0.5], [0.84, 0.84], [0.1, 0.94]]] },
  6: { width: 0.7, strokes: [[[0.86, 0.06], [0.36, 0.2], [0.12, 0.66], [0.5, 0.98], [0.88, 0.7], [0.5, 0.48], [0.14, 0.66]]] },
  7: { width: 0.68, strokes: [[[0.06, 0.06], [0.96, 0.05]], [[0.92, 0.04], [0.56, 0.5], [0.36, 1]]] },
  8: { width: 0.7, strokes: [[[0.5, 0.48], [0.14, 0.24], [0.5, 0.02], [0.86, 0.24], [0.5, 0.48]], [[0.5, 0.48], [0.1, 0.74], [0.5, 0.99], [0.9, 0.74], [0.5, 0.48]]] },
  9: { width: 0.7, strokes: [[[0.14, 0.94], [0.64, 0.8], [0.88, 0.34], [0.5, 0.02], [0.12, 0.3], [0.5, 0.52], [0.86, 0.34]]] },
  "&": { width: 0.8, strokes: [[[0.96, 1], [0.3, 0.3], [0.46, 0.02], [0.66, 0.24], [0.12, 0.7], [0.42, 0.98], [0.92, 0.56]]] },
  "-": { width: 0.5, strokes: [[[0.08, 0.52], [0.92, 0.48]]] },
  "!": { width: 0.32, strokes: [[[0.5, 0], [0.5, 0.7]], [[0.5, 0.84], [0.5, 1]]] },
};

const ACCENTS: Record<string, Stroke[]> = {
  "\u0301": [[[0.4, -0.1], [0.66, -0.26]]],
  "\u0300": [[[0.6, -0.1], [0.34, -0.26]]],
  "\u0302": [[[0.24, -0.1], [0.5, -0.27]], [[0.76, -0.1], [0.5, -0.27]]],
  "\u0303": [[[0.16, -0.12], [0.36, -0.24], [0.62, -0.12], [0.84, -0.25]]],
  "\u0308": [[[0.32, -0.26], [0.32, -0.1]], [[0.68, -0.26], [0.68, -0.1]]],
  "\u0327": [[[0.52, 1], [0.62, 1.14], [0.42, 1.26]]],
};

const f = (value: number) => value.toFixed(1);

/** Curva suave que passa por todos os pontos (Catmull-Rom). */
function smooth(points: Point[], perSegment: number): Point[] {
  const result: Point[] = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = points[i - 1] ?? points[i];
    const b = points[i];
    const c = points[i + 1];
    const d = points[i + 2] ?? c;
    for (let k = 0; k < perSegment; k += 1) {
      const t = k / perSegment;
      const at = (n: 0 | 1) =>
        0.5 *
        (2 * b[n] +
          (c[n] - a[n]) * t +
          (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t +
          (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t);
      result.push([at(0), at(1)]);
    }
  }
  result.push(points[points.length - 1]);
  return result;
}

function normalAt(line: Point[], i: number): Point {
  const before = line[Math.max(0, i - 1)];
  const after = line[Math.min(line.length - 1, i + 1)];
  const dx = after[0] - before[0];
  const dy = after[1] - before[1];
  const size = Math.hypot(dx, dy) || 1;
  return [-dy / size, dx / size];
}

/** Contorno fechado de uma linha com espessura variavel. */
function ribbon(line: Point[], widthAt: (t: number) => number): Point[] {
  const left: Point[] = [];
  const right: Point[] = [];
  line.forEach((point, i) => {
    const [nx, ny] = normalAt(line, i);
    const half = widthAt(i / (line.length - 1)) / 2;
    left.push([point[0] + nx * half, point[1] + ny * half]);
    right.unshift([point[0] - nx * half, point[1] - ny * half]);
  });
  return [...left, ...right];
}

export interface LetteringOptions {
  seed: number;
  /** De 1 (legivel) a 3 (extremo). */
  thorns: number;
}

export interface Lettering {
  path: string;
  /** Area ocupada, com raizes e espinhos. */
  box: Rect;
}

/**
 * Desenha a palavra dentro de `area`. As letras ocupam o miolo; as pontas
 * externas crescem em raizes espelhadas, que dao a silhueta de emblema.
 */
export function drawLettering(
  text: string,
  area: Rect,
  { seed, thorns }: LetteringOptions,
): Lettering {
  const random = createRandom(seed + 901);
  const chars = [...text.normalize("NFD")];
  const glyphs: { x: number; width: number; strokes: Stroke[] }[] = [];
  let cursor = 0;
  for (const char of chars) {
    const accent = ACCENTS[char];
    const last = glyphs[glyphs.length - 1];
    if (accent && last) {
      // Na letra estreita o acento abre, para nao virar parte da haste.
      const spread = Math.max(1, 0.62 / last.width);
      // Solto da letra: encostado, ele se confundia com uma farpa.
      const lift = char === "\u0327" ? 0 : 0.11;
      last.strokes.push(
        ...accent.map((stroke) =>
          stroke.map(([x, y]): Point => [0.5 + (x - 0.5) * spread, y - lift]),
        ),
      );
      continue;
    }
    if (char === " ") {
      cursor += 0.4;
      continue;
    }
    const letter = LETTERS[char];
    if (!letter) continue;
    glyphs.push({ x: cursor, width: letter.width, strokes: [...letter.strokes] });
    cursor += letter.width * 0.97 + 0.05;
  }
  const total = Math.max(0.4, cursor - 0.05);
  if (glyphs.length === 0) return { path: "", box: area };

  // O miolo cede espaco para as raizes dos lados, em cima e embaixo.
  const sideRoom = area.w * 0.13;
  const inner = { x: area.x + sideRoom, w: area.w - sideRoom * 2 };
  const letterHeight = Math.min(area.h * 0.46, (inner.w / total) * 1.9);
  const scaleX = Math.min(inner.w / total, letterHeight * 1.6);
  const width = total * scaleX;
  const left = area.x + (area.w - width) / 2;
  const middle = area.y + area.h * 0.46;
  const center = area.x + area.w / 2;
  const weight = Math.min(letterHeight * 0.15, scaleX * 0.17);

  /** Pontas mais altas que o centro, como asa. */
  const spread = (x: number) => {
    const u = Math.min(1.15, Math.abs(x - center) / (width / 2));
    return 0.86 + 0.42 * u ** 1.7;
  };
  const place = ([x, y]: Point): Point => [
    x,
    middle + (y - 0.5) * letterHeight * spread(x) + letterHeight * 0.06 * (1 - spread(x)),
  ];

  const shapes: Point[][] = [];
  /** Pontos dos tracos, onde espinhos e raizes podem nascer. */
  const spine: Point[] = [];
  const add = (line: Point[], widthAt: (t: number) => number) => {
    shapes.push(ribbon(line, widthAt));
  };

  /** Espinho curvo que nasce em um ponto e afina ate sumir. */
  const thorn = (
    from: Point,
    angle: number,
    length: number,
    thickness: number,
    bend: number,
  ) => {
    const line = Array.from({ length: 9 }, (_, i): Point => {
      const t = i / 8;
      const turn = angle + bend * t;
      return [
        from[0] + Math.cos(turn) * length * t,
        from[1] + Math.sin(turn) * length * t,
      ];
    });
    // A base arredondada se funde com a letra; a ponta vira agulha.
    add(line, (t) => thickness * Math.min(1, 0.5 + t * 6) * (1 - t) ** 0.9);
    return line;
  };

  glyphs.forEach((glyph) => {
    glyph.strokes.forEach((stroke) => {
      const placed = stroke.map(([x, y]) =>
        place([left + (glyph.x + x * glyph.width) * scaleX, y]),
      );
      // Estica as duas pontas: toda lamina termina em bico.
      const extend = (tip: Point, next: Point, amount: number): Point => [
        tip[0] + (tip[0] - next[0]) * amount,
        tip[1] + (tip[1] - next[1]) * amount,
      ];
      const reach = 0.2 + random() * 0.16;
      const first = extend(placed[0], placed[1], reach);
      const last = extend(
        placed[placed.length - 1],
        placed[placed.length - 2],
        reach + random() * 0.12,
      );
      first[0] += (random() - 0.5) * weight * 0.8;
      last[0] += (random() - 0.5) * weight * 0.8;
      const line = smooth([first, ...placed, last], 7);

      const [start, end] = [line[0], line[line.length - 1]];
      const isUpright =
        Math.abs(end[1] - start[1]) > Math.abs(end[0] - start[0]) * 0.8;
      const base = weight * (isUpright ? 1.12 : 0.74);
      const phase = random() * 6;
      spine.push(...line.slice(4, -4));
      add(line, (t) => {
        const taper = Math.min(1, t / 0.3, (1 - t) / 0.3) ** 0.9;
        const wobble = 1 + 0.2 * Math.sin(t * 17 + phase);
        return base * 1.12 * taper * wobble;
      });

      const count = Math.round((0.7 + random() * 1.4) * thorns * 0.8);
      for (let i = 0; i < count; i += 1) {
        const index = Math.floor(line.length * (0.12 + random() * 0.76));
        const [nx, ny] = normalAt(line, index);
        const side = random() < 0.5 ? -1 : 1;
        const lift = line[index][1] < middle ? -0.7 : 0.7;
        const angle = Math.atan2(ny * side + lift, nx * side);
        thorn(
          line[index],
          angle,
          letterHeight * (0.07 + random() * 0.05 * thorns),
          base * 0.6,
          (random() - 0.5) * 1.1,
        );
      }
    });
  });

  /** Ponto do letreiro mais proximo do lugar desejado. */
  const snap = ([x, y]: Point): Point =>
    spine.reduce((best, point) =>
      Math.hypot(point[0] - x, (point[1] - y) * 0.8) <
      Math.hypot(best[0] - x, (best[1] - y) * 0.8)
        ? point
        : best,
    );

  interface Branch {
    angle: number;
    length: number;
    thickness: number;
    bend: number;
    /** Posicao do nascimento ao longo do ramo anterior, de 0 a 8. */
    index: number;
    children: Branch[];
  }
  const grow = (
    angle: number,
    length: number,
    thickness: number,
    bend: number,
    depth: number,
    index = 0,
  ): Branch => ({
    angle,
    length,
    thickness,
    bend,
    index,
    children: Array.from(
      { length: depth === 0 ? 0 : 2 + Math.floor(random() * thorns) },
      () => {
        const at = 2 + Math.floor(random() * 5);
        const side = random() < 0.5 ? -1 : 1;
        return grow(
          angle + (bend * at) / 8 + side * (0.45 + random() * 0.6),
          length * (0.26 + random() * 0.26),
          thickness * 0.55,
          -side * (0.3 + random() * 0.6),
          depth - 1,
          at,
        );
      },
    ),
  });
  const draw = (from: Point, branch: Branch, side: 1 | -1) => {
    const line = thorn(
      from,
      side === 1 ? branch.angle : Math.PI - branch.angle,
      branch.length,
      branch.thickness,
      branch.bend * side,
    );
    branch.children.forEach((child) => draw(line[child.index], child, side));
  };
  /** O mesmo ramo dos dois lados: a simetria faz a palavra virar emblema. */
  const mirrored = (at: Point, branch: Branch) => {
    for (const side of [1, -1] as const) {
      draw(snap([center + (at[0] - center) * side, at[1]]), branch, side);
    }
  };

  const edge = center + width / 2;
  const top = place([edge, 0.02])[1];
  const bottom = place([edge, 0.98])[1];
  const size = Math.min(letterHeight, sideRoom * 2.1) * (0.8 + thorns * 0.13);
  mirrored([edge, top], grow(-0.6, size * 0.95, weight * 1.1, -0.5, 1));
  mirrored(
    [edge, top + letterHeight * 0.26],
    grow(-0.2, size * 0.66, weight * 0.85, -0.6, 1),
  );
  mirrored(
    [edge, bottom - letterHeight * 0.3],
    grow(0.3, size * 0.64, weight * 0.85, 0.55, 1),
  );
  mirrored([edge, bottom], grow(1.7, size * 0.72, weight * 1.15, -0.4, 1));
  // Pontas centrais: descem como goteiras e sobem como chamas.
  const spikes = 1 + thorns * 2;
  for (let i = 0; i < spikes; i += 1) {
    const x = center + (width / 2) * ((i + 0.3 + random() * 0.4) / spikes) * 0.9;
    const lean = () => (random() - 0.5) * 0.4;
    mirrored(
      [x, place([x, 0.95])[1]],
      grow(1.57 + lean(), letterHeight * (0.24 + random() * 0.3), weight * 0.72, lean() * 1.6, 0),
    );
    mirrored(
      [x, place([x, 0.05])[1]],
      grow(-1.57 + lean(), letterHeight * (0.2 + random() * 0.28), weight * 0.66, lean() * 1.6, 0),
    );
  }

  // Encaixe final: raizes longas nunca saem da area reservada.
  const all = shapes.flat();
  const xs = all.map(([x]) => x);
  const ys = all.map(([, y]) => y);
  const bounds = {
    x: Math.min(...xs),
    y: Math.min(...ys),
    w: Math.max(...xs) - Math.min(...xs),
    h: Math.max(...ys) - Math.min(...ys),
  };
  const fit = Math.min(1.25, area.w / bounds.w, area.h / bounds.h);
  // Nomes curtos esticam um pouco na largura, em vez de sobrar espaco.
  const fitX = Math.min(area.w / bounds.w, fit * 1.35);
  const box = {
    x: area.x + (area.w - bounds.w * fitX) / 2,
    y: area.y + (area.h - bounds.h * fit) / 2,
    w: bounds.w * fitX,
    h: bounds.h * fit,
  };
  const path = shapes
    .map(
      (shape) =>
        `M${shape
          .map(
            ([x, y]) =>
              `${f(box.x + (x - bounds.x) * fitX)} ${f(box.y + (y - bounds.y) * fit)}`,
          )
          .join("L")}z`,
    )
    .join("");
  return { path, box };
}
