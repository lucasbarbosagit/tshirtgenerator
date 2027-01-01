import { collectParts, type AddPart, type StyleArt } from "../art";
import { mixColors } from "../customColor";
import { LETTERS, type LetterId } from "../letters";
import { drawText, inkWidth, setText } from "../letters/setText";
import { stripedSun } from "../print/landscape";
import { coconutPalm, palmTones } from "../print/palms";
import { screenPrint, type Rect } from "../print/tone";
import { createRandom } from "../random";
import { type RenderInput } from "../styleModule";
import {
  getEightiesPalette,
  type EightiesDesign,
  type EightiesLayout,
  type EightiesPalette,
} from "./design";
import {
  gridFloor,
  shard,
  zigzag,
} from "./drawings";
import { drawHills, drawSky, drawSkyline, sparkle } from "./skyline";
import {
  gulls,
  SPORT_RATIO,
  sportCar,
  waterLights,
  wetRoad,
} from "./coast";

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
  /** Cor do nome assinado. */
  ink: string;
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
  add: AddPart;
}

const f = (value: number) => value.toFixed(1);

interface Word {
  path: string;
  width: number;
  height: number;
  /** Quanto as pernas (g, p, j) descem abaixo da linha. */
  drop: number;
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
    drop: Math.max(0, setting.bottom * scaleY),
  };
}

/** Letra com lateral solida, como se saisse do tecido. */
function solid(
  { path }: Word,
  fill: string,
  shade: string,
  { depth = 9, outline = 5 } = {},
) {
  // Passos curtos: no tamanho de impressao os degraus apareceriam.
  const steps = Math.max(2, Math.round(depth / 0.7));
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
    `<path transform="translate(${f(CENTER - word.width / 2)},${y})" d="${word.path}" fill="${k.isLight ? k.inks.shade : k.inks.cool}"/>`,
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
  const inks = { hot, cool, shade, glow: "#ffe14d" };
  const horizonY = 262;
  const [cy, r] = [156, 132];
  const disc = { x: CENTER - r, y: cy - r, w: r * 2, h: r * 2 };
  const photo = k.photoIn?.(disc);
  k.add(
    "sky",
    "Céu",
    { x: 14, y: 12, w: 372, h: 160 },
    drawSky(
      { cx: CENTER, cy, r },
      horizonY,
      k.isLight ? { ...inks, glow: hot } : inks,
      k.random,
    ),
  );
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
    { x: 14, y: horizonY, w: 372, h: 180 },
    gridFloor(
      { left: 14, right: 386, top: horizonY, bottom: 412 },
      inks,
      mixColors(hot, "#ffb03d", 0.25),
    ),
  );
  k.add(
    "skyline",
    "Horizonte",
    { x: 14, y: horizonY - 124, w: 372, h: 128 },
    drawSkyline(k.design.skyline, horizonY, inks, k.random),
  );

  const big = setWord(k.big, k.font, 358, 104, { stretch: 1.5 });
  const bigY = 362 - big.height / 2;
  const edge = `<path d="${big.path}" fill="none" stroke="${fade[0]}" stroke-width="1.6"/>`;
  addWord(
    k,
    "big",
    big,
    bigY,
    solid(big, "url(#e80Chrome)", shadeOn(k), { depth: 8, outline: 8 }) +
      edge +
      sparkle(big.width - 7, 7, 17, "#ffffff") +
      sparkle(big.width * 0.36, big.height - 5, 11, "#ffffff"),
    { tilt: 0 },
  );
  addLead(k, bigY, 26);
  addBrand(k);
}

