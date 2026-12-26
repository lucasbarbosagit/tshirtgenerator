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

/** Coqueiro em silhueta; `lean` inclina o tronco. */
export function palm(x: number, base: number, height: number, lean: number, fill: string) {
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
