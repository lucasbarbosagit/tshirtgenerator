import { createRandom } from "../bootleg/design";
import { type Rect } from "../brutal/tone";
import { type SceneId } from "./design";

type Tones = [string, string, string, string, string];
type Point = [number, number];

const f = (value: number) => value.toFixed(1);
const shape = (points: Point[], fill: string) =>
  `<path d="M${points.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}z" fill="${fill}"/>`;

/** Sol com cortes horizontais que engrossam em direcao ao horizonte. */
export function stripedSun(
  cx: number,
  cy: number,
  r: number,
  fill: string,
  id: string,
) {
  let bars = "";
  let y = cy + r * 0.02;
  for (let i = 0; i < 7; i += 1) {
    const gap = r * (0.028 + i * 0.012);
    bars += `<rect x="${f(cx - r)}" y="${f(y)}" width="${f(r * 2)}" height="${f(gap)}" fill="#000"/>`;
    y += gap + r * (0.135 - i * 0.012);
  }
  return `<defs><mask id="${id}"><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="#fff"/>${bars}</mask></defs><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${fill}" mask="url(#${id})"/>`;
}

function range(
  box: Rect,
  base: number,
  height: number,
  peaks: number,
  random: () => number,
): Point[] {
  const points: Point[] = [[box.x - 5, box.y + box.h + 5]];
  const step = box.w / peaks;
  for (let i = 0; i <= peaks; i += 1) {
    const x = box.x + i * step;
    points.push([x - step * 0.02, base - height * (0.05 + random() * 0.22)]);
    if (i < peaks) {
      points.push([
        x + step * (0.4 + random() * 0.2),
        base - height * (0.6 + random() * 0.4),
      ]);
    }
  }
  points.push([box.x + box.w + 5, box.y + box.h + 5]);
  return points;
}

function pine(x: number, base: number, height: number, fill: string) {
  let tiers = "";
  for (let i = 0; i < 4; i += 1) {
    const top = base - height + i * height * 0.2;
    const half = height * (0.1 + i * 0.055);
    tiers += `M${f(x)} ${f(top)}L${f(x + half)} ${f(top + height * 0.34)}H${f(x - half)}z`;
  }
  return `<path d="${tiers}M${f(x - height * 0.03)} ${f(base - height * 0.1)}h${f(height * 0.06)}v${f(height * 0.12)}h-${f(height * 0.06)}z" fill="${fill}"/>`;
}

function palm(x: number, base: number, height: number, lean: number, fill: string) {
  const topX = x + lean;
  const topY = base - height;
  const w = height * 0.035;
  let markup = `<path d="M${f(x - w * 1.4)} ${f(base)}Q${f(x + lean * 0.15 - w)} ${f(base - height * 0.55)} ${f(topX - w * 0.6)} ${f(topY)}H${f(topX + w * 0.6)}Q${f(x + lean * 0.2 + w)} ${f(base - height * 0.5)} ${f(x + w * 1.4)} ${f(base)}z" fill="${fill}"/>`;
  const reach = height * 0.42;
  for (const [angle, scale] of [
    [-2.95, 1],
    [-2.45, 0.96],
    [-1.95, 0.72],
    [-1.25, 0.74],
    [-0.7, 0.96],
    [-0.2, 1],
    [0.25, 0.72],
    [2.9, 0.7],
  ]) {
    const r = reach * scale;
    const ex = topX + Math.cos(angle) * r;
    const ey = topY + Math.sin(angle) * r * 0.62 + r * 0.42;
    const mx = topX + Math.cos(angle) * r * 0.55;
    const my = topY + Math.sin(angle) * r * 0.95 - r * 0.02;
    markup += `<path d="M${f(topX)} ${f(topY)}Q${f(mx)} ${f(my - r * 0.14)} ${f(ex)} ${f(ey)}Q${f(mx)} ${f(my + r * 0.2)} ${f(topX)} ${f(topY + w)}z" fill="${fill}"/>`;
  }
  return markup;
}

function cactus(x: number, base: number, height: number, stroke: string) {
  const w = height * 0.17;
  return `<g fill="none" stroke="${stroke}" stroke-linecap="round" stroke-linejoin="round"><path d="M${f(x)} ${f(base)}V${f(base - height)}" stroke-width="${f(w)}"/><path d="M${f(x)} ${f(base - height * 0.38)}H${f(x - height * 0.26)}V${f(base - height * 0.68)}M${f(x)} ${f(base - height * 0.28)}H${f(x + height * 0.26)}V${f(base - height * 0.56)}" stroke-width="${f(w * 0.72)}"/></g>`;
}

