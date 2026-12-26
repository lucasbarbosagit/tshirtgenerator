import { type ArtPart, type StyleArt } from "../art";
import { mixColors } from "../customColor";
import { LETTERS, type LetterId } from "../letters";
import { drawText, inkWidth, setText } from "../letters/setText";
import { stripedSun } from "../print/landscape";
import { screenPrint, type Rect } from "../print/tone";
import { wearMask } from "../print/wearMask";
import { createRandom } from "../random";
import { type RenderInput } from "../styleModule";
import {
  getEightiesPalette,
  type EightiesDesign,
  type EightiesLayout,
  type EightiesPalette,
} from "./design";
import {
  brushStroke,
  drawSkyline,
  gridFloor,
  palmTree,
  shard,
  zigzag,
} from "./drawings";

// Regras do estilo: uma palavra gigante manda; a de pincel sobe inclinada por
// cima dela e a linha pequena costura as duas. Tudo com a mesma sombra solida.
const CENTER = 200;
const TILT = -7;

interface Kit {
  opener: string;
  link: string;
  big: string;
  /** Pincel e linha pequena juntos, como digitados: a cursiva pede minusculas. */
  lead: string;
  brand: string;
  inks: EightiesPalette;
  font: LetterId;
  design: EightiesDesign;
  /** Referencia ao degrade da palavra grande. */
  fade: string;
  isLight: boolean;
  random: () => number;
  /** Foto da pessoa no disco do sol, se houver. */
  photoIn: ((box: Rect) => string) | null;
  add: (
    id: string,
    label: string,
    box: Rect,
    markup: string,
    fields?: string[],
  ) => void;
}

const f = (value: number) => value.toFixed(1);

interface Word {
  path: string;
  width: number;
  height: number;
}

/**
 * Palavra que ocupa a largura pedida sem passar da altura, com a tinta
 * comecando em 0,0. `stretch` deixa a comprida crescer para cima.
 */
function setWord(
  text: string,
  font: LetterId,
  width: number,
  height: number,
  { stretch = 1, tracking = 0 } = {},
): Word {
  const setting = setText(text, LETTERS[font], tracking);
  const natural = width / inkWidth(setting);
  const ink = setting.bottom - setting.top;
  const scaleY = Math.min(natural * stretch, height / ink);
  const scaleX = Math.min(natural, scaleY * 1.12);
  return {
    path: drawText(setting, 0, -setting.top * scaleY, scaleX, scaleY),
    width: inkWidth(setting) * scaleX,
    height: ink * scaleY,
  };
}

/** Letra com lateral solida, como se saisse do tecido. */
function solid(
  { path }: Word,
  fill: string,
  shade: string,
  { depth = 9, outline = 5 } = {},
) {
  const steps = Math.max(2, Math.round(depth / 2));
  let side = "";
  for (let i = steps; i >= 0; i -= 1) {
    const shift = (depth * i) / steps;
    side += `<path d="${path}" transform="translate(${f(shift * 0.8)},${f(shift)})"/>`;
  }
  return `<g fill="${shade}" stroke="${shade}" stroke-width="${outline}" stroke-linejoin="round">${side}</g><path d="${path}" fill="${fill}"/>`;
}

/** Coloca a palavra no lugar, inclinada em volta do proprio centro. */
function place(
  word: Word,
  x: number,
  y: number,
  markup: string,
  { tilt = TILT, skew = 0 } = {},
) {
  const [cx, cy] = [word.width / 2, word.height / 2];
  const rise = Math.abs(Math.sin((tilt * Math.PI) / 180)) * cx;
  return {
    markup: `<g transform="translate(${f(x)},${f(y)}) rotate(${tilt},${f(cx)},${f(cy)}) skewX(${skew})">${markup}</g>`,
    box: {
      x: Math.max(0, x - 4),
      y: Math.max(0, y - rise),
      w: Math.min(word.width + 12, 400 - Math.max(0, x - 4)),
      h: Math.min(word.height + rise * 2 + 10, 480 - Math.max(0, y - rise)),
    },
  };
}

function addWord(
  k: Kit,
  field: "opener" | "link" | "big",
  word: Word,
  y: number,
  markup: string,
  options?: { tilt?: number; skew?: number; x?: number },
) {
  const labels = { opener: "Pincel", link: "Linha pequena", big: "Palavra grande" };
  const x = options?.x ?? CENTER - word.width / 2;
  const placed = place(word, x, y, markup, options);
  k.add(field, labels[field], placed.box, placed.markup, [field]);
}

