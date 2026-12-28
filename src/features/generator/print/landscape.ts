// Elementos de paisagem que servem a mais de um estilo.

const f = (value: number) => value.toFixed(1);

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
