import { createRandom } from "../random";

const TILE = 90;

/**
 * Graos de tinta falhada para as letras que acompanham uma gravura: o desenho
 * tem textura e letra lisa pareceria colada por cima.
 */
export function letterWear(id: string, seed: number) {
  const random = createRandom(seed + 17);
  let specks = "";
  for (let i = 0; i < 230; i += 1) {
    const size = 0.22 + random() ** 5 * 1.1;
    const x = random() * TILE;
    const y = random() * TILE;
    const turn = () => ((random() - 0.5) * size * 1.6).toFixed(2);
    specks += `M${x.toFixed(1)} ${y.toFixed(1)}l${size.toFixed(2)} ${turn()}l${turn()} ${size.toFixed(2)}l${(-size).toFixed(2)} ${turn()}z`;
  }
  const area = 'x="-400" y="-480" width="1200" height="1440"';
  return `<pattern id="${id}-grain" width="${TILE}" height="${TILE}" patternUnits="userSpaceOnUse"><path d="${specks}" fill="#000"/></pattern><mask id="${id}" maskUnits="userSpaceOnUse" ${area}><rect ${area} fill="#fff"/><rect ${area} fill="url(#${id}-grain)"/></mask>`;
}
