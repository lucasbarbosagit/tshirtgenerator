import { type SigilId } from "./design";

type Point = [number, number];
const f = (value: number) => value.toFixed(1);
const on = (cx: number, cy: number, r: number, angle: number): Point => [
  cx + Math.cos(angle) * r,
  cy + Math.sin(angle) * r,
];
const poly = (points: Point[]) =>
  `M${points.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}z`;

/** Estrela de uma linha so, com aro duplo e pontas para fora. */
function star(
  cx: number,
  cy: number,
  r: number,
  points: number,
  jump: number,
  color: string,
) {
  // Ponta para baixo, como nos emblemas do genero.
  const start = Math.PI / 2;
  const order = Array.from({ length: points }, (_, i) => (i * jump) % points);
  const line = (radius: number) =>
    poly(order.map((i) => on(cx, cy, radius, start + (i / points) * Math.PI * 2)));
  return (
    `<g fill="none" stroke="${color}" stroke-linejoin="miter" stroke-miterlimit="8">` +
    `<path d="${line(r * 1.12)}" stroke-width="3"/><path d="${line(r * 0.98)}" stroke-width="1.1"/>` +
    `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.86)}" stroke-width="2.6"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.81)}" stroke-width="1"/></g>`
  );
}

function crescent(cx: number, cy: number, r: number, phase: number, color: string) {
  // phase de -1 a 1: lado e espessura da parte iluminada.
  if (phase === 0) {
    return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${color}"/>`;
  }
  const side = Math.sign(phase);
  const inner = r * Math.abs(phase);
  return `<path d="M${f(cx)} ${f(cy - r)}A${f(r)} ${f(r)} 0 0 ${side > 0 ? 1 : 0} ${f(cx)} ${f(cy + r)}A${f(inner)} ${f(r)} 0 0 ${side > 0 ? 0 : 1} ${f(cx)} ${f(cy - r)}z" fill="${color}"/>`;
}

function moons(cx: number, cy: number, r: number, color: string) {
  const phases = [-0.86, -0.5, -0.12, 0, 0.12, 0.5, 0.86];
  const arc = phases
    .map((phase, i) => {
      const angle = -Math.PI / 2 + (i - 3) * 0.44;
      const [x, y] = on(cx, cy, r * 1.02, angle);
      return crescent(x, y, i === 3 ? r * 0.125 : r * 0.1, phase, color);
    })
    .join("");
  return `${arc}<path d="M${f(cx - r * 0.98)} ${f(cy + r * 0.34)}A${f(r)} ${f(r)} 0 0 0 ${f(cx + r * 0.98)} ${f(cy + r * 0.34)}" fill="none" stroke="${color}" stroke-width="2"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.86)}" fill="none" stroke="${color}" stroke-width="1.2"/>`;
}

function halo(cx: number, cy: number, r: number, color: string) {
  const count = 44;
  const rays = Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    const reach = r * (i % 4 === 0 ? 1.16 : i % 2 === 0 ? 1.02 : 0.92);
    const half = 0.032;
    return poly([
      on(cx, cy, r * 0.74, angle - half),
      on(cx, cy, reach, angle),
      on(cx, cy, r * 0.74, angle + half),
    ]);
  }).join("");
  return `<path d="${rays}" fill="${color}"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.7)}" fill="none" stroke="${color}" stroke-width="2.4"/>`;
}

export function drawSigil(
  id: SigilId,
  cx: number,
  cy: number,
  r: number,
  color: string,
) {
  switch (id) {
    case "star5":
      return star(cx, cy, r, 5, 2, color);
    case "star7":
      return star(cx, cy, r, 7, 3, color);
    case "moon":
      return moons(cx, cy, r, color);
    case "halo":
      return halo(cx, cy, r, color);
    case "none":
      return "";
  }
}

