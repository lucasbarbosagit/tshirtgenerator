// Gera public/models/shirt.json: uma camiseta costurada e simulada como tecido.
// Uso: node scripts/bake-shirt.mjs
//
// O molde (frente e costas) e plano, em centimetros. As duas pecas compartilham
// os pontos das costuras e caem sobre um corpo invisivel. Como a estampa usa as
// coordenadas do molde, ela dobra junto com o tecido sem distorcer.
import { writeFileSync } from "node:fs";
import Delaunator from "delaunator";

const SPACING = 1.25;
const STEPS = 760;
const ITERATIONS = 14;

// ─── Molde: metade direita, do centro da barra ate o ombro ───
const bezier = (a, b, c, d, count) =>
  Array.from({ length: count }, (_, i) => {
    const t = (i + 1) / count;
    const s = 1 - t;
    return [0, 1].map(
      (k) =>
        s ** 3 * a[k] + 3 * s * s * t * b[k] + 3 * s * t * t * c[k] + t ** 3 * d[k],
    );
  });
const line = (a, b) => {
  const count = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / SPACING));
  return Array.from({ length: count }, (_, i) => {
    const t = (i + 1) / count;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  });
};
const HEM = [27.5, 0.6];
const ARMPIT = [27.2, 49.5];
const CUFF_LOW = [38.5, 40.6];
const CUFF_TOP = [47.2, 56.4];
const SHOULDER = [24.5, 71.6];
const NECK = [8.6, 75.4];

const hem = [[0, 0], ...line([0, 0], [14, 0]), ...line([14, 0], HEM)];
const seamSide = [...line(HEM, [26.6, 24]), ...line([26.6, 24], ARMPIT)];
const seamUnder = bezier(ARMPIT, [29.5, 47.6], [34, 44], CUFF_LOW, 11);
const cuff = line(CUFF_LOW, CUFF_TOP);
const seamTop = [
  ...bezier(CUFF_TOP, [40, 61.4], [31, 68.2], SHOULDER, 22),
  ...line(SHOULDER, NECK),
];
const neckline = (depth) => {
  const bottom = [0, 75.4 - depth];
  const count = Math.round((8.6 + depth) / SPACING) + 2;
  return bezier(NECK, [8, 75.4 - depth * 0.62], [5, 75.4 - depth], bottom, count);
};

const mirror = ([x, y]) => [-x, y];
function outline(depth) {
  const parts = [
    { kind: "open", points: hem },
    { kind: "seam", points: seamSide },
    { kind: "seam", points: seamUnder },
    { kind: "open", points: cuff },
    { kind: "seam", points: seamTop },
    { kind: "neck", points: neckline(depth) },
  ];
  const half = [];
  parts.forEach(({ kind, points }) =>
    points.forEach((point, i) => {
      // Pontas das costuras tambem sao costura: a peca fecha ate a borda.
      const isEnd = i === points.length - 1;
      half.push({ point, kind: isEnd && kind !== "seam" && points !== hem ? kind : kind });
    }),
  );
  const seamEnds = [HEM, CUFF_LOW, CUFF_TOP, NECK].map(String);
  half.forEach((item) => {
    if (seamEnds.includes(String(item.point))) item.kind = "seam";
  });
  const other = half
    .slice(1, -1)
    .reverse()
    .map(({ point, kind }) => ({ point: mirror(point), kind }));
  return [...half, ...other];
}

const inside = (polygon, x, y) => {
  let result = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const [ax, ay] = polygon[i];
    const [bx, by] = polygon[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) result = !result;
  }
  return result;
};
const edgeDistance = (polygon, x, y) => {
  let best = Infinity;
  polygon.forEach(([ax, ay], i) => {
    const [bx, by] = polygon[(i + 1) % polygon.length];
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  });
  return best;
};

function meshPanel(border) {
  const polygon = border.map((item) => item.point);
  const points = border.map(({ point, kind }) => ({ x: point[0], y: point[1], kind }));
  const rowHeight = SPACING * 0.866;
  for (let row = 0, y = -1; y < 78; y += rowHeight, row += 1) {
    for (let k = -42; k <= 42; k += 1) {
      const x = (k + (row % 2 ? 0.5 : 0)) * SPACING;
      if (inside(polygon, x, y) && edgeDistance(polygon, x, y) > SPACING * 0.55) {
        points.push({ x, y, kind: "in" });
      }
    }
  }
  const { triangles } = Delaunator.from(points, (p) => p.x, (p) => p.y);
  const faces = [];
  for (let i = 0; i < triangles.length; i += 3) {
    const face = [triangles[i], triangles[i + 1], triangles[i + 2]];
    const cx = face.reduce((sum, id) => sum + points[id].x, 0) / 3;
    const cy = face.reduce((sum, id) => sum + points[id].y, 0) / 3;
    if (inside(polygon, cx, cy)) faces.push(face);
  }
  return { points, faces, polygon };
}

