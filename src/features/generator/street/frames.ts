import { type Rect } from "../print/tone";

/** Molduras atras da figura, na composicao Emblema. */
export const STREET_FRAMES = [
  { id: "gothic", label: "Arco gótico" },
  { id: "rays", label: "Raios" },
  { id: "rose", label: "Rosácea" },
  { id: "none", label: "Nenhuma" },
] as const;
export type StreetFrame = (typeof STREET_FRAMES)[number]["id"];

const n = (value: number) => value.toFixed(1);

const circle = (x: number, y: number, r: number, width: number) =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" stroke-width="${width}"/>`;

/** Trevo de `petals` folhas, o recorte tipico das janelas goticas. */
function foil(x: number, y: number, r: number, petals: number) {
  const reach = r * 0.5;
  const points = Array.from({ length: petals }, (_, i) => {
    const angle = ((i - 0.5) * 2 * Math.PI) / petals - Math.PI / 2;
    return `${n(x + Math.cos(angle) * reach)} ${n(y + Math.sin(angle) * reach)}`;
  });
  const arc = r * 0.46;
  return `<path stroke-width="1.5" d="M${points[0]}${[...points.slice(1), points[0]]
    .map((point) => `A${n(arc)} ${n(arc)} 0 0 1 ${point}`)
    .join("")}Z"/>`;
}

/** Janela em ogiva: dois arcos que se encontram no alto, sobre colunas. */
function gothic({ x, y, w, h }: Rect) {
  const middle = x + w / 2;
  const spring = y + w * 0.6;
  const bottom = y + h;
  const ogive = (inset: number) => {
    const left = x + inset;
    const right = x + w - inset;
    const top = y + inset * 1.5;
    const rise = spring - top;
    const half = (right - left) / 2;
    // Raio do arco que sai na vertical da coluna e chega ao vertice.
    const r = (half ** 2 + rise ** 2) / (2 * half);
    return `M${n(left)} ${n(bottom)}V${n(spring)}A${n(r)} ${n(r)} 0 0 1 ${n(middle)} ${n(top)}A${n(r)} ${n(r)} 0 0 1 ${n(right)} ${n(spring)}V${n(bottom)}`;
  };
  const arches = [
    [0, 3],
    [6, 1.2],
    [17, 1.2],
    [21, 2.2],
  ]
    .map(([inset, width]) => `<path d="${ogive(inset)}" stroke-width="${width}"/>`)
    .join("");
  const capitals = [x - 3, x + w - 24]
    .map(
      (left) =>
        `<path stroke-width="2" d="M${n(left)} ${n(spring)}h27M${n(left + 2)} ${n(spring + 5)}h23M${n(left + 4)} ${n(spring + 10)}h19"/>`,
    )
    .join("");
  // Rendilhado no vao do arco e nos cantos de fora.
  const eye = y + w * 0.24;
  const tracery =
    circle(middle, eye, w * 0.085, 2) +
    foil(middle, eye, w * 0.075, 4) +
    [-1, 1]
      .map(
        (side) =>
          circle(middle + side * w * 0.21, eye + w * 0.115, w * 0.065, 1.6) +
          foil(middle + side * w * 0.21, eye + w * 0.115, w * 0.056, 3) +
          circle(middle + side * w * 0.4, y + w * 0.09, w * 0.065, 1.6) +
          foil(middle + side * w * 0.4, y + w * 0.09, w * 0.056, 4),
      )
      .join("");
  return arches + capitals + tracery;
}

/** Raios de comprimentos alternados saindo de tras da figura. */
function rays({ x, y, w, h }: Rect) {
  const cx = x + w / 2;
  const cy = y + h * 0.42;
  const count = 72;
  return Array.from({ length: count }, (_, i) => {
    const angle = (i * 2 * Math.PI) / count;
    const reach = [1, 0.7, 0.86, 0.7][i % 4];
    const end = Math.min(w, h) * 0.52 * reach;
    const start = Math.min(w, h) * 0.16;
    const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
    return `<path stroke-width="${i % 4 === 0 ? 2.2 : 1.2}" d="M${n(cx + dx * start)} ${n(cy + dy * start)}L${n(cx + dx * end)} ${n(cy + dy * end)}"/>`;
  }).join("");
}

/** Janela redonda de catedral. */
function rose({ x, y, w, h }: Rect) {
  const cx = x + w / 2;
  const r = Math.min(w, h) / 2;
  const cy = y + r;
  const petals = 16;
  const spokes = Array.from({ length: petals }, (_, i) => {
    const angle = ((i + 0.5) * 2 * Math.PI) / petals;
    const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
    const next = (i * 2 * Math.PI) / petals;
    const at = r * 0.8;
    return (
      `<path stroke-width="1.5" d="M${n(cx + dx * r * 0.3)} ${n(cy + dy * r * 0.3)}L${n(cx + dx * r * 0.74)} ${n(cy + dy * r * 0.74)}"/>` +
      circle(cx + Math.cos(next) * at, cy + Math.sin(next) * at, r * 0.115, 1.5)
    );
  }).join("");
  return (
    circle(cx, cy, r - 1.5, 3) +
    circle(cx, cy, r * 0.94, 1.2) +
    circle(cx, cy, r * 0.3, 2) +
    spokes
  );
}

const DRAW = { gothic, rays, rose };

export function drawFrame(id: StreetFrame, rect: Rect, color: string) {
  if (id === "none") return "";
  return `<g fill="none" stroke="${color}" stroke-linecap="round">${DRAW[id](rect)}</g>`;
}