/** Par de asas de morcego atras do assunto. */
export function drawWings(
  cx: number,
  cy: number,
  span: number,
  fill: string,
  line: string,
) {
  const wing = (side: 1 | -1) => {
    const p = (x: number, y: number): Point => [
      cx + side * x * span,
      cy + y * span,
    ];
    const at = ([x, y]: Point) => `${f(x)} ${f(y)}`;
    const root = p(0.12, 0.06);
    const wrist = p(0.5, -0.44);
    const tips = [p(1, -0.16), p(0.84, 0.2), p(0.58, 0.38), p(0.3, 0.42)];
    // Membrana: arcos cavados entre as pontas dos dedos.
    let edge = `M${at(root)}Q${at(p(0.22, -0.3))} ${at(wrist)}L${at(p(0.52, -0.56))}L${at(p(0.57, -0.43))}Q${at(p(0.84, -0.42))} ${at(tips[0])}`;
    tips.slice(1).forEach((tip, i) => {
      const from = tips[i];
      const mid: Point = [
        (from[0] + tip[0]) / 2 + (wrist[0] - (from[0] + tip[0]) / 2) * 0.36,
        (from[1] + tip[1]) / 2 + (wrist[1] - (from[1] + tip[1]) / 2) * 0.36,
      ];
      edge += `Q${at(mid)} ${at(tip)}`;
    });
    edge += `Q${at(p(0.24, 0.2))} ${at(root)}z`;
    const bones = tips
      .map((tip) => {
        const bend: Point = [
          (wrist[0] + tip[0]) / 2 + side * span * 0.05,
          (wrist[1] + tip[1]) / 2 - span * 0.03,
        ];
        return `M${at(wrist)}Q${at(bend)} ${at(tip)}`;
      })
      .join("");
    return `<path d="${edge}" fill="${fill}" stroke="${line}" stroke-width="2.4" stroke-linejoin="round"/><path d="${bones}M${at(root)}Q${at(p(0.22, -0.3))} ${at(wrist)}" fill="none" stroke="${line}" stroke-width="1.8" stroke-linecap="round"/>`;
  };
  return wing(1) + wing(-1);
}

/** Ankh do mesmo tamanho da cruz pequena, para os temas egipcios. */
export function smallAnkh(cx: number, cy: number, size: number, color: string) {
  const w = size * 0.11;
  const top = cy - size / 2;
  const arm = top + size * 0.5;
  return `<g fill="${color}"><path d="M${f(cx)} ${f(arm + w)}C${f(cx - size * 0.44)} ${f(top + size * 0.2)} ${f(cx - size * 0.26)} ${f(top - w)} ${f(cx)} ${f(top - w)}S${f(cx + size * 0.44)} ${f(top + size * 0.2)} ${f(cx)} ${f(arm + w)}zM${f(cx)} ${f(arm - w * 0.9)}C${f(cx + size * 0.2)} ${f(top + size * 0.24)} ${f(cx + size * 0.13)} ${f(top + w)} ${f(cx)} ${f(top + w)}S${f(cx - size * 0.2)} ${f(top + size * 0.24)} ${f(cx)} ${f(arm - w * 0.9)}z" fill-rule="evenodd"/><path d="M${f(cx - size * 0.32)} ${f(arm)}h${f(size * 0.64)}v${f(w * 2)}h${f(-size * 0.64)}zM${f(cx - w)} ${f(arm)}h${f(w * 2)}V${f(top + size * 1.08)}h${f(-w * 2)}z"/></g>`;
}

export function smallCross(cx: number, cy: number, size: number, color: string) {
  const w = size * 0.11;
  const top = cy - size / 2;
  const arm = top + size * 0.26;
  return `<path d="M${f(cx - w)} ${f(top)}h${f(w * 2)}V${f(arm)}h${f(size * 0.2)}v${f(w * 2)}h${f(-size * 0.2)}V${f(top + size)}h${f(-w * 2)}V${f(arm + w * 2)}h${f(-size * 0.2)}v${f(-w * 2)}h${f(size * 0.2)}z" fill="${color}"/>`;
}