/** Cursiva em cima do canto da palavra grande: le-se antes dela. */
function addLead(k: Kit, bigY: number, x: number) {
  if (!k.lead) return;
  const word = setWord(k.lead, "script", 310, 58);
  const placed = place(
    word,
    Math.min(x, 392 - word.width),
    bigY - word.height * 0.98 - 4,
    solid(word, k.inks.hot, shadeOn(k), { depth: 3, outline: 9 }),
    { tilt: -6 },
  );
  k.add("opener", "Cursiva", placed.box, placed.markup, ["opener", "link"]);
}

/** Assinatura discreta, sempre no mesmo canto da leitura. */
function addBrand(k: Kit, y = 462) {
  if (!k.brand) return;
  const word = setWord(k.brand, "grotesk", 160, 8.5, { tracking: 160 });
  k.add(
    "brand",
    "Assinatura",
    { x: CENTER - word.width / 2 - 6, y: y - 5, w: word.width + 12, h: 19 },
    `<path transform="translate(${f(CENTER - word.width / 2)},${y})" d="${word.path}" fill="${k.inks.cool}"/>`,
    ["brand"],
  );
}

/** Pincel em cima, palavra gigante embaixo, triangulo e confete atras. */
function collage(k: Kit) {
  const { hot, cool, fade, shade } = k.inks;
  const big = setWord(k.big, k.font, 334, 190, { stretch: 1.7 });
  const opener = k.opener ? setWord(k.opener, "marker", 330, 92) : null;
  const link = k.link
    ? setWord(k.link, "grotesk", 190, 21, { tracking: 70 })
    : null;
  const gap = 15;
  const total =
    (opener ? opener.height + gap : 0) +
    (link ? link.height + gap : 0) +
    big.height;
  const top = Math.max(38, 226 - total / 2);
  const bottom = top + total;

  // O triangulo cerca o conjunto: acompanha a altura dele.
  const tip = { x: 116, y: Math.min(456, bottom + 34) };
  const corner = { x: 78, y: Math.max(10, top - 34) };
  const far = { x: 384, y: Math.max(60, top + total * 0.3) };
  const triangle = `M${corner.x} ${f(corner.y)}L${far.x} ${f(far.y)}L${tip.x} ${f(tip.y)}z`;
  k.add(
    "shapes",
    "Triângulo",
    { x: corner.x, y: corner.y, w: far.x - corner.x, h: tip.y - corner.y },
    `<path d="${triangle}" transform="translate(-9,5)" fill="none" stroke="${hot}" stroke-width="5" stroke-linejoin="miter"/><path d="${triangle}" fill="${shade}"/>`,
  );
  const right = 372;
  k.add(
    "confetti",
    "Confetes",
    { x: 8, y: top - 26, w: 384, h: total + 60 },
    zigzag(334, top + total * 0.46, 15, -24, fade[1]) +
      zigzag(18, top + total * 0.5, 13, 62, hot) +
      shard(right - 8, bottom - 26, 11, 24, cool) +
      shard(30, top + total * 0.36, 8, -30, fade[2]) +
      shard(right - 40, top - 4, 9, 70, fade[2]) +
      `<circle cx="40" cy="${f(bottom + 12)}" r="8" fill="none" stroke="${cool}" stroke-width="4"/>` +
      [0, 1, 2, 3]
        .map(
          (i) =>
            `<path d="M${f(268 + i * 9)} ${f(bottom + 24 - i * 9)}l${f(72 - i * 11)} -9" stroke="${i % 2 === 0 ? hot : cool}" stroke-width="3.6"/>`,
        )
        .join(""),
  );

  let y = top;
  if (opener) {
    // Risco embaixo da palavra, como no fim de uma assinatura.
    const under = `<path d="M${f(opener.width * 0.02)} ${f(opener.height + 6)}L${f(opener.width * 1.02)} ${f(opener.height + 1)}L${f(opener.width * 0.4)} ${f(opener.height + 11)}z" fill="${hot}"/>`;
    addWord(k, "opener", opener, y, solid(opener, hot, shadeOn(k)) + under);
    y += opener.height + gap;
  }
  if (link) {
    addWord(k, "link", link, y, solid(link, cool, shadeOn(k), { depth: 3, outline: 7 }), {
      x: CENTER - link.width / 2 + 34,
    });
    y += link.height + gap;
  }
  addWord(k, "big", big, y, solid(big, k.fade, shadeOn(k), { depth: 12 }));
  addBrand(k, Math.min(462, bottom + 50));
}

