/** Icones do gerador, em uma area de -50 a 50 nos dois eixos. */
interface Icon {
  label: string;
  path: string;
  /** Espessura do traco; sem ela, o desenho e chapado. */
  stroke?: number;
}

const f = (value: number) => value.toFixed(1);

const polar = (radius: number, angle: number) =>
  `${f(Math.cos(angle) * radius)} ${f(Math.sin(angle) * radius)}`;

function star(points: number, inner: number, outer = 50) {
  const corners = Array.from({ length: points * 2 }, (_, i) =>
    polar(
      i % 2 === 0 ? outer : outer * inner,
      (i / (points * 2)) * Math.PI * 2 - Math.PI / 2,
    ),
  );
  return `M${corners.join("L")}z`;
}

const circle = (r: number, x = 0, y = 0) =>
  `M${f(x - r)} ${f(y)}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0z`;

const SUN_RAYS = Array.from({ length: 8 }, (_, i) => {
  const angle = (i / 8) * Math.PI * 2;
  return `M${polar(50, angle)}L${polar(31, angle - 0.22)}L${polar(31, angle + 0.22)}z`;
}).join("");

export const ICONS = {
  burst: { label: "Explosão", path: star(12, 0.5) },
  globe: {
    label: "Globo",
    path: `${circle(46)}M-46 0H46M0 -46V46M-40 -23H40M-40 23H40M0 -46C-26 -26 -26 26 0 46C26 26 26 -26 0 -46z`,
    stroke: 5,
  },
  arrow: {
    label: "Seta diagonal",
    path: "M-40 -40L10 10V-24H40V40H-24V20H-2L-40 -21z",
  },
  arrowRight: { label: "Seta", path: "M-48 -13H6V-40L48 0L6 40V13H-48z" },
  star: { label: "Estrela", path: star(5, 0.4) },
  sparkle: {
    label: "Brilho",
    path: "M0 -50Q5 -5 50 0Q5 5 0 50Q-5 5 -50 0Q-5 -5 0 -50z",
  },
  heart: {
    label: "Coração",
    path: "M0 44C-20 26 -48 8 -48 -16C-48 -34 -35 -44 -22 -44C-12 -44 -4 -38 0 -29C4 -38 12 -44 22 -44C35 -44 48 -34 48 -16C48 8 20 26 0 44z",
  },
  bolt: { label: "Raio", path: "M12 -50L-30 8H-5L-14 50L30 -12H4z" },
  flame: {
    label: "Fogo",
    path: "M4 -50C8 -26 34 -16 34 14C34 36 19 50 0 50C-19 50 -34 36 -34 16C-34 2 -26 -8 -20 -18C-18 -8 -14 -4 -9 -2C-12 -20 -8 -38 4 -50zM2 8C-4 18 -14 22 -14 33C-14 42 -8 46 0 46C9 46 15 41 15 32C15 22 6 18 2 8z",
  },
  eye: {
    label: "Olho",
    path: `M-50 0C-30 -34 30 -34 50 0C30 34 -30 34 -50 0zM-38 0C-22 22 22 22 38 0C22 -22 -22 -22 -38 0z${circle(13)}`,
  },
  cross: { label: "Cruz", path: "M-9 -50H9V-22H32V-5H9V50H-9V-5H-32V-22H-9z" },
  plus: { label: "Mais", path: "M-14 -46H14V-14H46V14H14V46H-14V14H-46V-14H-14z" },
  x: {
    label: "X",
    path: "M-44 -26L-26 -44L0 -18L26 -44L44 -26L18 0L44 26L26 44L0 18L-26 44L-44 26L-18 0z",
  },
  crown: {
    label: "Coroa",
    path: "M-48 -26L-24 -4L0 -40L24 -4L48 -26L38 24H-38zM-38 31H38V41H-38z",
  },
  skull: {
    label: "Caveira",
    path: `M0 -48C28 -48 44 -30 44 -6C44 10 36 18 28 24V44H14V32H6V44H-6V32H-14V44H-28V24C-36 18 -44 10 -44 -6C-44 -30 -28 -48 0 -48z${circle(11, -18, -4)}${circle(11, 18, -4)}M0 6L-7 20H7z`,
  },
  moon: {
    label: "Lua",
    path: "M16 -48A49 49 0 1 0 46 24A40 40 0 1 1 16 -48z",
  },
  sun: { label: "Sol", path: circle(24) + SUN_RAYS },
  smile: {
    label: "Sorriso",
    path: `${circle(48)}M-24 -20H-12V0H-24zM12 -20H24V0H12zM-30 10C-18 38 18 38 30 10H20C12 26 -12 26 -20 10z`,
  },
  warning: {
    label: "Perigo",
    path: "M0 -46L50 42H-50zM-6 -14H6L4 16H-4zM-5 22H5V32H-5z",
  },
  peace: {
    label: "Paz",
    path: `${circle(45)}M0 -45V45M0 0L-32 32M0 0L32 32`,
    stroke: 8,
  },
  forbidden: { label: "Proibido", path: `${circle(43)}M-30 -30L30 30`, stroke: 11 },
  target: {
    label: "Mira",
    path: `${circle(30)}M-50 0H50M0 -50V50`,
    stroke: 6,
  },
  spade: {
    label: "Espadas",
    path: "M0 -48C10 -26 42 -14 42 12C42 28 18 34 6 20C6 32 10 42 18 48H-18C-10 42 -6 32 -6 20C-18 34 -42 28 -42 12C-42 -14 -10 -26 0 -48z",
  },
  flower: {
    label: "Flor",
    path: `${[0, 1, 2, 3, 4]
      .map((i) => {
        const angle = (i / 5) * Math.PI * 2 - Math.PI / 2;
        return circle(17, Math.cos(angle) * 31, Math.sin(angle) * 31);
      })
      .join("")}${circle(11)}`,
  },
  disc: { label: "Círculo", path: circle(48) },
  ring: { label: "Anel", path: circle(44), stroke: 8 },
  square: { label: "Quadrado", path: "M-48 -48H48V48H-48z" },
  frame: { label: "Moldura", path: "M-45 -45H45V45H-45z", stroke: 6 },
  bar: { label: "Faixa", path: "M-50 -8H50V8H-50z" },
  stripes: {
    label: "Listras",
    path: "M-50 10L-30 -10H-16L-36 10zM-22 10L-2 -10H12L-8 10zM6 10L26 -10H40L20 10z",
  },
} satisfies Record<string, Icon>;

export type IconId = keyof typeof ICONS;
export const ICON_IDS = Object.keys(ICONS) as IconId[];

/** `r` e metade do tamanho do icone. */
export function drawIcon(
  id: IconId,
  cx: number,
  cy: number,
  r: number,
  color: string,
) {
  const { path, stroke }: Icon = ICONS[id];
  const ink = stroke
    ? `fill="none" stroke="${color}" stroke-width="${stroke}"`
    : `fill="${color}" fill-rule="evenodd"`;
  return `<path transform="translate(${f(cx)},${f(cy)}) scale(${(r / 50).toFixed(3)})" d="${path}" ${ink}/>`;
}
