import { createMap, fbm, length, noise, smooth } from "../print/imagery";
import { type ToneMap } from "../print/tone";

// Cruz e ankh em ferro batido: um contorno com relevo, iluminado como metal.

export type RelicId = "cross" | "ankh";

/** Distancia ate o contorno: negativa dentro da peca. */
type Outline = (x: number, y: number) => number;

const circle = (x: number, y: number, cx: number, cy: number, r: number) =>
  length(x - cx, y - cy) - r;

/** Barra que sai de um ponto e alarga ate a ponta; `along` vai de 0 a `end`. */
function flare(along: number, across: number, end: number, from: number, to: number) {
  const half = from + (to - from) * smooth(end * 0.25, end, along) ** 1.4;
  return Math.max(Math.abs(across) - half, along - end, -along);
}

/** Ponta de trevo com um espinho, como nas cruzes de igreja. */
function clover(along: number, across: number, end: number, size: number) {
  const side = Math.abs(across);
  const spike = Math.max(
    side - 0.052 * (1 - (along - end) / 0.27),
    along - end - 0.27,
    end - along,
  );
  return Math.min(
    circle(along, side, end + size * 0.62, 0, size),
    circle(along, side, end - size * 0.18, size * 1.22, size * 0.86),
    spike,
  );
}

const cross: Outline = (x, py) => {
  const y = py - 0.3;
  const arm = (along: number, across: number, end: number) =>
    Math.min(
      flare(along, across, end, 0.1, 0.112),
      clover(along, across, end, 0.094),
    );
  const side = Math.abs(x);
  return Math.min(
    arm(y, x, 0.5),
    arm(-y, x, 1.12),
    arm(side, y, 0.48),
    Math.abs(length(x, y) - 0.35) - 0.056,
    circle(x, y, 0, 0, 0.17),
  );
};

const ankh: Outline = (x, y) => {
  // Gota: larga em cima, fecha onde encontra os bracos.
  const cy = 0.6;
  const pinch = 1 - 0.62 * smooth(0.75, 0.08, y) ** 1.3;
  const loop = (length(x / pinch, (y - cy) * 0.84) - 0.38) * (0.6 + 0.4 * pinch);
  return Math.min(
    Math.abs(loop) - 0.088,
    flare(Math.abs(x), y - 0.08, 0.76, 0.072, 0.15),
    flare(0.08 - y, x, 1.2, 0.082, 0.17),
    circle(x, y, 0, 0.08, 0.15),
  );
};

const RELICS: Record<RelicId, { outline: Outline; boss: [number, number] }> = {
  cross: { outline: cross, boss: [0, 0.3] },
  ankh: { outline: ankh, boss: [0, 0.08] },
};

function forge(id: RelicId): ToneMap {
  const { outline, boss } = RELICS[id];
  // Friso na borda, sulco, e uma quina que sobe ate o meio da barra.
  const relief = (x: number, y: number) => {
    const depth = -outline(x, y);
    if (depth <= 0) return 0;
    const stone = length(x - boss[0], y - boss[1]);
    if (stone < 0.1) return 0.09 + Math.sqrt(0.0101 - stone * stone);
    return (
      0.05 * smooth(0, 0.016, depth) -
      0.045 * smooth(0.014, 0, Math.abs(depth - 0.034)) +
      0.95 * Math.max(0, Math.min(depth, 0.16) - 0.045) +
      (fbm(x * 13 + 5, y * 13, 3) - 0.45) * 0.016
    );
  };
  return createMap((x, y) => {
    if (outline(x, y) > 0) return null;
    const e = 0.004;
    const dx = (relief(x + e, y) - relief(x - e, y)) / (2 * e);
    const dy = (relief(x, y + e) - relief(x, y - e)) / (2 * e);
    const size = length(dx, dy, 1);
    // Luz de cima e da esquerda; o lado oposto cai quase no preto.
    const light = (dx * 0.62 - dy * 0.55 + 0.56) / size;
    const shine = Math.max(0, light) ** 1.25;
    const grain = (noise(x * 70 + 9, y * 70) - 0.5) * 0.16;
    const pit = smooth(0.66, 0.74, fbm(x * 7 + 31, y * 7 + 4, 4)) * 0.45;
    return { tone: 0.05 + shine * 1.05 + grain * shine - pit, alpha: 1 };
  });
}

const cache = new Map<RelicId, ToneMap>();

export function getRelic(id: RelicId): ToneMap {
  let map = cache.get(id);
  if (!map) {
    map = forge(id);
    cache.set(id, map);
  }
  return map;
}
