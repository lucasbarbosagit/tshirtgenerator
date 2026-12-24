import { SKULL_HEIGHT, SKULL_TONES, SKULL_WIDTH } from "./skullData";
import { type ToneMap } from "./tone";

// Imagens centrais livres de direitos: a caveira parte de uma foto CC0 e as
// outras sao geradas por codigo.

export const IMAGE_IDS = [
  "skull",
  "tower",
  "eye",
  "flower",
  "chain",
  "peaks",
] as const;
export type ImageId = (typeof IMAGE_IDS)[number];

const WIDTH = 250;
const HEIGHT = 300;

type Vec = [number, number, number];

/** Math.hypot e correto, mas lento demais para milhoes de chamadas. */
const length = (x: number, y: number, z = 0) =>
  Math.sqrt(x * x + y * y + z * z);
const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (a: number, b: number, value: number) => {
  const t = clamp01((value - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const normalize = (v: Vec): Vec => {
  const size = length(v[0], v[1], v[2]) || 1;
  return [v[0] / size, v[1] / size, v[2] / size];
};

function hash(x: number, y: number) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function noise(x: number, y: number) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const tx = smooth(0, 1, x - x0);
  const ty = smooth(0, 1, y - y0);
  return (
    (hash(x0, y0) * (1 - tx) + hash(x0 + 1, y0) * tx) * (1 - ty) +
    (hash(x0, y0 + 1) * (1 - tx) + hash(x0 + 1, y0 + 1) * tx) * ty
  );
}

function fbm(x: number, y: number, octaves: number) {
  let sum = 0;
  let amplitude = 0.5;
  for (let i = 0; i < octaves; i += 1) {
    sum += amplitude * noise(x, y);
    x = x * 2.03 + 17.1;
    y = y * 2.03 + 9.7;
    amplitude *= 0.5;
  }
  return sum;
}

function createMap(
  paint: (x: number, y: number) => { tone: number; alpha: number } | null,
): ToneMap {
  const tone = new Float32Array(WIDTH * HEIGHT);
  const alpha = new Float32Array(WIDTH * HEIGHT);
  for (let py = 0; py < HEIGHT; py += 1) {
    for (let px = 0; px < WIDTH; px += 1) {
      // Eixo x de -1 a 1; y de -1.2 (base) a 1.2 (topo).
      const x = ((px + 0.5) / WIDTH) * 2 - 1;
      const y = 1.2 - ((py + 0.5) / HEIGHT) * 2.4;
      const pixel = paint(x, y);
      if (!pixel) continue;
      tone[py * WIDTH + px] = clamp01(pixel.tone);
      alpha[py * WIDTH + px] = pixel.alpha;
    }
  }
  return { width: WIDTH, height: HEIGHT, tone, alpha };
}

interface Scene {
  sdf: (x: number, y: number, z: number) => number;
  origin: Vec;
  target: Vec;
  /** Distancia focal: maior = mais fechado. */
  focal: number;
  far: number;
  /** Raio em torno do alvo fora do qual nao ha nada para desenhar. */
  bounds: number;
  shade: (hit: { point: Vec; normal: Vec; ray: Vec; occlusion: number }) => number;
}

function renderScene({ sdf, origin, target, focal, far, bounds, shade }: Scene) {
  const forward = normalize([
    target[0] - origin[0],
    target[1] - origin[1],
    target[2] - origin[2],
  ]);
  const right = normalize([forward[2], 0, -forward[0]]);
  const up: Vec = [
    forward[1] * right[2] - forward[2] * right[1],
    forward[2] * right[0] - forward[0] * right[2],
    forward[0] * right[1] - forward[1] * right[0],
  ];
  return createMap((x, y) => {
    const ray = normalize([
      forward[0] * focal + right[0] * x + up[0] * y,
      forward[1] * focal + right[1] * x + up[1] * y,
      forward[2] * focal + right[2] * x + up[2] * y,
    ]);
    const toTarget: Vec = [
      target[0] - origin[0],
      target[1] - origin[1],
      target[2] - origin[2],
    ];
    const closest = dot(toTarget, ray);
    const miss = dot(toTarget, toTarget) - closest * closest;
    if (miss > bounds * bounds) return null;
    let distance = Math.max(0, closest - Math.sqrt(bounds * bounds - miss));
    for (let step = 0; step < 90 && distance < far; step += 1) {
      const px = origin[0] + ray[0] * distance;
      const py = origin[1] + ray[1] * distance;
      const pz = origin[2] + ray[2] * distance;
      const gap = sdf(px, py, pz);
      if (gap < 0.0015) {
        const e = 0.003;
        const normal = normalize([
          sdf(px + e, py, pz) - sdf(px - e, py, pz),
          sdf(px, py + e, pz) - sdf(px, py - e, pz),
          sdf(px, py, pz + e) - sdf(px, py, pz - e),
        ]);
        let occlusion = 0;
        for (let i = 1; i <= 4; i += 1) {
          const reach = i * 0.06;
          occlusion +=
            (reach -
              sdf(
                px + normal[0] * reach,
                py + normal[1] * reach,
                pz + normal[2] * reach,
              )) /
            2 ** i;
        }
        return {
          tone: shade({
            point: [px, py, pz],
            normal,
            ray,
            occlusion: clamp01(1 - occlusion * 6),
          }),
          alpha: 1,
        };
      }
      distance += gap * 0.9;
    }
    return null;
  });
}

const roundBox = (
  x: number,
  y: number,
  z: number,
  a: number,
  b: number,
  c: number,
  r: number,
) => {
  const qx = Math.abs(x) - a + r;
  const qy = Math.abs(y) - b + r;
  const qz = Math.abs(z) - c + r;
  return (
    length(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) +
    Math.min(Math.max(qx, qy, qz), 0) -
    r
  );
};
function skull(): ToneMap {
  const packed = atob(SKULL_TONES);
  const size = SKULL_WIDTH * SKULL_HEIGHT;
  const tone = new Float32Array(size);
  const alpha = new Float32Array(size);
  for (let i = 0; i < size; i += 1) {
    const byte = packed.charCodeAt(i >> 1);
    const level = i % 2 === 0 ? byte >> 4 : byte & 15;
    if (level === 0) continue;
    tone[i] = (level - 1) / 14;
    alpha[i] = 1;
  }
  return { width: SKULL_WIDTH, height: SKULL_HEIGHT, tone, alpha };
}

function tower() {
  // [x, z, meia largura, meia profundidade, altura, tipo de fachada]
  const blocks: [number, number, number, number, number, number][] = [
    [0, 0, 0.5, 0.5, 4.3, 0],
    [-1.05, 0.35, 0.42, 0.5, 3.1, 1],
    [1.1, 0.2, 0.48, 0.45, 2.5, 2],
    [-0.45, 1.15, 0.36, 0.3, 1.7, 2],
    [0.72, 1.15, 0.3, 0.3, 1.25, 1],
  ];
  const sdf = (x: number, y: number, z: number) => {
    let d = Infinity;
    for (const [bx, bz, w, depth, h] of blocks) {
      d = Math.min(d, roundBox(x - bx, y - h / 2, z - bz, w, h / 2, depth, 0.005));
      // Lajes salientes marcam o ritmo do concreto.
      const slab = 0.62;
      const level = Math.min(Math.round(y / slab), Math.floor(h / slab)) * slab;
      if (level > 0) {
        d = Math.min(
          d,
          roundBox(x - bx, y - level, z - bz, w + 0.05, 0.035, depth + 0.05, 0.005),
        );
      }
    }
    return d;
  };
  const light = normalize([-0.75, 0.6, 0.6]);
  return renderScene({
    sdf,
    origin: [1.9, 0.12, 4.6],
    target: [0.02, 2.02, 0],
    focal: 2.35,
    far: 14,
    bounds: 3.2,
    shade: ({ point, normal, occlusion }) => {
      const [x, y, z] = point;
      const side = Math.abs(normal[0]) > 0.5;
      const along = side ? z : x;
      const base = side ? (normal[0] > 0 ? 0.3 : 0.75) : 0.92;
      if (Math.abs(normal[1]) > 0.5) return normal[1] > 0 ? 0.95 : 0.04;
      let nearest = blocks[0];
      let best = Infinity;
      for (const block of blocks) {
        const gap =
          Math.abs(
            side ? Math.abs(x - block[0]) - block[2] : Math.abs(z - block[1]) - block[3],
          ) + (y > block[4] + 0.05 ? 9 : 0) +
          Math.max(0, Math.abs(side ? z - block[1] : x - block[0]) - (side ? block[3] : block[2]) - 0.06) * 9;
        if (gap < best) {
          best = gap;
          nearest = block;
        }
      }
      const kind = nearest[5];
      const u = (((along * 6.2) % 1) + 1) % 1;
      const v = (((y / 0.31) % 1) + 1) % 1;
      const window =
        kind === 0
          ? u > 0.2 && u < 0.82 && v > 0.22 && v < 0.78
          : kind === 1
            ? v > 0.3 && v < 0.74
            : u > 0.42 && v > 0.12;
      const lit = hash(Math.floor(along * 6.2), Math.floor(y / 0.31)) > 0.88;
      const stain = fbm(along * 9, y * 1.4, 3) * 0.35;
      const wall = base * (0.75 + 0.35 * dot(normal, light)) - stain * 0.5 + 0.1;
      return window ? (lit ? 0.95 : 0.03) : wall * (0.55 + 0.45 * occlusion);
    },
  });
}

function eye() {
  return createMap((px, py) => {
    const x = px * 1.02;
    const y = py * 1.02;
    const upper = 0.5 * (1 - (x * 1.04) ** 2) ** 1.0 + 0.05 * x;
    const lower = -0.36 * (1 - (x * 1.04) ** 2) + 0.05 * x;
    const inside = Math.abs(x) < 0.96 && y < upper && y > lower;
    if (inside) {
      const cy = 0.07;
      const radius = length(x, y - cy);
      const angle = Math.atan2(y - cy, x);
      const lidShadow = smooth(0, 0.2, upper - y);
      if (length(x + 0.13, y - cy - 0.15) < 0.075) return { tone: 1, alpha: 1 };
      if (radius < 0.155) return { tone: 0.0, alpha: 1 };
      if (radius < 0.41) {
        const fibers = fbm(angle * 9, radius * 5, 3) * 0.75 + noise(angle * 30, radius * 3) * 0.45;
        const ring = smooth(0.41, 0.33, radius) * smooth(0.155, 0.2, radius);
        const glow = 0.45 + 0.55 * clamp01(0.5 - (y - cy) * 1.6);
        return { tone: fibers * ring * glow * (0.35 + 0.65 * lidShadow) * 1.35, alpha: 1 };
      }
      const vein =
        smooth(0.035, 0, Math.abs(fbm(x * 5, y * 9, 3) - 0.45)) * smooth(0.4, 0.9, Math.abs(x)) * 0.45;
      return {
        tone: (0.98 - 0.45 * Math.abs(x) ** 2 - vein) * (0.25 + 0.75 * lidShadow),
        alpha: 1,
      };
    }
    // Cilios: curvas que saem da borda da palpebra.
    const over = y - upper;
    if (over >= 0 && Math.abs(x) < 0.98) {
      const bend = x + over * x * -0.75;
      const cell = bend * 15;
      const jitter = hash(Math.round(cell), 7);
      const length = 0.13 + 0.14 * jitter;
      if (over < 0.03) return { tone: 0, alpha: 1 };
      if (over < length && Math.abs(cell - Math.round(cell)) < 0.3 * (1 - over / length)) {
        return { tone: 0, alpha: 1 };
      }
    }
    // Pele: volume da palpebra, dobra, sobrancelha e poros.
    const edge = length(x * 0.93, y * 0.86);
    if (edge > 1) return null;
    let skin = 0.7 - 0.5 * edge ** 3 + 0.12 * -x;
    if (over > 0) {
      skin -= smooth(0.05, 0, Math.abs(over - 0.19 + 0.06 * x * x)) * 0.55;
      skin -= smooth(0.22, 0, over) * 0.12;
      const browY = 0.77 - 0.22 * (x + 0.12) ** 2;
      const brow = smooth(0.13, 0.06, Math.abs(y - browY)) * smooth(0.92, 0.6, Math.abs(x));
      skin -= brow * (0.45 + 0.6 * noise(x * 26 + y * 34, y * 7));
    } else {
      const under = lower - y;
      skin -= smooth(0.04, 0, under) * 0.35;
      skin -= smooth(0.05, 0, Math.abs(under - 0.17)) * 0.3;
      skin -= smooth(0.05, 0, Math.abs(under - 0.3 - 0.05 * x)) * 0.16;
    }
    skin += (fbm(x * 22, y * 22, 2) - 0.4) * 0.22;
    return { tone: skin * smooth(1, 0.86, edge), alpha: 1 };
  });
}

function flower() {
  // Dalia: aneis de petalas, das internas (na frente) para as externas.
  const rings = [
    { count: 7, inner: 0.0, reach: 0.2, width: 0.085 },
    { count: 10, inner: 0.06, reach: 0.34, width: 0.105 },
    { count: 13, inner: 0.14, reach: 0.5, width: 0.125 },
    { count: 15, inner: 0.24, reach: 0.67, width: 0.14 },
    { count: 17, inner: 0.36, reach: 0.83, width: 0.15 },
    { count: 19, inner: 0.48, reach: 0.98, width: 0.155 },
  ];
  return createMap((x, py) => {
    const y = py / 1.03;
    const radius = length(x, y);
    const angle = Math.atan2(y, x);
    if (radius < 0.055) return { tone: 0.12 + 0.6 * noise(x * 60, y * 60), alpha: 1 };
    for (let r = 0; r < rings.length; r += 1) {
      const ring = rings[r];
      const slot = (Math.PI * 2) / ring.count;
      const turn = r * 0.37;
      const base = Math.round((angle - turn) / slot);
      let best: { tone: number; height: number } | null = null;
      for (let k = base - 1; k <= base + 1; k += 1) {
        const id = ((k % ring.count) + ring.count) % ring.count;
        const wobble = (hash(id, r + 3) - 0.5) * 0.12;
        const petalAngle = k * slot + turn + wobble;
        const along = radius * Math.cos(angle - petalAngle);
        const across = radius * Math.sin(angle - petalAngle);
        const reach = ring.reach * (0.94 + 0.12 * hash(id, r));
        const t = (along - ring.inner) / (reach - ring.inner);
        if (t < 0 || t > 1) continue;
        const half = ring.width * Math.sin(Math.PI * t ** 0.72) ** 0.72;
        const s = across / half;
        if (Math.abs(s) > 1) continue;
        const facing = 0.5 + 0.5 * Math.cos(petalAngle - 2.2);
        const cup = 1 - 0.55 * s * s;
        const veins = 0.12 * Math.abs(Math.sin(s * 9 + t * 2));
        const tone =
          (0.1 + 0.95 * smooth(0, 0.75, t)) * cup * (0.6 + 0.45 * facing) -
          veins -
          smooth(0.82, 1, Math.abs(s)) * 0.5;
        const height = (id % 2) + 1 - Math.abs(s);
        if (!best || height > best.height) best = { tone, height };
      }
      if (best) return { tone: best.tone, alpha: 1 };
    }
    return null;
  });
}

function chain() {
  const link = (x: number, y: number, z: number) => {
    const qy = Math.max(Math.abs(y) - 0.3, 0);
    return length(length(x, qy) - 0.31, z) - 0.125;
  };
  const c = Math.cos(0.62);
  const s = Math.sin(0.62);
  const sdf = (px: number, py: number, pz: number) => {
    const x = px * c - py * s;
    const y = px * s + py * c;
    const spacing = 0.86;
    let d = Infinity;
    const index = Math.max(-1, Math.min(1, Math.round(y / spacing)));
    // Tres elos inteiros: o objeto fecha dentro do quadro.
    for (let i = Math.max(-1, index - 1); i <= Math.min(1, index + 1); i += 1) {
      const local = y - i * spacing;
      const turn = i % 2 === 0 ? 0.45 : 0.45 + Math.PI / 2;
      const rx = x * Math.cos(turn) - pz * Math.sin(turn);
      const rz = x * Math.sin(turn) + pz * Math.cos(turn);
      d = Math.min(d, link(rx, local, rz));
    }
    return d;
  };
  return renderScene({
    sdf,
    origin: [0, 0, 5],
    target: [0, 0, 0],
    focal: 3.75,
    far: 7,
    bounds: 2,
    shade: ({ normal, ray, occlusion }) => {
      // Cromado: reflexo de um ambiente em faixas de alto contraste.
      const k = 2 * dot(normal, ray);
      const ry = ray[1] - k * normal[1];
      const rx = ray[0] - k * normal[0];
      const horizon = smooth(-0.06, 0.02, ry + rx * 0.25);
      const sky = 1 - smooth(0.1, 0.75, ry + rx * 0.15) * 0.85;
      const ground = 0.06 + smooth(-0.25, -0.95, ry) * 0.75;
      const glint = Math.max(0, dot(normal, normalize([-0.5, 0.8, 0.6]))) ** 40;
      return (horizon * sky + (1 - horizon) * ground) * (0.45 + 0.55 * occlusion) + glint;
    },
  });
}

function peaks() {
  const tone = new Float32Array(WIDTH * HEIGHT);
  const alpha = new Float32Array(WIDTH * HEIGHT);
  const height = (x: number, z: number) => {
    let sum = 0;
    let amplitude = 0.55;
    let fx = x * 0.62 + 4.3;
    let fz = z * 0.62 + 1.9;
    for (let i = 0; i < 6; i += 1) {
      const ridge = 1 - Math.abs(noise(fx, fz) * 2 - 1);
      sum += ridge * ridge * amplitude;
      fx = fx * 2.07 + 3.1;
      fz = fz * 2.07 + 7.7;
      amplitude *= 0.48;
    }
    // Um pico principal puxa a composicao para o centro.
    return sum * 1.25 + 1.5 * Math.exp(-((x + 0.1) ** 2 * 1.1 + (z - 5.2) ** 2 * 0.5));
  };
  for (let py = 0; py < HEIGHT; py += 1) {
    for (let px = 0; px < WIDTH; px += 1) {
      const x = ((px + 0.5) / WIDTH) * 2 - 1;
      const y = 1.2 - ((py + 0.5) / HEIGHT) * 2.4;
      const moon = length(x - 0.42, y - 0.76);
      if (moon < 0.27) {
        const crater = fbm(x * 6 + 3, y * 6, 4);
        tone[py * WIDTH + px] = clamp01(1.08 - crater * 0.75 + (0.42 - x) * 0.4);
        alpha[py * WIDTH + px] = 1;
      }
    }
  }
  for (let px = 0; px < WIDTH; px += 1) {
    const slope = (((px + 0.5) / WIDTH) * 2 - 1) * 0.42;
    let horizon = HEIGHT;
    for (let z = 1.6; z < 9; z += 0.03) {
      const x = slope * z;
      const h = height(x, z);
      const screen = Math.round(HEIGHT * 0.56 - ((h - 1.65) / z) * HEIGHT * 1.35);
      if (screen >= horizon) continue;
      const e = 0.035;
      const dx = (height(x + e, z) - h) / e;
      const dz = (height(x, z + e) - h) / e;
      const normal = normalize([-dx, 1, -dz]);
      const lit = Math.max(0, dot(normal, normalize([0.8, 0.45, -0.45])));
      const snow = smooth(0.5, 1.7, h) * 0.25;
      const value = clamp01(0.03 + lit ** 1.3 * (1.1 + snow));
      for (let py = Math.max(0, screen); py < horizon; py += 1) {
        tone[py * WIDTH + px] = value;
        alpha[py * WIDTH + px] = 1;
      }
      horizon = Math.max(0, screen);
    }
  }
  return { width: WIDTH, height: HEIGHT, tone, alpha };
}

const PAINTERS: Record<ImageId, () => ToneMap> = {
  skull,
  tower,
  eye,
  flower,
  chain,
  peaks,
};
const cache = new Map<ImageId, ToneMap>();

export function getImage(id: ImageId): ToneMap {
  let map = cache.get(id);
  if (!map) {
    map = PAINTERS[id]();
    cache.set(id, map);
  }
  return map;
}
