const f = (value: number) => value.toFixed(1);

export interface DrawingInks {
  hot: string;
  cool: string;
  shade: string;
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