const FRONT_DEPTH = 10.2;
const BACK_DEPTH = 3;
const panels = [
  { sign: 1, ...meshPanel(outline(FRONT_DEPTH)) },
  { sign: -1, ...meshPanel(outline(BACK_DEPTH)) },
];

// ─── Costura: pontos iguais viram um so ───
const vertices = [];
const seams = new Map();
panels.forEach((panel, side) => {
  panel.ids = panel.points.map((point) => {
    const key = `${point.x.toFixed(3)},${point.y.toFixed(3)}`;
    if (point.kind === "seam" && seams.has(key)) return seams.get(key);
    const d = edgeDistance(panel.polygon, point.x, point.y);
    const bulge = point.kind === "seam" ? 0 : 0.004 + 0.016 * (1 - Math.exp(-d / 3));
    const id = vertices.length;
    vertices.push({
      p: [point.x / 100, point.y / 100 + 0.72, panel.sign * bulge],
      side,
    });
    if (point.kind === "seam") seams.set(key, id);
    return id;
  });
});

const count = vertices.length;
const position = new Float64Array(count * 3);
vertices.forEach(({ p }, i) => position.set(p, i * 3));
const previous = position.slice();

const edges = new Map();
const addEdge = (a, b, length, opposite, panel, ends) => {
  const key = a < b ? `${a},${b},${panel}` : `${b},${a},${panel}`;
  const edge = edges.get(key);
  if (edge) edge.opposite.push(opposite);
  else edges.set(key, { a, b, length, opposite: [opposite], ends });
};
const flat = [];
panels.forEach((panel, side) => {
  panel.faces.forEach((face) => {
    for (let i = 0; i < 3; i += 1) {
      const [a, b, c] = [face[i], face[(i + 1) % 3], face[(i + 2) % 3]];
      const [pa, pb] = [panel.points[a], panel.points[b]];
      addEdge(
        panel.ids[a],
        panel.ids[b],
        Math.hypot(pa.x - pb.x, pa.y - pb.y) / 100,
        { id: panel.ids[c], x: panel.points[c].x, y: panel.points[c].y },
        side,
        [pa, pb],
      );
    }
  });
});
for (const { a, b, length, opposite } of edges.values()) {
  flat.push([a, b, length, 1]);
  if (opposite.length === 2) {
    const [u, v] = opposite;
    flat.push([u.id, v.id, Math.hypot(u.x - v.x, u.y - v.y) / 100, 0.42]);
  }
}
// A costura tambem resiste a dobrar: abre a peca vizinha como num livro.
for (const [key, front] of edges) {
  if (!key.endsWith(",0") || front.opposite.length !== 1) continue;
  const back = edges.get(key.replace(/,0$/, ",1"));
  if (!back || back.opposite.length !== 1) continue;
  const [p, q] = front.ends;
  const [dx, dy] = [q.x - p.x, q.y - p.y];
  const size = dx * dx + dy * dy;
  const v = back.opposite[0];
  const t = ((v.x - p.x) * dx + (v.y - p.y) * dy) / size;
  const mirrored = [2 * (p.x + dx * t) - v.x, 2 * (p.y + dy * t) - v.y];
  const u = front.opposite[0];
  flat.push([u.id, v.id, Math.hypot(u.x - mirrored[0], u.y - mirrored[1]) / 100, 0.25]);
}
// Gola: um pouco menor que o decote, como a ribana costurada com tensao.
const isNeck = ({ x, y, kind }) =>
  kind === "neck" ||
  (Math.abs(Math.abs(x) - NECK[0]) < 1e-6 && Math.abs(y - NECK[1]) < 1e-6);
