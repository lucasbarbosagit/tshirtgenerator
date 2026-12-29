import { type Rect } from "../print/tone";

// O defeito digital: a figura inteira e cortada em faixas que escapam para os
// lados, com a cor fora de registro. E feito na hora, entao cada seed quebra
// de um jeito e a foto da pessoa tambem funciona.

type Random = () => number;

/** Pedaco da imagem e o lugar para onde ele vai; tamanhos diferentes esticam. */
interface Cut {
  from: Rect;
  to: Rect;
}

export interface Tear {
  cuts: Cut[];
  /** Restos de sinal soltos perto dos rasgos. */
  sparks: Rect[];
}

const f = (value: number) => value.toFixed(2);
/** Nada passa daqui: fora disso a estampa seria cortada. */
const EDGE = { left: 3, right: 397, bottom: 478 };

interface TearOptions {
  /** De 1 (leve) a 3 (forte). */
  force: number;
  /** Lado que se desfaz em riscos. */
  side: -1 | 1;
  /** Quanto a base escorre; ela nunca passa de `floor`. */
  melt: number;
  floor: number;
  /** Trecho da altura que fica quase inteiro: os olhos. */
  calm?: readonly [number, number];
  draft?: boolean;
}

export function planTear(
  { x, y, w, h }: Rect,
  random: Random,
  { force, side, melt, floor, calm = [2, 2], draft = false }: TearOptions,
): Tear {
  const between = (min: number, max: number) => min + random() * (max - min);
  const cuts: Cut[] = [];
  const sparks: Rect[] = [];
  const power = 0.45 + force * 0.28;
  // Os rasgos se juntam em faixas; no resto a figura fica legivel.
  const zones = [between(0.06, 0.24), between(0.42, 0.62), between(0.74, 0.92)];
  const heat = (at: number) =>
    Math.max(...zones.map((zone, i) => (i === 1 ? 0.8 : 1) * Math.exp(-(((at - zone) / 0.055) ** 2))));

  let top = y;
  while (top < y + h) {
    const at = (top - y) / h;
    const isCalm = at > calm[0] && at < calm[1];
    const hot = isCalm ? 0 : heat(at);
    const isTorn = hot > 0.35;
    const tall = Math.min(
      y + h - top,
      (isTorn ? between(2.2, 8) : between(9, 26)) * (draft ? 1.7 : 1),
    );
    const shift = isTorn
      ? (random() < 0.5 ? -1 : 1) * between(3, 30) * hot * power
      : random() < 0.35
        ? between(-3, 3) * power
        : 0;
    const from = { x, y: top, w, h: tall };
    cuts.push({ from, to: { ...from, x: x + shift } });

    // Risco: uma coluna de pontos esticada para fora da figura.
    if (random() < (isTorn ? 0.85 : isCalm ? 0 : 0.2) * power) {
      const toward = random() < 0.78 ? side : -side;
      const depth = between(0.1, isTorn ? 0.36 : 0.22) * w;
      const start = toward > 0 ? x + w - depth : x + depth;
      const reach = between(0.05, isTorn ? 0.3 : 0.12) * w * power;
      // Cada risco para em um ponto: juntos na borda, fariam uma linha reta.
      const stop = between(2, 30);
      const end =
        toward > 0
          ? Math.min(EDGE.right - stop, x + w + reach)
          : Math.max(EDGE.left + stop, x - reach);
      const hasRoom = toward > 0 ? end > start : end < start;
      const thin = tall * between(0.35, 1);
      const row = top + random() * (tall - thin);
      if (hasRoom) cuts.push({
        from: { x: start, y: row, w: 0.8, h: thin },
        to: { x: Math.min(start, end), y: row, w: Math.abs(end - start), h: thin },
      });
      if (random() < 0.6) {
        sparks.push({ x: end + (toward > 0 ? between(1, 9) : -between(6, 16)), y: row, w: between(2, 11), h: Math.min(3.4, thin) });
      }
    }
    top += tall;
  }

  // A base cortada escorre em colunas, em vez de terminar reta.
  let left = x + w * 0.06;
  while (melt > 0 && left < x + w * 0.94) {
    const wide = between(2.5, 9) * (draft ? 1.7 : 1);
    if (random() < 0.8) {
      const start = y + h * between(0.86, 0.97);
      const drop = Math.min(floor, y + h + between(0, melt) * random() * power) - start;
      cuts.push({
        from: { x: left, y: start, w: wide, h: 0.8 },
        to: { x: left, y: start, w: wide, h: drop },
      });
    }
    left += wide;
  }
  return { cuts: cuts.map(keepInside).filter(({ to }) => to.w > 0.2), sparks: sparks.filter(isInside) };
}

const isInside = ({ x, w }: Rect) => x > EDGE.left && x + w < EDGE.right;

function keepInside({ from, to }: Cut): Cut {
  const left = Math.max(to.x, EDGE.left);
  const right = Math.min(to.x + to.w, EDGE.right);
  const perX = from.w / to.w;
  const tall = Math.min(to.h, EDGE.bottom - to.y);
  return {
    from: { ...from, x: from.x + (left - to.x) * perX, w: (right - left) * perX, h: (from.h * tall) / to.h },
    to: { ...to, x: left, w: right - left, h: tall },
  };
}

/** Poucas faixas e pouco desvio: a palavra continua legivel. */
export function planTextTear({ x, y, w, h }: Rect, random: Random, force: number): Tear {
  const cuts: Cut[] = [];
  // Folga nas pontas, para o contorno das letras nao ser aparado.
  let top = y - 2;
  const bottom = y + h + 2;
  let isMoved = random() < 0.4;
  while (top < bottom) {
    const tall = Math.min(bottom - top, h * (isMoved ? 0.05 + random() * 0.07 : 0.2 + random() * 0.2));
    const shift = isMoved ? (random() < 0.5 ? -1 : 1) * (1.4 + random() * 2.6) * force : 0;
    const from = { x: x - 2, y: top, w: w + 4, h: tall };
    cuts.push({ from, to: { ...from, x: from.x + shift } });
    top += tall;
    isMoved = !isMoved;
  }
  return { cuts: cuts.map(keepInside), sparks: [] };
}

/** Repete a fonte `id` em cada corte. */
export const drawCuts = (id: string, { cuts }: Tear) =>
  cuts
    .map(({ from, to }) => {
      // As faixas se sobrepoem um pouco, para a emenda nao virar uma linha.
      const lap = (0.4 * from.h) / to.h;
      return `<svg x="${f(to.x)}" y="${f(to.y)}" width="${f(to.w)}" height="${f(to.h + 0.4)}" viewBox="${f(from.x)} ${f(from.y)} ${f(from.w)} ${(from.h + lap).toFixed(3)}" preserveAspectRatio="none"><use href="#${id}"/></svg>`;
    })
    .join("");

export const drawSparks = ({ sparks }: Tear, colors: readonly string[]) =>
  colors
    .map((color, i) => {
      const path = sparks
        .filter((_, at) => at % colors.length === i)
        .map(({ x, y, w, h }) => `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h-${f(w)}z`)
        .join("");
      return path ? `<path d="${path}" fill="${color}"/>` : "";
    })
    .join("");