/** Nome assinado por cima do desenho, com a linha que o completa. */
function addSignature(k: Kit, middle: number, height: number) {
  const tilt = -8;
  const { cool, hot } = k.inks;
  const shade = shadeOn(k);
  const big = setWord(k.big, k.font, 370, height, { stretch: 1.12 });
  const y = middle - big.height / 2;
  addWord(k, "big", big, y, solid(big, k.ink, shade, { depth: 11, outline: 10 }), {
    tilt,
    x: CENTER - 4 - big.width / 2,
  });
  const line = [k.opener, k.link].filter(Boolean).join(" ");
  if (!line) return;
  // "Verao de 1986" fecha embaixo; "Saudade dos anos" precisa vir antes.
  const isClosing = !k.link || /\d/.test(k.link);
  const word = setWord(line, "grotesk", 214, 14, { tracking: 170 });
  // A linha sobe para junto do nome quando nenhuma perna passa por ali.
  const hasTail = /[gjpqyçf]/.test(k.big.slice(Math.ceil(k.big.length * 0.25)));
  const rise = (Math.sin((-tilt * Math.PI) / 180) * big.width) / 2;
  const lineY = isClosing
    ? y + big.height - (hasTail ? 0 : big.drop) + 17 - rise * 0.35
    : y - rise * 0.2 - word.height - 16;
  const x = CENTER - word.width / 2 + (isClosing ? 34 : -34);
  const [w, h] = [word.width, word.height];
  // Tarja reta: o contorno das letras soltas ficaria todo ondulado.
  const plate = `<path d="M-9 -8H${f(w + 14)}L${f(w + 9)} ${f(h + 8)}H-14z" fill="${shade}"/>`;
  k.add(
    "opener",
    "Linha pequena",
    { x: x - 6, y: lineY - 8, w: word.width + 12, h: word.height + 22 },
    `<g transform="translate(${f(x)},${f(lineY)}) rotate(${tilt},${f(word.width / 2)},0)">${plate}<path d="${word.path}" fill="${cool}"/>${
      isClosing
        ? `<path d="M-14 ${f(h + 13)}L${f(w + 9)} ${f(h + 10)}L${f(w * 0.3)} ${f(h + 16)}z" fill="${hot}"/>`
        : ""
    }</g>`,
    ["opener", "link"],
  );
}

/** Triangulo de ponta para baixo com o por do sol; coqueiros saem por cima. */
function triangle(k: Kit) {
  const { hot, cool, fade, shade } = k.inks;
  const [top, tip, half] = [112, 434, 172];
  const outline = (grow: number) =>
    `M${f(CENTER - half - grow * 1.9)} ${f(top - grow)}H${f(CENTER + half + grow * 1.9)}L${CENTER} ${f(tip + grow * 2.1)}z`;
  const isMirrored = k.random() < 0.5;
  const side = isMirrored ? -1 : 1;
  const sea = 292;
  const [sunX, sunY, sunR] = [CENTER + side * 34, 232, 88];

  k.add(
    "shapes",
    "Triângulo",
    { x: 4, y: top - 12, w: 392, h: 352 },
    `<path d="${outline(0)}" transform="translate(${-side * 13},11)" fill="none" stroke="${cool}" stroke-width="4"/>` +
      `<path d="${outline(5)}" fill="${shade}"/><path d="${outline(0)}" fill="url(#e80Dusk)"/>`,
  );
  const inside = `<defs><clipPath id="e80Tri"><path d="${outline(0)}"/></clipPath></defs>`;
  const clouds = [
    [30, 138, 96], [58, 146, 60], [286, 156, 92], [262, 164, 60], [44, 196, 70], [300, 206, 60],
  ]
    .map(([x, y, w]) => `M${x} ${y}h${w}`)
    .join("");
  k.add(
    "sun",
    "Pôr do sol",
    { x: 28, y: top, w: 344, h: tip - top },
    `${inside}<g clip-path="url(#e80Tri)">${stripedSun(sunX, sunY, sunR, "url(#e80Sun)", "e80Bars")}` +
      `<path d="${clouds}" stroke="#fff2d8" stroke-width="3" stroke-linecap="round" fill="none"/>` +
      `<rect x="0" y="${sea}" width="400" height="160" fill="${shade}"/>` +
      waterLights({ x: 60, y: sea, w: 280, h: 140 }, [hot, cool, fade[2]], k.random) +
      `</g>`,
  );
  const tones = palmTones(cool, fade[2], shade);
  const px = (x: number) => CENTER + side * (x - CENTER);
  k.add(
    "palms",
    "Coqueiros",
    { x: 30, y: 6, w: 340, h: 310 },
    `<path d="M${f(px(78))} 306Q${f(px(110))} 276 ${f(px(170))} 284T${f(px(262))} 306z" fill="${shade}"/>` +
      coconutPalm(px(152), 298, 158, side * 62, tones, k.random) +
      coconutPalm(px(140), 300, 212, side * -18, tones, k.random) +
      gulls([[px(292), 84, 11], [px(318), 70, 8], [px(270), 66, 6]], hot),
  );
  addSignature(k, 300, 132);
  addBrand(k);
}