function swell(
  box: Rect,
  y: number,
  amplitude: number,
  length: number,
  phase: number,
) {
  let path = `M${f(box.x - 5)} ${f(box.y + box.h + 5)}V${f(y)}`;
  for (let x = box.x - 5; x <= box.x + box.w + 5; x += 4) {
    const t = (x / length) * Math.PI * 2 + phase;
    // Cristas finas e vales largos, como nas gravuras de surf.
    path += `L${f(x)} ${f(y - amplitude * (1 - Math.abs(Math.sin(t / 2)) ** 0.7) * 1.6)}`;
  }
  return `${path}V${f(box.y + box.h + 5)}z`;
}

/** Degrade em pontos solidos, como em serigrafia: sem meio-tom na tinta. */
function dotShade(
  box: Rect,
  color: string,
  from: number,
  to: number,
  pitch: number,
) {
  const levels = 9;
  const paths = Array.from({ length: levels + 1 }, () => "");
  const top = box.y + box.h * Math.min(from, to);
  const bottom = box.y + box.h * Math.max(from, to);
  let row = 0;
  for (let y = top; y <= bottom; y += pitch / 2) {
    const t = (y - (box.y + box.h * from)) / (box.h * (to - from));
    const level = Math.round(Math.max(0, Math.min(1, t)) * levels);
    const shift = row % 2 === 0 ? 0 : pitch / 2;
    if (level > 0) {
      for (let x = box.x + shift; x <= box.x + box.w; x += pitch) {
        paths[level] += `M${f(x)} ${f(y)}h0`;
      }
    }
    row += 1;
  }
  return `<g fill="none" stroke="${color}" stroke-linecap="round">${paths
    .map((path, level) =>
      path
        ? `<path d="${path}" stroke-width="${((level / levels) * pitch * 0.72).toFixed(2)}"/>`
        : "",
    )
    .join("")}</g>`;
}

/** Paisagem com sombreado; quem chama faz o recorte. */
export function drawScene(
  scene: SceneId,
  box: Rect,
  tones: Tones,
  seed: number,
  id: string,
  pitch = 3.4,
): string {
  return (
    drawFlatScene(scene, box, tones, seed, id, pitch) +
    dotShade(box, tones[4], 0.8, 1.04, pitch)
  );
}

