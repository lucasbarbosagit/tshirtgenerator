import {
  BufferGeometry,
  Float32BufferAttribute,
  Vector3,
  type Vector3Tuple,
} from "three";

/** Formato gerado por scripts/bake-shirt.mjs. */
interface ShirtSide {
  /** Decimos de milimetro. */
  positions: number[];
  /** Centesimos de centimetro, no molde plano. */
  pattern: number[];
  faces: number[];
  /** Pares [ponto deste lado, ponto comum aos dois lados]. */
  seams: number[];
  neck: number[];
}

export interface ShirtData {
  sides: [ShirtSide, ShirtSide];
}

/** Area do molde coberta pela textura do tecido, em centimetros. */
export const PATTERN = { left: -48, bottom: -1, width: 96, height: 78 };

export interface ShirtGeometry {
  /** Frente e costas, com `uv` no molde visto de fora. */
  panels: [BufferGeometry, BufferGeometry];
  collar: BufferGeometry;
  hems: BufferGeometry[];
}

/** Laco de pontos em volta de uma abertura: gola, barra ou manga. */
type Loop = Vector3[];

function smoothLoop(loop: Loop, rounds: number): Loop {
  let current = loop;
  for (let round = 0; round < rounds; round += 1) {
    current = current.map((point, i) => {
      const before = current[(i + current.length - 1) % current.length];
      const after = current[(i + 1) % current.length];
      return point
        .clone()
        .multiplyScalar(0.5)
        .addScaledVector(before, 0.25)
        .addScaledVector(after, 0.25);
    });
  }
  return current;
}

/** Perfil eliptico percorrendo o laco: da corpo a gola e as barras. */
function sweep(
  loop: Loop,
  halfWidth: number,
  halfDepth: number,
  getDirection: (point: Vector3) => Vector3,
) {
  const sections = 10;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indexes: number[] = [];
  const total = loop.length;
  for (let i = 0; i <= total; i += 1) {
    const point = loop[i % total];
    const tangent = loop[(i + 1) % total]
      .clone()
      .sub(loop[(i + total - 1) % total])
      .normalize();
    const direction = getDirection(point);
    direction.addScaledVector(tangent, -direction.dot(tangent)).normalize();
    const normal = tangent.clone().cross(direction).normalize();
    for (let s = 0; s <= sections; s += 1) {
      const angle = (s / sections) * Math.PI * 2;
      const position = point
        .clone()
        .addScaledVector(direction, Math.cos(angle) * halfWidth + halfWidth * 0.7)
        .addScaledVector(normal, Math.sin(angle) * halfDepth);
      positions.push(position.x, position.y, position.z);
      uvs.push(i / total, s / sections);
      if (i < total && s < sections) {
        const a = i * (sections + 1) + s;
        const b = a + sections + 1;
        indexes.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indexes);
  geometry.computeVertexNormals();
  return geometry;
}

function findOpenings(data: ShirtData): Loop[] {
  const edges = new Map<string, { from: string; to: string; count: number }>();
  const places = new Map<string, Vector3>();
  data.sides.forEach((side, index) => {
    const shared = new Map<number, number>();
    for (let i = 0; i < side.seams.length; i += 2) {
      shared.set(side.seams[i], side.seams[i + 1]);
    }
    const name = (id: number) =>
      shared.has(id) ? `s${shared.get(id)}` : `${index}-${id}`;
    for (let i = 0; i < side.positions.length / 3; i += 1) {
      const [x, y, z] = side.positions.slice(i * 3, i * 3 + 3) as Vector3Tuple;
      places.set(name(i), new Vector3(x, y, z).multiplyScalar(1e-4));
    }
    for (let i = 0; i < side.faces.length; i += 3) {
      for (let k = 0; k < 3; k += 1) {
        const from = name(side.faces[i + k]);
        const to = name(side.faces[i + ((k + 1) % 3)]);
        const key = from < to ? `${from}|${to}` : `${to}|${from}`;
        const edge = edges.get(key);
        if (edge) edge.count += 1;
        else edges.set(key, { from, to, count: 1 });
      }
    }
  });

  const next = new Map<string, string>();
  for (const { from, to, count } of edges.values()) {
    if (count === 1) next.set(from, to);
  }
  const loops: Loop[] = [];
  while (next.size > 0) {
    const [start] = next.keys();
    const loop: Loop = [];
    let current: string | undefined = start;
    while (current !== undefined && next.has(current)) {
      const place = places.get(current);
      if (place) loop.push(place);
      const following: string | undefined = next.get(current);
      next.delete(current);
      current = following;
    }
    // Restos com poucos pontos sao triangulos soltos, nao aberturas.
    if (loop.length > 12) loops.push(loop);
  }
  return loops;
}

export function buildShirtGeometry(data: ShirtData): ShirtGeometry {
  const panels = data.sides.map((side, index) => {
    const geometry = new BufferGeometry();
    geometry.setAttribute(
      "position",
      new Float32BufferAttribute(
        side.positions.map((value) => value * 1e-4),
        3,
      ),
    );
    const uv: number[] = [];
    for (let i = 0; i < side.pattern.length; i += 2) {
      // Nas costas, quem olha ve o molde espelhado.
      const x = (side.pattern[i] / 100) * (index === 0 ? 1 : -1);
      const y = side.pattern[i + 1] / 100;
      uv.push(
        (x - PATTERN.left) / PATTERN.width,
        (y - PATTERN.bottom) / PATTERN.height,
      );
    }
    geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    geometry.setIndex(side.faces);
    geometry.computeVertexNormals();
    return geometry;
  }) as [BufferGeometry, BufferGeometry];

  // A luz precisa atravessar a costura sem degrau entre frente e costas.
  const shared = new Map<number, Vector3>();
  const forEachSeam = (
    visit: (panel: BufferGeometry, id: number, common: number) => void,
  ) =>
    data.sides.forEach(({ seams }, index) => {
      for (let i = 0; i < seams.length; i += 2) {
        visit(panels[index], seams[i], seams[i + 1]);
      }
    });
  forEachSeam((panel, id, common) => {
    const sum = shared.get(common) ?? new Vector3();
    const normals = panel.getAttribute("normal");
    sum.add(new Vector3(normals.getX(id), normals.getY(id), normals.getZ(id)));
    shared.set(common, sum);
  });
  forEachSeam((panel, id, common) => {
    const normal = (shared.get(common) ?? new Vector3()).clone().normalize();
    panel.getAttribute("normal").setXYZ(id, normal.x, normal.y, normal.z);
  });

  const openings = findOpenings(data);
  const height = (loop: Loop) =>
    loop.reduce((sum, point) => sum + point.y, 0) / loop.length;
  const [neck, ...others] = openings.sort((a, b) => height(b) - height(a));
  const center = neck
    .reduce((sum, point) => sum.add(point), new Vector3())
    .divideScalar(neck.length);

  const collar = sweep(smoothLoop(neck, 14), 0.0105, 0.0026, (point) => {
    const inward = new Vector3(center.x - point.x, 0, center.z - point.z);
    inward.normalize();
    const side = Math.min(1, Math.abs(point.x - center.x) / 0.085);
    return inward
      .multiplyScalar(0.42 + side * 0.34)
      .add(new Vector3(0, 0.9 - side * 0.32, 0));
  });
  const hems = others.map((loop) => {
    const middle = loop
      .reduce((sum, point) => sum.add(point), new Vector3())
      .divideScalar(loop.length);
    return sweep(smoothLoop(loop, 2), 0.0013, 0.0013, (point) =>
      middle.clone().sub(point),
    );
  });
  return { panels, collar, hems };
}
