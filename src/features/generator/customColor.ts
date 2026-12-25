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