/** Dentro do triangulo escuro a sombra precisa de um fio para separar. */
const shadeOn = (k: Kit) =>
  k.isLight ? k.inks.shade : mixColors(k.inks.shade, "#000000", 0.35);

/** Sol cortado, chao em grade e o nome cromado na frente. */
function horizon(k: Kit) {
  const { hot, cool, fade, shade } = k.inks;
  const isCar = k.design.skyline === "car";
  const horizonY = 262;
  const [cy, r] = [156, 132];
  const disc = { x: CENTER - r, y: cy - r, w: r * 2, h: r * 2 };
  const photo = k.photoIn?.(disc);
  k.add(
    "sun",
    "Sol",
    { x: disc.x, y: disc.y, w: disc.w, h: horizonY - disc.y },
    `<defs><clipPath id="e80Sky"><rect x="0" y="0" width="400" height="${horizonY}"/></clipPath></defs><g clip-path="url(#e80Sky)">${
      photo ?? stripedSun(CENTER, cy, r, "url(#e80Sun)", "e80Bars")
    }</g>`,
  );
  k.add(
    "floor",
    "Grade",
    { x: 14, y: horizonY, w: 372, h: 150 },
    `<path d="M14 ${horizonY}H386V412H14z" fill="${shade}"/>` +
      gridFloor(14, 386, horizonY, 412, cool),
  );
  k.add(
    "skyline",
    "Horizonte",
    isCar
      ? { x: 100, y: horizonY - 60, w: 200, h: 106 }
      : { x: 14, y: horizonY - 100, w: 372, h: 104 },
    drawSkyline(k.design.skyline, horizonY, { hot, cool, shade }, k.random),
  );

  const big = setWord(k.big, k.font, 358, isCar ? 74 : 104, { stretch: 1.5 });
  const bigY = (isCar ? 398 : 362) - big.height / 2;
  const edge = `<path d="${big.path}" fill="none" stroke="${fade[0]}" stroke-width="1.6"/>`;
  addWord(
    k,
    "big",
    big,
    bigY,
    solid(big, "url(#e80Chrome)", shadeOn(k), { depth: 8, outline: 8 }) + edge,
    { tilt: 0 },
  );
  addLead(k, bigY, 26);
  addBrand(k);
}

/** Letreiro de neon: triangulo de tubos, coqueiros e o nome atravessado. */
function sign(k: Kit) {
  const { hot, cool, fade, shade } = k.inks;
  const tubes = [hot, fade[2], cool]
    .map((color, i) => {
      const inset = i * 15;
      return `<path d="M200 ${f(18 + inset * 1.9)}L${f(374 - inset * 1.72)} ${f(340 - inset)}H${f(26 + inset * 1.72)}z" fill="${i === 0 ? shade : "none"}" stroke="${color}" stroke-width="6" stroke-linejoin="round"/>`;
    })
    .join("");
  k.add(
    "shapes",
    "Triângulo",
    { x: 23, y: 15, w: 354, h: 328 },
    tubes,
  );
  k.add(
    "palms",
    "Palmeiras",
    { x: 118, y: 120, w: 164, h: 150 },
    palmTree(186, 268, 142, -16, shade, fade[1]) +
      palmTree(214, 268, 104, 20, shade, fade[1]),
  );
  const big = setWord(k.big, k.font, 376, 104, { stretch: 1.25, tracking: 12 });
  const bigY = 346 - big.height / 2;
  const plate = `<path d="${big.path}" fill="${shadeOn(k)}" stroke="${shadeOn(k)}" stroke-width="15" stroke-linejoin="round"/>`;
  addWord(k, "big", big, bigY, `${plate}<path d="${big.path}" fill="${k.fade}"/>`, {
    tilt: 0,
  });
  addLead(k, bigY, 60);
  addBrand(k, Math.max(412, bigY + big.height + 26));
}