const necklines = panels.map((panel) =>
  panel.points
    .map((point, i) => ({ ...point, i }))
    .filter(isNeck)
    .sort((a, b) => a.x - b.x || b.y - a.y)
    .map(({ i }) => i),
);
let missing = 0;
panels.forEach((panel, side) => {
  const link = (list, factor) =>
    list.slice(1).forEach((b, i) => {
      const a = list[i];
      const [pa, pb] = [panel.points[a], panel.points[b]];
      const length = Math.hypot(pa.x - pb.x, pa.y - pb.y);
      if (length > SPACING * 2.2) return;
      const [u, v] = [panel.ids[a], panel.ids[b]];
      if (!edges.has(u < v ? `${u},${v},${side}` : `${v},${u},${side}`)) missing += 1;
      flat.push([u, v, (length * factor) / 100, 1]);
    });
  link(necklines[side], 0.93);
  // Contorno inteiro: nenhuma costura pode abrir.
  const border = panel.points.flatMap(({ kind }, i) => (kind === "in" ? [] : [i]));
  link([...border, border[0]], 1);
});
if (missing > 0) console.log("bordas fora da malha:", missing);

// Cada ponto conhece o seu par do outro lado do corpo.
const twins = new Int32Array(count).fill(-1);
panels.forEach((panel) => {
  const byPlace = new Map(
    panel.points.map((p, i) => [`${p.x.toFixed(2)},${p.y.toFixed(2)}`, panel.ids[i]]),
  );
  panel.points.forEach((p, i) => {
    const twin = byPlace.get(`${(p.x === 0 ? 0 : -p.x).toFixed(2)},${p.y.toFixed(2)}`);
    if (twin !== undefined) twins[panel.ids[i]] = twin;
  });
});
const mirrorSides = () => {
  for (let i = 0; i < count; i += 1) {
    const j = twins[i];
    if (j < i) continue;
    const [a, b] = [i * 3, j * 3];
    const x = (position[a] - position[b]) / 2;
    const y = (position[a + 1] + position[b + 1]) / 2;
    const z = (position[a + 2] + position[b + 2]) / 2;
    position.set([x, y, z], a);
    position.set([-x, y, z], b);
    if (i === j) position[a] = 0;
  }
};

const ca = Int32Array.from(flat, (c) => c[0]);
const cb = Int32Array.from(flat, (c) => c[1]);
const cl = Float64Array.from(flat, (c) => c[2]);
const cs = Float64Array.from(flat, (c) => c[3]);

// ─── Corpo invisivel ───
const smin = (a, b, k) => {
  const h = Math.max(0, Math.min(1, 0.5 + (0.5 * (b - a)) / k));
  return b * (1 - h) + a * h - k * h * (1 - h);
};
const ellipsoid = (x, y, z, a, b, c) => {
  const k0 = Math.sqrt((x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2);
  const k1 = Math.sqrt((x / a / a) ** 2 + (y / b / b) ** 2 + (z / c / c) ** 2);
  return k1 < 1e-9 ? -c : (k0 * (k0 - 1)) / k1;
};
const capsule = (x, y, z, a, b, r) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const q = [x - a[0], y - a[1], z - a[2]];
  const t = Math.max(
    0,
    Math.min(1, (q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)),
  );
  return Math.sqrt((q[0] - d[0] * t) ** 2 + (q[1] - d[1] * t) ** 2 + (q[2] - d[2] * t) ** 2) - r;
};
// Os bracos descem depois que a camiseta esta vestida.
let arm = [0.47, 1.165, 0];
const body = (px, y, z) => {
  const x = Math.abs(px);
  let d = ellipsoid(x, y - 1.25, z - 0.01, 0.186, 0.22, 0.12);
  d = smin(d, ellipsoid(x, y - 1.02, z, 0.165, 0.28, 0.108), 0.07);
  d = smin(d, ellipsoid(x, y - 0.84, z + 0.005, 0.176, 0.18, 0.114), 0.07);
  d = smin(d, capsule(x, y, z, [0, 1.4, -0.004], [0.17, 1.375, -0.004], 0.06), 0.05);
  d = smin(d, capsule(x, y, z, [0, 1.4, -0.008], [0, 1.58, 0.012], 0.058), 0.045);
  return smin(d, capsule(x, y, z, [0.185, 1.365, -0.004], arm, 0.046), 0.045);
};