/** Orla a noite: sol, predios, coqueiros e o esportivo com o nome na frente. */
function night(k: Kit) {
  const { hot, cool, fade, shade } = k.inks;
  const inks = { hot, cool, shade, glow: "#ffe14d" };
  const horizonY = 218;
  const [sunY, sunR] = [134, 122];
  const side = k.random() < 0.5 ? -1 : 1;
  k.add(
    "sun",
    "Sol",
    { x: CENTER - sunR, y: sunY - sunR, w: sunR * 2, h: horizonY - sunY + sunR },
    `<defs><clipPath id="e80Sky"><rect x="0" y="0" width="400" height="${horizonY}"/></clipPath></defs><g clip-path="url(#e80Sky)">${stripedSun(CENTER, sunY, sunR, "url(#e80Sun)", "e80Bars")}</g>`,
  );
  k.add(
    "skyline",
    "Horizonte",
    { x: 14, y: horizonY - 124, w: 372, h: 126 },
    k.design.skyline === "palms"
      ? drawHills(horizonY, inks)
      : drawSkyline(k.design.skyline, horizonY, inks, k.random),
  );
  k.add(
    "floor",
    "Água",
    { x: 10, y: horizonY, w: 380, h: 140 },
    `<path d="M14 ${horizonY}H386" stroke="${cool}" stroke-width="2.4"/>` +
      waterLights({ x: 12, y: horizonY + 2, w: 376, h: 112 }, [hot, cool, fade[2]], k.random),
  );
  const w = 296;
  const car = { x: CENTER - w / 2, y: 331 - w / SPORT_RATIO, w, h: w / SPORT_RATIO };
  k.add(
    "road",
    "Asfalto",
    { x: 12, y: 262, w: 376, h: 88 },
    wetRoad(CENTER, 325, 188, shade, [hot, cool]),
  );
  const tones = palmTones(cool, fade[2], shade);
  k.add(
    "palms",
    "Coqueiros",
    { x: 4, y: 16, w: 392, h: 308 },
    coconutPalm(CENTER - side * 160, 321, 218, side * 52, tones, k.random, 78) +
      coconutPalm(CENTER + side * 164, 319, 156, side * -34, tones, k.random, 60),
  );
  const lamp = { x: car.x + w * 0.305, y: car.y + car.h * 0.69 };
  k.add(
    "car",
    "Carro",
    car,
    `<g${side < 0 ? ' transform="translate(400,0) scale(-1,1)"' : ""}>${sportCar(car, { paint: "url(#e80Paint)", gloss: mixColors(hot, "#ffffff", 0.78), shade })}${sparkle(lamp.x, lamp.y, 22, "#ffffff")}${sparkle(car.x + 9, car.y + car.h * 0.53, 13, "#ffffff")}</g>`,
  );
  addSignature(k, 362, 112);
  addBrand(k, 467);
}

/** A cursiva nao se liga em maiusculas: "RIO" vira "Rio". */
const toSignature = (text: string, font: LetterId) =>
  font !== "script"
    ? text.toUpperCase()
    : text.length > 2 && text === text.toUpperCase()
      ? text.toLowerCase().replace(/(^|[\s-])\p{L}/gu, (letter) => letter.toUpperCase())
      : text;

const COMPOSERS: Record<EightiesLayout, (kit: Kit) => void> = {
  collage,
  horizon,
  triangle,
  night,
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
  const { parts, add } = collectParts();
  const { fade } = inks;
  const defs = `<defs>${gradient("e80Fade", [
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
  ])}${gradient("e80Dusk", [
    [0, mixColors(inks.hot, inks.shade, 0.3)],
    [0.3, fade[0]],
    [0.6, fade[1]],
  ])}${gradient("e80Paint", [
    [0.1, inks.hot],
    [0.66, inks.hot],
    [1, mixColors(inks.hot, inks.cool, 0.7)],
  ])}</defs>`;

  COMPOSERS[design.layout]({
    opener: design.opener.trim().toUpperCase(),
    link: design.link.trim().toUpperCase(),
    lead: [design.opener.trim(), design.link.trim()].filter(Boolean).join(" "),
    big: toSignature(design.big.trim() || "80", design.font),
    ink: inks.hot,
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
    add,
  });

  return { parts, defs, wear: draft ? 0 : design.wear };
}