/** Paisagem chapada que preenche a caixa; quem chama faz o recorte. */
function drawFlatScene(
  scene: SceneId,
  box: Rect,
  tones: Tones,
  seed: number,
  id: string,
  pitch: number,
): string {
  const random = createRandom(seed + 5);
  const [light, warm, sun, relief, dark] = tones;
  const { x, y, w, h } = box;
  const cx = x + w / 2;
  const at = (k: number) => y + h * k;
  const sky =
    `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${light}"/>` +
    dotShade(box, warm, 0.08, 0.56, pitch) +
    `<rect x="${f(x)}" y="${f(at(0.56))}" width="${f(w)}" height="${f(h)}" fill="${warm}"/>`;
  const r = Math.min(w, h);
  const disc = (dx: number, k: number, size: number) => {
    const [sx, sy, sr] = [cx + dx * w, at(k), r * size];
    const body = { x: sx - sr, y: sy - sr, w: sr * 2, h: sr * 2 };
    // O sombreado do sol segue o proprio disco.
    return (
      stripedSun(sx, sy, sr, sun, `${id}sun`) +
      `<g mask="url(#${id}sun)">${dotShade(body, relief, 0.42, 1, pitch)}</g>`
    );
  };

  switch (scene) {
    case "waves": {
      let sea = "";
      const layers = [relief, dark, relief, dark];
      layers.forEach((fill, i) => {
        const top = at(0.62 + i * 0.095);
        const amplitude = h * (0.026 + i * 0.012);
        const length = w * (0.2 + i * 0.075);
        const path = swell(box, top, amplitude, length, random() * 6);
        sea += `<path d="${path}" fill="${fill}"/><path d="${path}" fill="none" stroke="${light}" stroke-width="${f(1.4 + i * 0.5)}"/>`;
      });
      return sky + disc(0, 0.46, 0.3) + sea;
    }
    case "palms":
      return (
        sky +
        disc(0.02, 0.48, 0.31) +
        `<rect x="${f(x)}" y="${f(at(0.7))}" width="${f(w)}" height="${f(h * 0.32)}" fill="${relief}"/>` +
        [0.735, 0.765, 0.8]
          .map(
            (k, i) =>
              `<path d="M${f(cx - w * (0.2 - i * 0.05))} ${f(at(k))}H${f(cx + w * (0.24 - i * 0.06))}" stroke="${light}" stroke-width="2.4" stroke-linecap="round"/>`,
          )
          .join("") +
        `<path d="M${f(x)} ${f(at(0.92))}Q${f(cx - w * 0.2)} ${f(at(0.78))} ${f(cx + w * 0.1)} ${f(at(0.87))}T${f(x + w)} ${f(at(0.82))}V${f(at(1.02))}H${f(x)}z" fill="${dark}"/>` +
        palm(x + w * 0.24, at(0.88), h * 0.56, w * 0.1, dark) +
        palm(x + w * 0.8, at(0.88), h * 0.42, -w * 0.07, dark)
      );
    case "mountains": {
      const peak: Point = [cx - w * 0.04, at(0.3)];
      const left: Point = [cx - w * 0.42, at(0.82)];
      const right: Point = [cx + w * 0.4, at(0.82)];
      const along = (to: Point, k: number): Point => [
        peak[0] + (to[0] - peak[0]) * k,
        peak[1] + (to[1] - peak[1]) * k,
      ];
      const snowLeft = along(left, 0.34);
      const snowRight = along(right, 0.34);
      const snow: Point[] = [
        peak,
        snowRight,
        [peak[0] + w * 0.07, at(0.44)],
        [peak[0] + w * 0.03, at(0.52)],
        [peak[0] - w * 0.03, at(0.45)],
        [peak[0] - w * 0.08, at(0.52)],
        snowLeft,
      ];
      const trees = Array.from({ length: 15 }, (_, i) =>
        pine(
          x + (w * (i + 0.5)) / 15,
          at(1.01),
          h * (0.17 + random() * 0.12),
          dark,
        ),
      ).join("");
      return (
        sky +
        disc(0.2, 0.33, 0.2) +
        shape(range(box, at(0.82), h * 0.34, 4, random), warm) +
        shape([peak, right, [cx + w * 0.4, at(1.02)], [cx - w * 0.42, at(1.02)], left], relief) +
        shape([peak, right, [peak[0] + w * 0.05, at(0.82)], [peak[0] - w * 0.02, at(0.55)]], dark) +
        shape(snow, light) +
        `<rect x="${f(x)}" y="${f(at(0.82))}" width="${f(w)}" height="${f(h * 0.2)}" fill="${relief}"/>` +
        trees
      );
    }
    case "desert":
      return (
        sky +
        disc(-0.05, 0.46, 0.27) +
        shape([[x, at(0.7)], [x + w * 0.06, at(0.5)], [x + w * 0.24, at(0.5)], [x + w * 0.3, at(0.7)]], relief) +
        shape([[x + w * 0.62, at(0.7)], [x + w * 0.68, at(0.43)], [x + w * 0.9, at(0.43)], [x + w * 0.98, at(0.7)]], relief) +
        shape([[x + w * 0.79, at(0.43)], [x + w * 0.9, at(0.43)], [x + w * 0.98, at(0.7)], [x + w * 0.82, at(0.7)]], dark) +
        `<rect x="${f(x)}" y="${f(at(0.69))}" width="${f(w)}" height="${f(h * 0.33)}" fill="${sun}"/>` +
        `<path d="M${f(x)} ${f(at(0.84))}Q${f(cx)} ${f(at(0.74))} ${f(x + w)} ${f(at(0.86))}V${f(at(1.02))}H${f(x)}z" fill="${relief}"/>` +
        cactus(x + w * 0.27, at(0.93), h * 0.4, dark) +
        cactus(x + w * 0.76, at(0.89), h * 0.2, dark)
      );
    case "road":
      return (
        sky +
        disc(0, 0.45, 0.29) +
        shape(range(box, at(0.66), h * 0.2, 5, random), relief) +
        `<rect x="${f(x)}" y="${f(at(0.64))}" width="${f(w)}" height="${f(h * 0.4)}" fill="${sun}"/>` +
        shape([[cx - w * 0.018, at(0.64)], [cx + w * 0.018, at(0.64)], [cx + w * 0.4, at(1.02)], [cx - w * 0.4, at(1.02)]], dark) +
        [
          [0.67, 0.7],
          [0.73, 0.78],
          [0.82, 0.9],
          [0.95, 1.02],
        ]
          .map(([a, b]) => {
            const half = (k: number) => (k - 0.62) * w * 0.05;
            return shape([[cx - half(a), at(a)], [cx + half(a), at(a)], [cx + half(b), at(b)], [cx - half(b), at(b)]], light);
          })
          .join("")
      );
    case "forest": {
      const row = (count: number, base: number, size: number, fill: string) =>
        Array.from({ length: count }, (_, i) =>
          pine(
            x + (w * (i + 0.2 + random() * 0.6)) / count,
            at(base),
            h * size * (0.75 + random() * 0.45),
            fill,
          ),
        ).join("");
      return (
        sky +
        disc(0, 0.4, 0.27) +
        `<rect x="${f(x)}" y="${f(at(0.72))}" width="${f(w)}" height="${f(h * 0.3)}" fill="${sun}"/>` +
        row(11, 0.76, 0.26, sun) +
        `<rect x="${f(x)}" y="${f(at(0.84))}" width="${f(w)}" height="${f(h * 0.2)}" fill="${relief}"/>` +
        row(9, 0.88, 0.36, relief) +
        row(7, 1.03, 0.46, dark)
      );
    }
  }
}