// ─── Simulacao por posicao (PBD) ───
const started = Date.now();
for (let step = 0; step < STEPS; step += 1) {
  // O corpo cresce dentro da camiseta plana; so depois a gravidade entra.
  const grow = Math.min(1, step / 200);
  const lower = Math.max(0, Math.min(1, (step - 260) / 180));
  arm = [0.47 - 0.085 * lower, 1.165 - 0.115 * lower, 0.012 * lower];
  const damping = step < 220 ? 0.6 : step < 600 ? 0.97 : 0.9;
  const gravity = -4.5 * (1 / 90) ** 2 * Math.max(0, Math.min(1, (step - 210) / 120));
  for (let i = 0; i < count * 3; i += 1) {
    // Limite de 4 mm por passo: o tecido nao atravessa o corpo.
    const velocity = Math.max(
      -0.004,
      Math.min(0.004, (position[i] - previous[i]) * damping),
    );
    previous[i] = position[i];
    position[i] += velocity + (i % 3 === 1 ? gravity : 0);
  }
  for (let iteration = 0; iteration < ITERATIONS; iteration += 1) {
    for (let c = 0; c < ca.length; c += 1) {
      const a = ca[c] * 3;
      const b = cb[c] * 3;
      const dx = position[b] - position[a];
      const dy = position[b + 1] - position[a + 1];
      const dz = position[b + 2] - position[a + 2];
      const length = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9;
      const k = ((length - cl[c]) / length) * 0.5 * cs[c];
      position[a] += dx * k;
      position[a + 1] += dy * k;
      position[a + 2] += dz * k;
      position[b] -= dx * k;
      position[b + 1] -= dy * k;
      position[b + 2] -= dz * k;
    }
    if (iteration % 2 !== 1) continue;
    for (let i = 0; i < count; i += 1) {
      const k = i * 3;
      const [x, y, z] = [position[k], position[k + 1], position[k + 2]];
      const depth = body(x, y, z) + (1 - grow) * 0.12 - 0.006;
      if (depth >= 0) continue;
      const e = 0.0015;
      let nx = body(x + e, y, z) - body(x - e, y, z);
      let ny = body(x, y + e, z) - body(x, y - e, z);
      let nz = body(x, y, z + e) - body(x, y, z - e);
      const n = Math.hypot(nx, ny, nz) || 1;
      nx /= n;
      ny /= n;
      nz /= n;
      position[k] -= nx * depth;
      position[k + 1] -= ny * depth;
      position[k + 2] -= nz * depth;
      // Atrito: o tecido agarra um pouco no corpo.
      for (let axis = 0; axis < 3; axis += 1) {
        previous[k + axis] += (position[k + axis] - previous[k + axis]) * 0.5;
      }
    }
  }
  // Sem isso a ordem dos calculos puxa a camiseta para um lado.
  if (step < 640) mirrorSides();
}

// ─── Acabamento: remove o serrilhado sem apagar as dobras ───
const around = Array.from({ length: count }, () => new Set());
for (const { a, b } of edges.values()) {
  around[a].add(b);
  around[b].add(a);
}
for (const amount of [0.5, -0.52, 0.5, -0.52]) {
  const before = position.slice();
  around.forEach((near, i) => {
    for (let k = 0; k < 3; k += 1) {
      let sum = 0;
      for (const j of near) sum += before[j * 3 + k];
      position[i * 3 + k] += (sum / near.size - before[i * 3 + k]) * amount;
    }
  });
}

// ─── Saida ───
const quantize = (value) => Math.round(value * 1e4);
const output = {
  // Costuras aparecem uma vez por peca: cada lado tem seu proprio molde.
  sides: panels.map((panel, side) => ({
    positions: panel.ids.flatMap((id) => [0, 1, 2].map((k) => quantize(position[id * 3 + k]))),
    pattern: panel.points.flatMap(({ x, y }) => [Math.round(x * 100), Math.round(y * 100)]),
    // Mesma orientacao vista de fora nos dois lados.
    faces: panel.faces.flatMap((face) => {
      const [a, b, c] = face.map((id) => panel.points[id]);
      const area = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
      return area > 0 === panel.sign > 0 ? face : [face[0], face[2], face[1]];
    }),
    seams: panel.points.flatMap((point, i) => (point.kind === "seam" ? [i, panel.ids[i]] : [])),
    neck: necklines[side],
  })),
};
writeFileSync(
  new URL("../public/models/shirt.json", import.meta.url),
  JSON.stringify(output),
);
let worst = 0;
flat.forEach(([a, b, length, k]) => {
  if (k !== 1) return;
  const now = Math.hypot(...[0, 1, 2].map((i) => position[a * 3 + i] - position[b * 3 + i]));
  worst = Math.max(worst, now / length);
});
const lowest = Math.min(...position.filter((_, i) => i % 3 === 1));
if (lowest < 0.4) throw new Error("A camiseta caiu do corpo: ajuste a simulacao");
console.log(`${count} pontos, ${Date.now() - started} ms, estiramento maximo ${worst.toFixed(2)}x`);