/** So letra: duas linhas de pincel sobre pinceladas coloridas. */
function brush(k: Kit) {
  const { hot, cool, fade } = k.inks;
  const opener = k.opener ? setWord(k.opener, "marker", 350, 120, { stretch: 1.35 }) : null;
  const big = setWord(k.big, k.font, 336, 160, { stretch: 1.7 });
  const link = k.link
    ? setWord(k.link, "grotesk", 210, 17, { tracking: 120 })
    : null;
  const gap = link ? 46 : 20;
  const total = (opener ? opener.height + gap : 0) + big.height;
  const top = Math.max(44, 232 - total / 2);
  const bigY = top + total - big.height;
  const strokes = [
    [44, bigY - 12, 344, fade[2]],
    [8, bigY + big.height * 0.36, 380, cool],
    [16, bigY + big.height * 0.74 + 8, 340, hot],
  ] as const;
  k.add(
    "shapes",
    "Pinceladas",
    { x: 12, y: bigY - 14, w: 378, h: big.height + 40 },
    `<g transform="rotate(${TILT},200,${f(bigY + big.height / 2)})">${strokes
      .map(([x, y, length, color]) =>
        brushStroke(x, y, length, big.height * 0.28 + 4, color, k.random),
      )
      .join("")}</g>`,
  );
  if (opener) {
    addWord(k, "opener", opener, top, solid(opener, hot, shadeOn(k), { depth: 8 }));
  }
  if (link) {
    const y = bigY - 31;
    addWord(k, "link", link, y, solid(link, cool, shadeOn(k), { depth: 2, outline: 7 }), {
      x: CENTER - link.width / 2 + 20,
    });
  }
  const light = k.isLight ? "#ffffff" : "#fff6e6";
  addWord(k, "big", big, bigY, solid(big, light, shadeOn(k), { depth: 11, outline: 9 }));
  addBrand(k, Math.min(462, top + total + 46));
}

const COMPOSERS: Record<EightiesLayout, (kit: Kit) => void> = {
  collage,
  horizon,
  sign,
  brush,
};

const gradient = (id: string, stops: [number, string][]) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops
    .map(([at, color]) => `<stop offset="${at}" stop-color="${color}"/>`)
    .join("")}</linearGradient>`;

export function renderEighties(
  design: EightiesDesign,
  { seed, brand, photo, fabric, draft = false }: RenderInput,
): StyleArt {
  const palette = getEightiesPalette(design.palette);
  const isLight = fabric === "light";
  const inks = isLight ? { ...palette, shade: "#17131f" } : palette;
  const offsets = design.offsets[design.layout] ?? {};
  const parts: ArtPart[] = [];
  const { fade } = inks;
  let markup = `<defs>${gradient("e80Fade", [
    [0.05, fade[0]],
    [0.38, fade[1]],
    [0.62, fade[2]],
    [0.95, fade[3]],
  ])}${gradient("e80Sun", [
    [0, "#ffe14d"],
    [0.45, mixColors(inks.hot, "#ffb03d", 0.5)],
    [0.9, inks.hot],
  ])}${gradient("e80Chrome", [
    [0, inks.cool],
    [0.42, "#ffffff"],
    [0.52, "#ffffff"],
    [0.53, inks.shade],
    [0.66, inks.hot],
    [1, "#ffe9b0"],
  ])}</defs>`;

  COMPOSERS[design.layout]({
    opener: design.opener.trim().toUpperCase(),
    link: design.link.trim().toUpperCase(),
    lead: [design.opener.trim(), design.link.trim()].filter(Boolean).join(" "),
    big: design.big.trim().toUpperCase() || "80",
    brand: brand.trim().toUpperCase(),
    inks,
    font: design.font,
    design,
    fade: "url(#e80Fade)",
    isLight,
    random: createRandom(seed + 85),
    photoIn: photo
      ? (box) => {
          const clip = `<clipPath id="e80Photo"><circle cx="${f(box.x + box.w / 2)}" cy="${f(box.y + box.h / 2)}" r="${f(box.w / 2)}"/></clipPath>`;
          return `<defs>${clip}</defs><g clip-path="url(#e80Photo)"><rect x="${f(box.x)}" y="${f(box.y)}" width="${f(box.w)}" height="${f(box.h)}" fill="url(#e80Sun)"/>${screenPrint(
            photo,
            box,
            {
              color: inks.shade,
              ink: "dark",
              treatment: "dots",
              pitch: draft ? 4.4 : 2.4,
            },
          )}</g>`;
        }
      : null,
    add: (id, label, box, content, fields) => {
      parts.push({ id, label, ...box, fields });
      const offset = offsets[id];
      markup +=
        offset && (offset.x !== 0 || offset.y !== 0)
          ? `<g transform="translate(${offset.x},${offset.y})">${content}</g>`
          : content;
    },
  });

  if (design.wear > 0 && !draft) {
    markup = `<defs>${wearMask("e80Wear", design.wear, seed)}</defs><g mask="url(#e80Wear)">${markup}</g>`;
  }
  return { markup, parts };
}
