import { palm } from "../print/landscape";
import { type SkylineId } from "./design";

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

/** Chao em perspectiva: linhas que correm ate o horizonte. */
export function gridFloor(
  left: number,
  right: number,
  top: number,
  bottom: number,
  color: string,
) {
  const middle = (left + right) / 2;
  const height = bottom - top;
  let thin = `M${f(left)} ${f(top)}H${f(right)}`;
  for (let i = -9; i <= 9; i += 1) {
    const near = middle + i * (right - left) * 0.17;
    const far = middle + i * (right - left) * 0.056;
    // Cada linha para na borda, em vez de sair da area impressa.
    const edge = i < 0 ? left : right;
    const k =
      near < left || near > right ? (edge - far) / (near - far) : 1;
    if (k > 0) thin += `M${f(far)} ${f(top)}L${f(far + (near - far) * k)} ${f(top + height * k)}`;
  }
  let rows = "";
  for (let i = 1; i <= 7; i += 1) {
    const y = top + height * (i / 7) ** 2;
    rows += `<path d="M${f(left)} ${f(y)}H${f(right)}" stroke="${color}" stroke-width="${f(1.1 + i * 0.22)}"/>`;
  }
  return `<path d="${thin}" fill="none" stroke="${color}" stroke-width="1.7"/>${rows}`;
}

function mountains(y: number, { hot, cool, shade }: DrawingInks) {
  const peaks: [number, number, number][] = [
    [62, 60, 58],
    [338, 66, 60],
    [128, 38, 46],
    [280, 42, 48],
  ];
  return peaks
    .map(([x, height, half]) => {
      const left = x - half;
      const right = x + half;
      const top = y - height;
      const ridge = `${f(x + half * 0.16)} ${f(y - height * 0.42)}`;
      return (
        `<path d="M${f(left)} ${f(y)}L${f(x)} ${f(top)}L${f(right)} ${f(y)}z" fill="${shade}" stroke="${cool}" stroke-width="2" stroke-linejoin="round"/>` +
        `<path d="M${f(x)} ${f(top)}L${ridge}L${f(x - half * 0.25)} ${f(y)}M${ridge}L${f(x + half * 0.5)} ${f(y)}M${ridge}L${f(left + half * 0.52)} ${f(y - height * 0.52)}M${ridge}L${f(right - half * 0.45)} ${f(y - height * 0.45)}" fill="none" stroke="${hot}" stroke-width="1.4" stroke-linejoin="round"/>`
      );
    })
    .join("");
}

function city(
  y: number,
  { hot, cool, shade }: DrawingInks,
  random: () => number,
) {
  let markup = "";
  for (let x = 22; x < 374; ) {
    const width = 20 + random() * 16;
    const center = Math.abs(x + width / 2 - 200) / 180;
    const height = 26 + (1 - center) * 26 + random() * 46;
    const right = Math.min(378, x + width);
    markup += `<path d="M${f(x)} ${f(y)}V${f(y - height)}H${f(right)}V${f(y)}z" fill="${shade}" stroke="${cool}" stroke-width="1.6"/>`;
    let windows = "";
    for (let wy = y - height + 7; wy < y - 6; wy += 8) {
      for (let wx = x + 5; wx < right - 5; wx += 6.5) {
        if (random() < 0.55) windows += `M${f(wx)} ${f(wy)}h3v3.4h-3z`;
      }
    }
    markup += `<path d="${windows}" fill="${hot}"/>`;
    x = right;
  }
  return markup;
}

/** Esportivo em cunha, visto de tras. */
function car(y: number, { hot, cool, shade }: DrawingInks) {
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

export function drawSkyline(
  id: SkylineId,
  y: number,
  inks: DrawingInks,
  random: () => number,
) {
  switch (id) {
    case "mountains":
      return mountains(y, inks);
    case "city":
      return city(y, inks, random);
    case "car":
      return car(y, inks);
    case "palms":
      return (
        palmTree(58, y + 4, 176, 22, inks.shade, inks.hot) +
        palmTree(346, y + 4, 142, -20, inks.shade, inks.hot)
      );
  }
}
