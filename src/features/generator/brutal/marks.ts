import { micro } from "./type";

// Vocabulario grafico do estilo: codigos, sinais e tramas de apoio.

const f = (value: number) => value.toFixed(1);

export const block = (x: number, y: number, w: number, h: number, fill: string) =>
  `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}"/>`;

export const frame = (
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  width = 1.5,
) =>
  `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="none" stroke="${color}" stroke-width="${width}"/>`;

export const rule = (
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width = 1.5,
) =>
  `<path d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}" stroke="${color}" stroke-width="${width}" fill="none"/>`;

export function barcode(
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  code: string,
) {
  const modules: number[] = [];
  [...`${code}7351${code}`].forEach((char) => {
    const value = char.charCodeAt(0);
    modules.push(1 + (value % 3), 1 + ((value >> 1) % 2), 1 + ((value >> 2) % 3), 1);
  });
  const total = modules.reduce((sum, value) => sum + value, 0);
  const unit = w / total;
  let cursor = x;
  let path = "";
  modules.forEach((size, i) => {
    if (i % 2 === 0) path += `M${f(cursor)} ${f(y)}h${(size * unit).toFixed(2)}v${f(h)}h-${(size * unit).toFixed(2)}z`;
    cursor += size * unit;
  });
  return `<path d="${path}" fill="${color}"/>`;
}

export function hazard(
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  step = 14,
) {
  let path = "";
  for (let left = x - h; left < x + w; left += step) {
    const half = step / 2;
    const cut = (px: number, py: number) => {
      const cx = Math.max(x, Math.min(x + w, px));
      return `${f(cx)} ${f(py + 0)}`;
    };
    // Recorta as pontas para a faixa terminar reta.
    const points: [number, number][] = [
      [left, y + h],
      [left + h, y],
      [left + h + half, y],
      [left + half, y + h],
    ];
    const clipped = clipX(points, x, x + w);
    if (clipped.length > 2) {
      path += `M${clipped.map(([px, py]) => cut(px, py)).join("L")}z`;
    }
  }
  return `<path d="${path}" fill="${color}"/>`;
}

function clipX(points: [number, number][], min: number, max: number) {
  const pass = (
    input: [number, number][],
    inside: (px: number) => boolean,
    edge: number,
  ) => {
    const output: [number, number][] = [];
    input.forEach((current, i) => {
      const previous = input[(i + input.length - 1) % input.length];
      const crosses = inside(current[0]) !== inside(previous[0]);
      if (crosses) {
        const t = (edge - previous[0]) / (current[0] - previous[0]);
        output.push([edge, previous[1] + t * (current[1] - previous[1])]);
      }
      if (inside(current[0])) output.push(current);
    });
    return output;
  };
  const left = pass(points, (px) => px >= min, min);
  return pass(left, (px) => px <= max, max);
}

export function checker(
  x: number,
  y: number,
  cols: number,
  rows: number,
  size: number,
  color: string,
) {
  let path = "";
  for (let r = 0; r < rows; r += 1) {
    for (let c = r % 2; c < cols; c += 2) {
      path += `M${f(x + c * size)} ${f(y + r * size)}h${f(size)}v${f(size)}h-${f(size)}z`;
    }
  }
  return `<path d="${path}" fill="${color}"/>`;
}

export function burst(
  cx: number,
  cy: number,
  radius: number,
  color: string,
  points = 12,
  inner = 0.55,
) {
  const path = Array.from({ length: points * 2 }, (_, i) => {
    const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? radius : radius * inner;
    return `${f(cx + r * Math.cos(angle))} ${f(cy + r * Math.sin(angle))}`;
  }).join("L");
  return `<path d="M${path}z" fill="${color}"/>`;
}

export function globe(cx: number, cy: number, r: number, color: string, width = 1.4) {
  const lines = [0.38, 0.8]
    .map((k) => `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(r * k)}" ry="${f(r)}"/>`)
    .join("");
  const rows = [-0.5, 0, 0.5]
    .map((k) => {
      const half = r * Math.sqrt(1 - k * k);
      return `<path d="M${f(cx - half)} ${f(cy + k * r)}H${f(cx + half)}"/>`;
    })
    .join("");
  return `<g fill="none" stroke="${color}" stroke-width="${width}"><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}"/>${lines}${rows}<path d="M${f(cx)} ${f(cy - r)}V${f(cy + r)}"/></g>`;
}

export function target(cx: number, cy: number, r: number, color: string, width = 1.4) {
  return `<g fill="none" stroke="${color}" stroke-width="${width}"><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.62)}"/><path d="M${f(cx - r)} ${f(cy)}H${f(cx + r)}M${f(cx)} ${f(cy - r)}V${f(cy + r)}"/></g>`;
}

export function arrow(x: number, y: number, size: number, color: string) {
  const s = size;
  // Seta diagonal chapada, apontando para baixo e para a direita.
  return `<path d="M${f(x)} ${f(y)}L${f(x + s * 0.62)} ${f(y + s * 0.62)}V${f(y + s * 0.2)}H${f(x + s)}V${f(y + s)}H${f(x + s * 0.2)}V${f(y + s * 0.76)}H${f(x + s * 0.48)}L${f(x - s * 0.0)} ${f(y + s * 0.24)}z" fill="${color}"/>`;
}

export function plusRow(x: number, y: number, count: number, gap: number, color: string) {
  let path = "";
  for (let i = 0; i < count; i += 1) {
    const cx = x + i * gap;
    path += `M${f(cx - 3)} ${f(y)}h6M${f(cx)} ${f(y - 3)}v6`;
  }
  return `<path d="${path}" stroke="${color}" stroke-width="1.6" fill="none"/>`;
}

export function tag(
  text: string,
  x: number,
  y: number,
  size: number,
  bg: string,
  ink: string,
) {
  const width = text.length * size * 0.612 + size * 1.2;
  return (
    block(x, y, width, size * 1.7, bg) +
    micro(text, x + size * 0.6, y + size * 1.2, size, ink)
  );
}
