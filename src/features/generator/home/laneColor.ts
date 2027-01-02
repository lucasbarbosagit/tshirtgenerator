/** Nenhuma e escura: a camiseta preta precisa aparecer inteira. */
const COLORS = [
  { color: "#e5391f", hue: 8 },
  { color: "#ff7a1a", hue: 26 },
  { color: "#ffc61a", hue: 46 },
  { color: "#3fbf7f", hue: 150 },
  { color: "#2fb5c9", hue: 188 },
  { color: "#4f7dff", hue: 224 },
  { color: "#9a6bff", hue: 259 },
  { color: "#ff74b5", hue: 332 },
];

/** Passo que nao repete cor ao lado nem embaixo, em 2, 3 ou 4 colunas. */
const WALK = 3;

/** Cor de fundo de quem esta sozinho ou em grade. */
export const pickColor = (index: number) => COLORS[(index * WALK) % COLORS.length].color;

/** Fracao de tinta colorida a partir da qual a arte tem uma cor propria. */
const COLORFUL = 0.05;

function getHue(r: number, g: number, b: number) {
  const max = Math.max(r, g, b);
  const range = max - Math.min(r, g, b);
  const turn =
    max === r ? ((g - b) / range + 6) % 6 : max === g ? (b - r) / range + 2 : (r - g) / range + 4;
  return turn * 60;
}

const getGap = (a: number, b: number) => {
  const gap = Math.abs(a - b);
  return Math.min(gap, 360 - gap);
};

/**
 * A parede puxa a cor da estampa; arte em preto e branco aceita qualquer uma, e
 * a seed escolhe.
 */
export function listColors(art: HTMLImageElement, seed: number): string[] {
  const start = seed % COLORS.length;
  const turned = [...COLORS.slice(start), ...COLORS.slice(0, start)];
  const sample = document.createElement("canvas");
  sample.width = 50;
  sample.height = 60;
  const context = sample.getContext("2d", { willReadFrequently: true });
  if (!context) return turned.map(({ color }) => color);
  context.drawImage(art, 0, 0, 50, 60);
  const { data } = context.getImageData(0, 0, 50, 60);

  const votes = new Map<string, number>();
  let ink = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 120) continue;
    ink++;
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const max = Math.max(r, g, b);
    if (max < 70 || max - Math.min(r, g, b) < max * 0.4) continue;
    const hue = getHue(r, g, b);
    const { color } = COLORS.reduce((best, option) =>
      getGap(option.hue, hue) < getGap(best.hue, hue) ? option : best,
    );
    votes.set(color, (votes.get(color) ?? 0) + 1);
  }
  const getVotes = (color: string) => {
    const count = votes.get(color) ?? 0;
    return count > ink * COLORFUL ? count : 0;
  };
  return turned
    .map(({ color }) => color)
    .sort((a, b) => getVotes(b) - getVotes(a));
}
