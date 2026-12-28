import { drawIcon } from "./icons";
import { type Rect } from "./tone";

// Grafismos que dao densidade a arte sem disputar com o titulo.

const n = (value: number) => value.toFixed(1);

/**
 * Anel inclinado em volta da figura, mais grosso na frente. Sai em duas
 * metades: uma vai atras da figura e a outra passa por cima.
 */
export function drawOrbit(
  { cx, cy, rx, ry, tilt }: { cx: number; cy: number; rx: number; ry: number; tilt: number },
  color: string,
) {
  const half = (sweep: 0 | 1, thickness: number) => {
    const inner = `${n(rx - 1.5)} ${n(ry - thickness)}`;
    return `<path transform="rotate(${tilt} ${n(cx)} ${n(cy)})" d="M${n(cx - rx)} ${n(cy)}A${n(rx)} ${n(ry)} 0 0 ${sweep} ${n(cx + rx)} ${n(cy)}L${n(cx + rx - 1.5)} ${n(cy)}A${inner} 0 0 ${sweep === 1 ? 0 : 1} ${n(cx - rx + 1.5)} ${n(cy)}z" fill="${color}"/>`;
  };
  const lean = Math.sin((Math.abs(tilt) * Math.PI) / 180) * rx;
  const box: Rect = { x: cx - rx, y: cy - ry - lean, w: rx * 2, h: (ry + lean) * 2 };
  return { back: half(1, 2.4), front: half(0, 8), box };
}

/** Malha solta, como um pano ao vento: dobra tambem nas bordas. */
export function warpedGrid({ x, y, w, h }: Rect, color: string, step = 24, width = 1) {
  const cols = Math.round(w / step);
  const rows = Math.round(h / step);
  const [bendX, bendY] = [w * 0.055, h * 0.05];
  const at = (u: number, v: number) => {
    const px = x + bendX + u * (w - bendX * 2) + Math.sin(v * 5.4 + u * 1.7 + 0.6) * bendX;
    const py = y + bendY + v * (h - bendY * 2) + Math.sin(u * 6.6 + v * 2.2) * bendY;
    return `${n(px)} ${n(py)}`;
  };
  const line = (point: (t: number) => string) =>
    `M${Array.from({ length: 33 }, (_, i) => point(i / 32)).join("L")}`;
  let path = "";
  for (let i = 0; i <= cols; i += 1) path += line((t) => at(i / cols, t));
  for (let i = 0; i <= rows; i += 1) path += line((t) => at(t, i / rows));
  return `<path d="${path}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round"/>`;
}

/** Um icone de cada lado do eixo. */
export const drawPair = (
  id: Parameters<typeof drawIcon>[0],
  cx: number,
  cy: number,
  gap: number,
  r: number,
  color: string,
) => drawIcon(id, cx - gap, cy, r, color) + drawIcon(id, cx + gap, cy, r, color);
