import { mixColors } from "../customColor";
import { createRandom } from "../random";
import { stripedSun } from "../print/landscape";
import { coconutPalm, palmTones } from "../print/palms";
import { paintMask } from "../print/figures";
import { type Rect } from "../print/tone";
import { VEHICLES, type SceneId } from "./design";

type Tones = [string, string, string, string, string];
type Point = [number, number];

/** Largura pela altura dos arquivos da onda. */
const WAVE_RATIO = 1600 / 1075;

const f = (value: number) => value.toFixed(1);
const shape = (points: Point[], fill: string) =>
  `<path d="M${points.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}z" fill="${fill}"/>`;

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

/** Mandacaru: bracos que saem do tronco e sobem, com as costelas marcadas. */
function mandacaru(x: number, base: number, height: number, body: string, rib: string) {
  const w = height * 0.105;
  const y = (k: number) => f(base - height * k);
  const arms = [
    [-0.15, 0.3, 0.8],
    [0.16, 0.36, 0.92],
    [-0.29, 0.22, 0.6],
    [0.3, 0.27, 0.68],
  ];
  const lines =
    `M${f(x)} ${y(0)}V${y(1)}` +
    arms
      .map(([dx, from, to]) => {
        const end = x + dx * height;
        const turn = height * 0.09;
        return `M${f(x)} ${y(from)}H${f(end - Math.sign(dx) * turn)}Q${f(end)} ${y(from)} ${f(end)} ${f(base - height * from - turn)}V${y(to)}`;
      })
      .join("");
  const stroke = (color: string, width: number, shift = 0) =>
    `<path d="${lines}" transform="translate(${f(shift)},0)" stroke="${color}" stroke-width="${f(width)}"/>`;
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${stroke(body, w)}${stroke(rib, w * 0.13, -w * 0.22)}${stroke(rib, w * 0.13, w * 0.16)}</g>`;
}

/** Chapada: topo reto, paredao riscado e saia de pedra na base. */
function mesa(
  [x0, x1]: Point,
  top: number,
  base: number,
  [light, lit, shade]: [string, string, string],
  random: () => number,
) {
  const w = x1 - x0;
  const h = base - top;
  const at = (u: number, v: number): Point => [x0 + u * w, top + v * h];
  const split = 0.6;
  let cuts = "";
  for (let i = 0; i < 15; i += 1) {
    const u = 0.1 + (i / 15) * 0.8;
    const v = 0.1 + random() * 0.12;
    const [cx, cy] = at(u, v);
    const drop = h * (0.2 + random() * 0.32);
    cuts += u < split ? `M${f(cx)} ${f(cy)}l${f(w * 0.02)} 0l${f(-w * 0.012)} ${f(drop)}z` : "";
  }
  return (
    shape([at(0.08, 0), at(0.9, 0), at(0.92, 0.5), at(1.12, 1), at(-0.14, 1), at(0.06, 0.52)], lit) +
    shape([at(split, 0), at(0.9, 0), at(0.92, 0.5), at(1.12, 1), at(split + 0.1, 1), at(split - 0.03, 0.56), at(split + 0.05, 0.3)], shade) +
    `<path d="${cuts}" fill="${shade}"/>` +
    shape([at(0.08, 0), at(0.9, 0), at(0.905, 0.07), at(0.075, 0.07)], light)
  );
}

/** Sertao: chapadas no fundo, chao riscado e mandacarus na frente. */
function desert(box: Rect, [light, warm, sun, relief, dark]: Tones, random: () => number) {
  const { x, y, w, h } = box;
  const at = (k: number) => y + h * k;
  const ground = Array.from({ length: 16 }, (_, i) => {
    const t = i / 16;
    const from = x + random() * w * 0.8;
    return `M${f(from)} ${f(at(0.715 + t * 0.13))}h${f(w * (0.06 + random() * 0.2))}`;
  }).join("");
  const faces: [string, string, string] = [light, relief, dark];
  const far = mixColors(warm, relief, 0.5);
  return (
    mesa([x + w * 0.36, x + w * 0.62], at(0.58), at(0.7), [far, far, mixColors(far, relief, 0.5)], random) +
    mesa([x - w * 0.12, x + w * 0.26], at(0.49), at(0.7), faces, random) +
    mesa([x + w * 0.66, x + w * 1.06], at(0.4), at(0.7), faces, random) +
    `<rect x="${f(x)}" y="${f(at(0.695))}" width="${f(w)}" height="${f(h * 0.33)}" fill="${sun}"/>` +
    `<path d="${ground}" fill="none" stroke="${relief}" stroke-width="1.8" stroke-linecap="round"/>` +
    `<path d="M${f(x)} ${f(at(0.86))}Q${f(x + w * 0.4)} ${f(at(0.79))} ${f(x + w)} ${f(at(0.87))}V${f(at(1.02))}H${f(x)}z" fill="${dark}"/>` +
    mandacaru(x + w * 0.31, at(0.835), h * 0.42, dark, relief) +
    mandacaru(x + w * 0.78, at(0.85), h * 0.22, dark, relief)
  );
}

/** Estrada em curva ate a serra, com os postes acompanhando. */
function road(box: Rect, [light, warm, sun, relief, dark]: Tones, random: () => number) {
  const { x, y, w, h } = box;
  const at = (k: number) => y + h * k;
  const horizon = 0.63;
  // `t` vai do horizonte (0) ate a borda de baixo (1).
  const level = (t: number) => at(horizon + t ** 1.7 * (1.03 - horizon));
  const middle = (t: number) => x + w * (0.5 + 0.17 * Math.sin(t * Math.PI * 1.75) * (0.25 + t * 0.75));
  const half = (t: number) => w * (0.008 + 0.27 * t ** 1.9);
  const strip = (from: number, to: number, offset: number, width: number): Point[] => {
    const steps = 26;
    const side = (sign: number) =>
      Array.from({ length: steps + 1 }, (_, i): Point => {
        const t = from + ((to - from) * i) / steps;
        return [middle(t) + half(t) * (offset + sign * width), level(t)];
      });
    return [...side(-1), ...side(1).reverse()];
  };
  const dashes = Array.from({ length: 9 }, (_, i) => {
    const t = 0.22 + i * 0.09;
    return shape(strip(t, t + 0.05, 0, 0.045), light);
  }).join("");
  const field = Array.from({ length: 20 }, (_, i) => {
    const t = 0.12 + (i / 20) * 0.85;
    return `M${f(x + random() * w * 0.9)} ${f(level(t))}h${f(w * (0.04 + t * 0.16))}`;
  }).join("");
  const tops: Point[] = [];
  const posts = [0.14, 0.32, 0.54, 0.8]
    .map((t) => {
      const px = x + w * (0.57 + t * 0.4);
      const size = h * (0.04 + t * 0.34);
      const arm = size * 0.13;
      tops.push([px, level(t) - size * 0.94]);
      return `<path d="M${f(px)} ${f(level(t))}v${f(-size)}M${f(px - arm)} ${f(level(t) - size * 0.92)}h${f(arm * 2)}" stroke-width="${f(0.9 + t * 3)}"/>`;
    })
    .join("");
  const wire = tops
    .slice(1)
    .map(([bx, by], i) => {
      const [ax, ay] = tops[i];
      return `M${f(ax)} ${f(ay)}Q${f((ax + bx) / 2)} ${f((ay + by) / 2 + (bx - ax) * 0.2 + 3)} ${f(bx)} ${f(by)}`;
    })
    .join("");
  const bare = (body: string): [string, string, string] => [body, body, dark];
  const base = at(horizon + 0.01);
  return (
    shape(range(box, base, h * 0.17, 5, random), mixColors(warm, relief, 0.45)) +
    peak([x + w * 0.16, at(0.42)], base, w * 0.34, bare(relief), random) +
    peak([x + w * 0.88, at(0.38)], base, w * 0.38, bare(relief), random) +
    `<rect x="${f(x)}" y="${f(at(horizon))}" width="${f(w)}" height="${f(h * 0.4)}" fill="${sun}"/>` +
    `<path d="${field}" fill="none" stroke="${relief}" stroke-width="1.8" stroke-linecap="round"/>` +
    shape(strip(0, 1, 0, 1.12), light) +
    shape(strip(0, 1, 0, 1), dark) +
    dashes +
    `<g fill="none" stroke="${dark}" stroke-linecap="round">${posts}<path d="${wire}" stroke-width="1.1"/></g>`
  );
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

/** Carro parado em `floor`, com `width` de largura. */
export function drawVehicle(
  scene: SceneId,
  cx: number,
  floor: number,
  width: number,
  tones: Tones,
  id: string,
) {
  const vehicle = VEHICLES[scene];
  if (!vehicle) return null;
  const h = width / vehicle.ratio;
  const rect = { x: cx - width / 2, y: floor - h, w: width, h };
  return {
    rect,
    markup:
      paintMask(`${id}-shape`, vehicle.shape, rect, "#17110f") +
      paintMask(`${id}-light`, vehicle.light, rect, tones[0]),
  };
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
  const car = drawVehicle(
    scene,
    box.x + box.w / 2,
    box.y + box.h * (box.h > box.w * 1.1 ? 0.8 : 0.84),
    box.w * 0.86,
    tones,
    `${id}car`,
  );
  return (
    drawFlatScene(scene, box, tones, seed, id, pitch) +
    dotShade(box, tones[4], 0.8, 1.04, pitch) +
    (car?.markup ?? "")
  );
}

/** Pico talhado como xilogravura: duas faces, neve recortada e riscos. */
function peak(
  [px, py]: Point,
  base: number,
  half: number,
  [light, lit, shade]: [string, string, string],
  random: () => number,
) {
  const height = base - py;
  const at = (u: number, v: number): Point => [px + u * half, py + v * height];
  const spine = [at(0, 0), at(0.07, 0.16), at(-0.03, 0.3), at(0.1, 0.5), at(0.03, 0.7), at(0.16, 1)];
  const left = [at(-1, 1), at(-0.72, 0.76), at(-0.6, 0.6), at(-0.36, 0.4), at(-0.26, 0.24)];
  const right = [at(0.22, 0.2), at(0.36, 0.42), at(0.58, 0.58), at(0.74, 0.8), at(1, 1)];
  // Riscos que descem a encosta e afinam, claros na sombra e escuros na luz.
  const cuts = (side: 1 | -1) => {
    let path = "";
    for (let i = 0; i < 13; i += 1) {
      const v = 0.3 + (i / 13) * 0.62;
      const u = side > 0 ? 0.12 + random() * v * 0.42 : -0.06 - random() * v * 0.5;
      const [sx, sy] = at(u, v);
      const length = height * (0.1 + random() * 0.16);
      path += `M${f(sx)} ${f(sy)}l${f(side * length * 0.62)} ${f(length)}l${f(-side * length * 0.42 - half * 0.018)} ${f(-length * 0.62)}z`;
    }
    return path;
  };
  const snow = [
    at(0, 0), at(0.22, 0.2), at(0.3, 0.33), at(0.2, 0.29), at(0.17, 0.42), at(0.09, 0.3),
    at(0.02, 0.46), at(-0.07, 0.3), at(-0.14, 0.41), at(-0.19, 0.29), at(-0.3, 0.33), at(-0.26, 0.24),
  ];
  return (
    shape([...spine, ...left], lit) +
    shape([...spine].concat([...right].reverse()), shade) +
    `<path d="${cuts(-1)}" fill="${shade}"/><path d="${cuts(1)}" fill="${lit}"/>` +
    shape(snow, light) +
    shape([at(0, 0), at(0.22, 0.2), at(0.3, 0.33), at(0.2, 0.29), at(0.16, 0.36), at(0.07, 0.16)], mixColors(light, lit, 0.45))
  );
}

/** Serra com lago: picos, mata nas duas margens e o reflexo na agua. */
function mountains(box: Rect, [light, warm, , relief, dark]: Tones, random: () => number) {
  const { x, y, w, h } = box;
  const at = (k: number) => y + h * k;
  const cx = x + w / 2;
  const shore = at(0.72);
  const row = (count: number, base: number, size: number, fill: string, grow: (u: number) => number) =>
    Array.from({ length: count }, (_, i) => {
      const u = (i + 0.5 + (random() - 0.5) * 0.5) / count;
      return pine(x + w * u, base, h * size * grow(u) * (0.85 + random() * 0.3), fill);
    }).join("");
  const far = mixColors(warm, relief, 0.45);
  const water = Array.from({ length: 13 }, (_, i) => {
    const t = i / 13;
    const half = w * (0.1 + random() * 0.2);
    const mid = cx + (random() - 0.5) * w * 0.4;
    return `<path d="M${f(mid - half)} ${f(shore + h * (0.02 + t * 0.26))}h${f(half * 2)}" stroke="${i % 3 === 0 ? relief : light}" stroke-width="${f(1.2 + t * 1.4)}" stroke-linecap="round"/>`;
  }).join("");
  return (
    shape(range(box, shore, h * 0.3, 5, random), far) +
    peak([cx + w * 0.33, at(0.42)], shore, w * 0.34, [light, mixColors(relief, warm, 0.25), relief], random) +
    peak([cx - w * 0.38, at(0.46)], shore, w * 0.32, [light, mixColors(relief, warm, 0.25), relief], random) +
    peak([cx - w * 0.04, at(0.2)], shore, w * 0.44, [light, relief, dark], random) +
    `<rect x="${f(x)}" y="${f(shore)}" width="${f(w)}" height="${f(h * 0.32)}" fill="${mixColors(relief, light, 0.35)}"/>${water}` +
    row(26, shore + h * 0.015, 0.1, dark, () => 1) +
    // Arvores altas nas bordas emolduram o lago.
    row(13, at(1.03), 0.36, dark, (u) => 0.32 + Math.abs(u * 2 - 1) ** 1.6 * 0.95)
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
      // A Grande Onda, de Hokusai, nas tintas da paleta: a crista fica no meio.
      const height = h * 0.9;
      const width = Math.max(height * WAVE_RATIO, w * 1.12);
      const rect = { x: cx - width * 0.49, y: at(1) - width / WAVE_RATIO + h * 0.02, w: width, h: width / WAVE_RATIO };
      return (
        sky +
        disc(0.17, 0.42, 0.27) +
        paintMask(`${id}wave-shape`, "/figures/wave-shape.webp", rect, light) +
        paintMask(`${id}wave-mid`, "/figures/wave-mid.webp", rect, relief) +
        paintMask(`${id}wave-dark`, "/figures/wave-dark.webp", rect, dark)
      );
    }
    case "muscle":
    case "beetle":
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
        coconutPalm(x + w * 0.24, at(0.9), h * 0.6, w * 0.1, palmTones(relief, dark, dark), random) +
        coconutPalm(x + w * 0.8, at(0.88), h * 0.42, -w * 0.07, palmTones(relief, dark, dark), random)
      );
    case "mountains":
      return sky + disc(0.21, 0.27, 0.19) + mountains(box, tones, random);
    case "desert":
      return sky + disc(-0.02, 0.4, 0.26) + desert(box, tones, random);
    case "road":
      return sky + disc(0.02, 0.42, 0.27) + road(box, tones, random);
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
