import { palm } from "../print/landscape";

const f = (value: number) => value.toFixed(1);

export interface DrawingInks {
  hot: string;
  cool: string;
  shade: string;
}

/** Pincelada reta com a ponta desfiada. */
export function brushStroke(
  x: number,
  y: number,
  length: number,
  height: number,
  color: string,
  random: () => number,
) {
  const hairs = 9;
  let edge = "";
  for (let i = 0; i <= hairs * 2; i += 1) {
    const reach = i % 2 === 0 ? 0.88 + random() * 0.12 : 0.74 + random() * 0.1;
    edge += `L${f(x + length * reach)} ${f(y + (height * i) / (hairs * 2))}`;
  }
  let start = "";
  for (let i = 5; i >= 0; i -= 1) {
    start += `L${f(x + random() * length * 0.035)} ${f(y + (height * i) / 5)}`;
  }
  return `<path d="M${f(x)} ${f(y)}${edge}${start}z" fill="${color}"/>`;
}

export function zigzag(
  x: number,
  y: number,
  size: number,
  turn: number,
  color: string,
) {
  const points = Array.from(
    { length: 6 },
    (_, i) => `${f(i * size * 0.42)} ${f(i % 2 === 0 ? 0 : size * 0.6)}`,
  );
  return `<path d="M${points.join("L")}" transform="translate(${f(x)},${f(y)}) rotate(${turn})" fill="none" stroke="${color}" stroke-width="${f(size * 0.2)}" stroke-linejoin="miter"/>`;
}

export function shard(
  x: number,
  y: number,
  size: number,
  turn: number,
  color: string,
) {
  return `<path d="M0 ${f(-size)}L${f(size * 0.9)} ${f(size * 0.7)}L${f(-size * 0.8)} ${f(size * 0.4)}z" transform="translate(${f(x)},${f(y)}) rotate(${turn})" fill="${color}"/>`;
}

/** Faixas em que o chao termina: afinam para baixo, como os cortes do sol. */
const FLOOR_BANDS = [
  [0, 7],
  [11, 5.4],
  [20, 3.8],
  [27.4, 2.2],
] as const;

/**
 * Chao em perspectiva, com o reflexo do sol. Em vez de acabar em uma borda
 * reta, ele se desfaz em faixas abaixo de `bottom`.
 */
export function gridFloor(
  { left, right, top, bottom }: { left: number; right: number; top: number; bottom: number },
  { cool, shade }: DrawingInks,
  sun: string,
) {
  const middle = (left + right) / 2;
  const end = bottom + 30;
  const height = end - top;
  let lines = "";
  for (let i = -14; i <= 14; i += 1) {
    const near = middle + i * (right - left) * 0.17;
    const far = middle + i * (right - left) * 0.05;
    lines += `M${f(far)} ${f(top)}L${f(near)} ${f(end)}`;
  }
  let rows = "";
  for (let i = 1; i <= 8; i += 1) {
    const y = top + height * (i / 8) ** 2;
    rows += `<path d="M${f(left)} ${f(y)}H${f(right)}" stroke="${cool}" stroke-width="${f(0.9 + i * 0.2)}"/>`;
  }
  // Reflexo: riscos que se espacam e estreitam conforme chegam perto.
  const glare = [92, 118, 84, 104, 66, 80, 46]
    .map((half, i) => {
      const y = top + 4 + i * 5.4 + i * i * 0.9;
      return `<rect x="${f(middle - half)}" y="${f(y)}" width="${half * 2}" height="${f(2 + i * 0.22)}" rx="1.2" fill="${sun}"/>`;
    })
    .join("");
  const bands = FLOOR_BANDS.map(([y, h], i) => {
    const inset = i * 13;
    return `<rect x="${f(left + inset)}" y="${f(bottom + y)}" width="${f(right - left - inset * 2)}" height="${h}"/>`;
  }).join("");
  const area = `<rect x="${left}" y="${f(top)}" width="${right - left}" height="${f(bottom - top - 4)}"/>${bands}`;
  return (
    `<defs><clipPath id="e80Floor">${area}</clipPath></defs>` +
    `<g clip-path="url(#e80Floor)"><rect x="${left}" y="${f(top)}" width="${right - left}" height="${f(height)}" fill="${shade}"/>${glare}` +
    `<path d="${lines}" fill="none" stroke="${cool}" stroke-width="1.5"/>${rows}</g>` +
    `<path d="M${f(left)} ${f(top)}H${f(right)}" stroke="${cool}" stroke-width="2.4"/>`
  );
}

/** Esportivo em cunha, visto de tras. */
export function car(y: number, { hot, cool, shade }: DrawingInks) {
  const line = `stroke="${cool}" stroke-width="2.4" stroke-linejoin="round"`;
  const slats = [0, 1, 2, 3]
    .map((i) => `M${f(-37 - i * 4.6)} ${f(-45 + i * 6.4)}H${f(37 + i * 4.6)}`)
    .join("");
  const lights = [-1, 1]
    .map((side) =>
      [0, 1, 2]
        .map(
          (i) =>
            `<rect x="${f(side > 0 ? 24 : -70)}" y="${f(-13 + i * 4.8)}" width="46" height="3.2" fill="${hot}"/>`,
        )
        .join(""),
    )
    .join("");
  return (
    `<g transform="translate(200,${f(y + 6)}) scale(1.12)">` +
    `<path d="M-76 8h27v24q0 4-4 4h-19q-4 0-4-4zM76 8H49v24q0 4 4 4h19q4 0 4-4z" fill="${shade}" ${line}/>` +
    `<path d="M-35 -52H35L60 -20H-60z" fill="${shade}" ${line}/><path d="${slats}" stroke="${cool}" stroke-width="2"/>` +
    `<path d="M-60 -20H60Q78 -18 82 -4V16Q82 22 74 22H-74Q-82 22 -82 16V-4Q-78 -18 -60 -20z" fill="${shade}" ${line}/>` +
    `<path d="M-84 -36H84L80 -28H-80z" fill="${shade}" ${line}/><path d="M-58 -28V-20M58 -28V-20" stroke="${cool}" stroke-width="4"/>` +
    lights +
    `<rect x="-17" y="-11" width="34" height="13" rx="1.5" fill="${cool}"/><path d="M-70 11H70" stroke="${cool}" stroke-width="2"/>` +
    `<path d="M-30 22h12v5h-12zM18 22h12v5H18z" fill="${cool}"/></g>`
  );
}

/** Um coqueiro com contorno, para nao sumir no tecido escuro. */
export function palmTree(
  x: number,
  base: number,
  height: number,
  lean: number,
  fill: string,
  outline: string,
) {
  const tree = palm(x, base, height, lean, fill);
  const back = palm(x, base, height, lean, outline).replace(
    /fill="/g,
    `stroke="${outline}" stroke-width="4" stroke-linejoin="round" fill="`,
  );
  return back + tree;
}
