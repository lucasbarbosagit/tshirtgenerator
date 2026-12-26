/** Cor escolhida pela pessoa: o id da paleta e o proprio hex. */
export const isCustomColor = (id: string) => /^#[0-9a-f]{6}$/i.test(id);

/** Mistura duas cores; `amount` 0 devolve a primeira e 1, a segunda. */
export function mixColors(from: string, to: string, amount: number) {
  const channel = (hex: string, i: number) =>
    parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2]
    .map((i) =>
      Math.round(channel(from, i) * (1 - amount) + channel(to, i) * amount)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

const luminance = (hex: string) => {
  const [r, g, b] = [0, 1, 2].map(
    (i) => (parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255) ** 2.2,
  );
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
};

/** Contraste entre duas cores, de 1 a 21. */
export function getContrast(a: string, b: string) {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

/** Escurece a tinta so o bastante para aparecer no tecido branco. */
export function inkForWhite(color: string) {
  let ink = color;
  while (getContrast(ink, "#eeece8") < 3.4) ink = mixColors(ink, "#17171a", 0.12);
  return ink;
}

/** Paleta pronta pelo id, ou uma montada em volta da cor escolhida. */
export function findPalette<T extends { id: string }>(
  items: readonly T[],
  id: string,
  build: (color: string) => T,
): T {
  return (
    items.find((item) => item.id === id) ??
    (isCustomColor(id) ? build(id) : items[0])
  );
}
