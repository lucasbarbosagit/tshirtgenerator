import { paintMask } from "../print/figures";
import { HAND_FACES } from "../letters/handFaces";
import { drawText, inkWidth, setText } from "../letters/setText";
import { drawLettering } from "../letters/thorns";
import { setTitleText } from "../letters/titleFonts";
import { textRatio, warpText } from "../letters/warpText";
import { getImage } from "../print/imagery";
import { collectParts, type AddPart } from "../art";
import {
  screenPrint,
  silhouette,
  type Rect,
  type ToneMap,
} from "../print/tone";
import { type Fabric } from "../shirtColors";
import {
  getMetalPalette,
  BOARD_FILE,
  INK_FILES,
  isWinged,
  hasWings,
  splitBand,
  STAIN_FILES,
  type MetalDesign,
  type MetalLayout,
  type MetalInks,
} from "./design";
import { getRelic } from "./relics";
import { stainMap } from "./stain";
import { drawSigil, drawWings, smallAnkh, smallCross } from "./symbols";

export interface MetalInput {
  design: MetalDesign;
  seed: number;
  brand: string;
  photo: ToneMap | null;
  fabric: Fabric;
  draft?: boolean;
}

interface Kit {
  design: MetalDesign;
  colors: MetalInks;
  seed: number;
  brand: string;
  photo: ToneMap | null;
  draft: boolean;
  fabric: Fabric;
  add: AddPart;
}

const f = (value: number) => value.toFixed(1);

/** Letreiro em uma fonte da colecao, tao grande quanto a area permite. */
function setBand({ design, seed }: Kit, text: string, area: Rect) {
  const setting = setTitleText(text, design.font, { seed });
  const natural = setting.bottom - setting.top;
  // As letras desenhadas nao tem raizes: ficam um pouco menores que a area.
  const scale = Math.min((area.w * 0.95) / inkWidth(setting), (area.h * 0.62) / natural);
  // Palavra comprida ganha altura, para nao virar uma linha fina.
  const tall = scale * Math.max(1, Math.min(1.35, (area.h * 0.5) / (natural * scale)));
  const w = inkWidth(setting) * scale;
  const h = natural * tall;
  const box = { x: area.x + (area.w - w) / 2, y: area.y + (area.h - h) / 2, w, h };
  return { path: drawText(setting, box.x, box.y - setting.top * tall, scale, tall), box };
}

const shapeBand = (k: Kit, text: string, area: Rect) =>
  k.design.font === "thorns"
    ? drawLettering(text.toUpperCase(), area, {
        seed: k.seed,
        thorns: k.design.thorns,
      })
    : setBand(k, text, area);

/** Palavra curta em espinhos abre muito e o traco afina: ganha corpo. */
const getBoldness = ({ design }: Kit, text: string) =>
  design.font === "thorns" && text.length <= 5 ? 2 : 0;

/** Letreiro com contorno na cor do tecido, para se soltar do que esta atras. */
function addLogo(k: Kit, area: Rect, color = k.colors.logo) {
  const text = k.design.band.trim();
  if (!text) return area;
  const { path, box } = shapeBand(k, text, area);
  const logo = color;
  const body = getBoldness(k, text);
  const art =
    k.design.fill === "outline"
      ? `<path d="${path}" fill="${logo}" stroke="${logo}" stroke-width="4.4" stroke-linejoin="round"/><path d="${path}" fill="${k.colors.gap}"/>`
      : `<path d="${path}" fill="${k.colors.gap}" stroke="${k.colors.gap}" stroke-width="${6 + body}" stroke-linejoin="round"/><path d="${path}" fill="${logo}"${body ? ` stroke="${logo}" stroke-width="${body}" stroke-linejoin="round"` : ""}/>`;
  k.add("band", "Letreiro", box, art, ["band"]);
  return box;
}

const EMPTY: ToneMap = {
  width: 2,
  height: 2,
  tone: new Float32Array(4),
  alpha: new Float32Array(4),
};

function getSubjectMap({ design, photo }: Kit): ToneMap {
  if (design.photoId === null) {
    if (design.subject === "skull") return getImage("skull");
    if (design.subject === "cross" || design.subject === "ankh") {
      return getRelic(design.subject);
    }
  }
  // Foto ou prancha ainda carregando: o lugar fica vazio por um instante.
  return photo ?? EMPTY;
}

/**
 * Prancha com o traco original. No tecido escuro, a parte clara e a tinta; no
 * branco, o preto do desenho vira a cor pedida.
 */
function printPlate(
  { fabric, draft, colors: { logo } }: Kit,
  { href, thumb }: NonNullable<ToneMap["source"]>,
  { x, y, w, h }: Rect,
  color: string,
) {
  const area = `x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"`;
  const image = (extra = "") =>
    `<image href="${draft ? thumb : href}" ${area} preserveAspectRatio="none"${extra}/>`;
  const id = `plate-${color.slice(1)}`;
  if (fabric === "light") {
    // A cor clareia o desenho: ali o tom desce antes, para ela aparecer.
    const rows = [1, 3, 5].map((at) => {
      const ink = parseInt(color.slice(at, at + 2), 16) / 255;
      return `${(1 - ink).toFixed(3)} 0 0 0 ${ink.toFixed(3)}`;
    });
    return `<filter id="${id}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="gamma" exponent="${color === logo ? 1.7 : 1}"/></feComponentTransfer><feColorMatrix values="${rows.join(" ")} 0 0 0 1 0"/></filter>${image(` filter="url(#${id})"`)}`;
  }
  return `<mask id="${id}" maskUnits="userSpaceOnUse" ${area}>${image()}</mask><rect ${area} fill="${color}" mask="url(#${id})"/>`;
}

/** Contorno das petalas na prancha, em fracoes dela: saem na cor do letreiro. */
const BLOOM =
  ".270,0.131 .266,0.237 .303,0.270 .328,0.287 .325,0.300 .328,0.312 " +
  ".340,0.321 .352,0.325 .351,0.338 .354,0.351 .371,0.360 .389,0.372 " +
  ".405,0.379 .420,0.380 .437,0.376 .448,0.389 .464,0.403 .482,0.407 " +
  ".495,0.407 .501,0.417 .504,0.426 .522,0.434 .538,0.455 .649,0.468 " +
  ".699,0.436 .745,0.432 .781,0.414 .794,0.406 .804,0.388 .816,0.371 " +
  ".822,0.355 .832,0.335 .836,0.306 .836,0.245 .855,0.237 .862,0.125 " +
  ".836,0.087 .773,0.075 .773,0.037 .696,0.006 .618,-0.006 .526,-0.006 " +
  ".448,0.007 .371,0.041 .306,0.085";

/** Personagem em tres tintas. A silhueta e sempre preta: a roupa faz parte dela. */
/** Personagem em tres tintas: silhueta, cor e claro. */
function addInked(
  k: Kit,
  { base, ratio }: { base: string; ratio: number },
  area: Rect,
  isLow: boolean,
) {
  const w = Math.min(area.w, area.h * ratio);
  const h = w / ratio;
  const box = {
    x: area.x + (area.w - w) / 2,
    y: area.y + (area.h - h) / (isLow ? 1 : 2),
    w,
    h,
  };
  const { logo, bone, dim } = k.colors;
  const part = (name: string, color: string) =>
    paintMask(`inks-${name}`, `${base}-${name}${k.draft ? "-thumb" : ""}.webp`, box, color);
  k.add(
    "subject",
    "Desenho",
    box,
    part("shape", "#0b0b0b") +
      part("tone", logo === bone ? dim : logo) +
      part("light", k.fabric === "light" ? "#ffffff" : bone),
  );
}

/** Desenho central: recorte com contorno na cor do tecido. */
function addSubject(k: Kit, area: Rect, isLow = false) {
  const { subject, photoId } = k.design;
  const inks = photoId === null ? INK_FILES[subject] : undefined;
  if (inks) {
    addInked(k, inks, area, isLow);
    return;
  }
  const map = getSubjectMap(k);
  const isOwnPhoto = photoId !== null;
  const shape = isOwnPhoto ? "circle" : "rect";
  const scale = Math.min(area.w / map.width, area.h / map.height);
  // O desenho entra inteiro; a foto preenche o circulo.
  const w = isOwnPhoto ? area.w : map.width * scale;
  const h = isOwnPhoto ? area.h : map.height * scale;
  const box = { x: area.x + (area.w - w) / 2, y: area.y + (area.h - h) / (isLow ? 1 : 2), w, h };
  const { logo, bone, gap } = k.colors;
  const print = (color: string) =>
    !isOwnPhoto && map.source
      ? printPlate(k, map.source, box, color)
      : screenPrint(map, box, {
      color,
      ink: k.fabric === "light" ? "dark" : "light",
      treatment: "pixels",
      pitch: k.draft ? 5 : 1.8,
      shape,
    });
  let art = silhouette(map, box, gap, undefined, shape, 3);
  const hasTwoInks = !isOwnPhoto && logo !== bone;
  if (hasTwoInks && subject === "rose") {
    const points = BLOOM.split(" ").map((point) => {
      const [x, y] = point.split(",").map(Number);
      return `${f(box.x + x * w)},${f(box.y + y * h)}`;
    });
    const bloom = `<polygon points="${points.join(" ")}"`;
    art +=
      `<defs><mask id="rose-bloom">${bloom} fill="#fff"/></mask><mask id="rose-leaves"><rect x="${f(box.x)}" y="${f(box.y)}" width="${f(w)}" height="${f(h)}" fill="#fff"/>${bloom} fill="#000"/></mask></defs>` +
      `<g mask="url(#rose-leaves)">${print(bone)}</g><g mask="url(#rose-bloom)">${print(logo)}</g>`;
  } else {
    art += print(bone);
  }
  if (hasTwoInks && subject === "skull") {
    // Brasa no fundo das orbitas da gravura.
    art += [107, 213]
      .map(
        (x) =>
          `<circle cx="${f(box.x + x * scale)}" cy="${f(box.y + 184 * scale)}" r="${f(5.5 * scale)}" fill="${logo}"/>`,
      )
      .join("");
  }
  k.add("subject", "Desenho", box, art);
}

/** Area de cada desenho: o morcego e largo, a cruz e o ankh sao altos. */
function getArea({ design }: Kit, cy: number, tall: number): Rect {
  const subject = design.photoId === null ? design.subject : null;
  const h = tall * (subject === "cross" || subject === "ankh" ? 1.12 : 1);
  const w = subject === "bat" ? 388 : tall * 0.83;
  return { x: 200 - w / 2, y: cy - h / 2, w, h };
}

function line(
  text: string,
  center: number,
  y: number,
  height: number,
  maxWidth: number,
  color: string,
) {
  const ratio = textRatio(text, "gothic", 26);
  const used = Math.min(height, maxWidth / ratio);
  const width = used * ratio;
  const x = center - width / 2;
  return {
    markup: `<path d="${warpText(text, "gothic", { x, width, top: () => y, bottom: () => y + used }, 26)}" fill="${color}"/>`,
    box: { x: x - 4, y: y - 5, w: width + 8, h: used + 11 },
  };
}

/** Frase em ate duas linhas, no tipo gotico. */
function addVerse(k: Kit, y: number, height: number, maxWidth = 330) {
  const text = k.design.verse.trim();
  if (!text) return y;
  const words = text.split(/\s+/);
  let rows = [text];
  if (textRatio(text, "gothic", 26) * height > maxWidth && words.length > 1) {
    let best = 1;
    let shortest = Infinity;
    for (let i = 1; i < words.length; i += 1) {
      const longest = Math.max(
        words.slice(0, i).join(" ").length,
        words.slice(i).join(" ").length,
      );
      if (longest < shortest) {
        shortest = longest;
        best = i;
      }
    }
    rows = [words.slice(0, best).join(" "), words.slice(best).join(" ")];
  }
  let markup = "";
  let cursor = y;
  let widest = 0;
  for (const row of rows) {
    const art = line(row, 200, cursor, height, maxWidth, k.colors.bone);
    markup += art.markup;
    widest = Math.max(widest, art.box.w);
    cursor += height * 1.62;
  }
  k.add(
    "verse",
    "Frase",
    { x: 200 - widest / 2, y: y - 5, w: widest, h: cursor - y + 2 },
    markup,
    ["verse"],
  );
  return cursor;
}

function addSignature(k: Kit, y: number, height = 7) {
  const text = `${k.brand ? `${k.brand} ` : ""}${String(k.seed).padStart(5, "0")}`;
  const ratio = textRatio(text, "impact", 130);
  const width = ratio * height;
  k.add(
    "brand",
    "Assinatura",
    { x: 200 - width / 2 - 4, y: y - 4, w: width + 8, h: height + 8 },
    `<path d="${warpText(text, "impact", { x: 200 - width / 2, width, top: () => y, bottom: () => y + height }, 130)}" fill="${k.colors.logo}"/>`,
    ["brand"],
  );
}

function ritual(k: Kit) {
  const cy = 288;
  const r = 112;
  const sigil = drawSigil(k.design.sigil, 200, cy, r, k.colors.logo);
  if (sigil) {
    k.add("sigil", "Símbolo", { x: 200 - r, y: cy - r, w: r * 2, h: r * 2 }, sigil);
  }
  if (k.design.wings && hasWings(k.design)) {
    k.add(
      "wings",
      "Asas",
      { x: 42, y: cy - 88, w: 316, h: 150 },
      drawWings(200, cy - 8, 158, k.colors.gap, k.colors.bone),
    );
  }
  addSubject(k, getArea(k, cy, 200));
  addLogo(k, { x: 14, y: 8, w: 372, h: 172 });
  const end = addVerse(k, 424, 12.5);
  addSignature(k, Math.min(466, end + 1));
}

function logoOnly(k: Kit) {
  const box = addLogo(k, { x: 6, y: 70, w: 388, h: 250 });
  const y = box.y + box.h + 18;
  const drawMark = k.design.subject === "ankh" ? smallAnkh : smallCross;
  const crosses =
    k.design.sigil === "none"
      ? ""
      : [-1, 1]
          .map((side) =>
            drawMark(200 + side * 176, y + 8, 26, k.colors.logo),
          )
          .join("");
  k.add("crosses", "Cruzes", { x: 14, y: y - 8, w: 372, h: 32 }, crosses);
  const end = addVerse(k, y, 14, 300);
  addSignature(k, end + 6);
}

function altar(k: Kit) {
  const sigil = drawSigil(k.design.sigil, 200, 176, 142, k.colors.logo);
  if (sigil) {
    k.add("sigil", "Símbolo", { x: 58, y: 34, w: 284, h: 284 }, sigil);
  }
  if (k.design.wings && hasWings(k.design)) {
    k.add(
      "wings",
      "Asas",
      { x: 6, y: 62, w: 388, h: 190 },
      drawWings(200, 170, 194, k.colors.gap, k.colors.bone),
    );
  }
  addSubject(k, getArea(k, 171, 274));
  addLogo(k, { x: 6, y: 246, w: 388, h: 176 });
  const end = addVerse(k, 430, 11.5);
  addSignature(k, Math.min(468, end + 1));
}

/** Frase em dois blocos pequenos, um de cada lado dos pes da figura. */
function addSideVerse(k: Kit, y: number) {
  const words = k.design.verse.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return;
  const size = 11.5;
  const wrap = (part: string[]) => {
    const rows: string[] = [];
    for (const word of part) {
      const last = rows.at(-1);
      const joined = last === undefined ? word : `${last} ${word}`;
      if (last !== undefined && textRatio(joined, "gothic", 26) * size <= 102) {
        rows[rows.length - 1] = joined;
      } else rows.push(word);
    }
    return rows;
  };
  const total = words.join(" ").length;
  let half = 0;
  for (let used = 0; half < words.length && used < total / 2; half += 1) {
    used += words[half].length + 1;
  }
  let markup = "";
  let rowCount = 0;
  [wrap(words.slice(0, half)), wrap(words.slice(half))].forEach((rows, side) => {
    rowCount = Math.max(rowCount, rows.length);
    rows.forEach((row, i) => {
      const w = Math.min(102, textRatio(row, "gothic", 26) * size);
      const center = side === 0 ? 8 + w / 2 : 392 - w / 2;
      markup += line(row, center, y + i * size * 1.6, size, 102, k.colors.bone).markup;
    });
  });
  k.add("verse", "Frase", { x: 6, y: y - 5, w: 388, h: rowCount * size * 1.6 + 6 }, markup, ["verse"]);
}

/**
 * Titulo enorme atras das asas e a figura solta por cima, na largura toda. Ela
 * ja tem aureola: um disco atras da cabeca brigaria com as asas.
 */
function behind(k: Kit) {
  const { bone } = k.colors;
  const isThorns = k.design.font === "thorns";
  const w = 352;
  const h = w / (INK_FILES[k.design.subject]?.ratio ?? 0.9);
  const x = 200 - w / 2;
  const top = 74;
  addLogo(k, { x: 2, y: isThorns ? 0 : -36, w: 400, h: isThorns ? 176 : 210 }, bone);
  addSubject(k, { x, y: top, w, h });
  addSideVerse(k, 392);
  addSignature(k, 469, 5.5);
}

/**
 * Tabua espirita inteira, com o letreiro em arco no lugar do titulo dela. No
 * tecido branco vai com o fundo preto: em negativo, a lua e a mariposa somem.
 */
function board(k: Kit) {
  const { logo } = k.colors;
  const isLight = k.fabric === "light";
  const h = 446;
  const box = { x: 200 - (h * BOARD_FILE.ratio) / 2, y: 2, w: h * BOARD_FILE.ratio, h };
  const part = (name: string, color: string) =>
    paintMask(`board-${name}`, `${BOARD_FILE.base}-${name}${k.draft ? "-thumb" : ""}.webp`, box, color);
  const plate = { x: box.x - 7, y: box.y - 2, w: box.w + 14, h: box.h + 4 };
  const light = isLight ? "#ffffff" : k.colors.bone;
  // So a cor original: escurecida para o branco, ela some no fundo preto.
  const tone = isLight ? getMetalPalette(k.design.palette, "dark").logo : logo;
  k.add(
    "subject",
    "Desenho",
    isLight ? plate : box,
    (isLight
      ? `<rect x="${f(plate.x)}" y="${f(plate.y)}" width="${f(plate.w)}" height="${f(plate.h)}" rx="9" fill="#0b0b0b"/>`
      : "") +
      part("tone", tone) +
      part("light", light),
  );
  const text = k.design.band.trim();
  if (text) {
    const row = bendRow(k, text, 48, { width: 156, height: 50, rise: 13 }, false);
    k.add("band", "Letreiro", row.box, `<path d="${row.path}" fill="${tone}"/>`, ["band"]);
  }
  const end = addVerse(k, 455, 8.5, 380);
  addSignature(k, Math.min(472, end), 4.5);
}

/** Letreiro em cima e a figura grande embaixo, um pouco atras dele. */
function icon(k: Kit) {
  if (isWinged(k.design)) {
    behind(k);
    return;
  }
  if (k.design.photoId === null && k.design.subject === "board") {
    board(k);
    return;
  }
  const floor = 426;
  const area = { x: 6, y: 6, w: 388, h: 168 };
  // Letra sem raizes e mais baixa: sobe, e a figura cresce com o que sobrou.
  const band = k.design.font === "thorns" ? area : { ...area, h: 130 };
  const top = k.design.font === "thorns" ? 132 : 100;
  const sigil = drawSigil(k.design.sigil, 200, 268, 140, k.colors.logo);
  if (sigil) {
    k.add("sigil", "Símbolo", { x: 60, y: 128, w: 280, h: 280 }, sigil);
  }
  addSubject(k, { x: 14, y: top, w: 372, h: floor - top });
  addLogo(k, band);
  const end = addVerse(k, floor + 8, 12);
  addSignature(k, Math.min(468, end + 1));
}

/**
 * Linha curva com as letras em pe: em cima as pontas descem, embaixo sobem.
 * `edge` e o topo da linha de cima ou a base da de baixo, no centro.
 */
function bendRow(
  { design, seed }: Kit,
  text: string,
  edge: number,
  { width, height, rise }: { width: number; height: number; rise: number },
  isBottom: boolean,
) {
  const setting = setTitleText(text, design.font, { seed, thorns: design.thorns });
  const natural = setting.bottom - setting.top;
  // Palavra curta abre na largura e comprida cresce na altura, sem deformar demais.
  const scale = Math.min(width / inkWidth(setting), (height / natural) * 1.4);
  const tall = Math.min(scale * 1.6, height / natural);
  const w = inkWidth(setting) * scale;
  const h = natural * tall;
  // Palavra curta curva menos: o arco e sempre um pedaco da mesma volta.
  const lift = rise * Math.min(1, (w / width) ** 1.5);
  const top = isBottom ? edge - h : edge;
  const flat = drawText(setting, 200 - w / 2, top - setting.top * tall, scale, tall);
  const path = flat.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x: string, y: string) => {
    const u = (Number(x) - 200) / (w / 2);
    const v = (Number(y) - top) / h;
    // As letras das pontas crescem para fora do arco.
    const stretch = 1 + 0.16 * u * u;
    const bent = isBottom
      ? top + h - (1 - v) * h * stretch - lift * u * u
      : top + v * h * stretch + lift * u * u;
    return `${x} ${bent.toFixed(2)}`;
  });
  const reach = h * 1.16 + lift;
  return {
    path,
    h,
    box: { x: 200 - w / 2, y: isBottom ? edge - reach : edge, w, h: reach },
  };
}

/** Brilho em pontos atras da figura, que some para fora. */
function drawGlow(cx: number, cy: number, r: number, color: string) {
  const pitch = 5.2;
  const levels = 8;
  const paths = Array.from({ length: levels + 1 }, () => "");
  for (let row = -Math.ceil((r * 2) / pitch); row <= (r * 2) / pitch; row += 1) {
    const y = (row * pitch) / 2;
    for (let x = -r + (row % 2 === 0 ? 0 : pitch / 2); x <= r; x += pitch) {
      const level = Math.round((1 - Math.hypot(x, y) / r) * 1.25 * levels);
      if (level > 0) paths[Math.min(levels, level)] += `M${f(cx + x)} ${f(cy + y)}h0`;
    }
  }
  return `<g fill="none" stroke="${color}" stroke-linecap="round">${paths
    .map((path, i) => (path ? `<path d="${path}" stroke-width="${f((i / levels) * 3.9)}"/>` : ""))
    .join("")}</g>`;
}

/** Estrela de quatro pontas finas. */
const spark = (x: number, y: number, r: number) => {
  const s = r * 0.1;
  return `M${f(x)} ${f(y - r)}Q${f(x + s)} ${f(y - s)} ${f(x + r * 0.72)} ${f(y)}Q${f(x + s)} ${f(y + s)} ${f(x)} ${f(y + r)}Q${f(x - s)} ${f(y + s)} ${f(x - r * 0.72)} ${f(y)}Q${f(x - s)} ${f(y - s)} ${f(x)} ${f(y - r)}z`;
};

/** Letreiro em arco em cima e embaixo, com a figura entre os dois. */
function frame(k: Kit) {
  const [first, second] = splitBand(k.design.band);
  const { logo, bone, gap } = k.colors;
  const hasVerse = k.design.verse.trim() !== "";
  const base = hasVerse ? 440 : 456;
  // As raizes dos espinhos ocupam altura e invadem a figura.
  const isThorns = k.design.font === "thorns";
  const row = { width: 356, height: isThorns ? 138 : 92, rise: isThorns ? 26 : 40 };
  const upper = first ? bendRow(k, first, 10, row, false) : null;
  const lower = second ? bendRow(k, second, base, row, true) : null;
  const top = upper ? 10 + upper.h - (isThorns ? 30 : 8) : 14;
  const floor = lower ? base - lower.h + (isThorns ? 52 : 16) : base - 12;
  const cy = (top + floor) / 2;

  k.add("glow", "Brilho", { x: 36, y: cy - 164, w: 328, h: 328 }, drawGlow(200, cy, 164, logo));
  const sky = [
    [48, cy - 30, 13],
    [354, cy - 40, 11],
    [342, cy - 4, 6],
    [64, cy + 4, 5.5],
    [40, cy + 34, 6],
    [360, cy + 30, 8],
  ]
    .map(([x, y, r]) => spark(x, y, r))
    .join("");
  k.add("stars", "Estrelas", { x: 34, y: cy - 52, w: 334, h: 94 }, `<path d="${sky}" fill="${bone}"/>`);
  addSubject(k, { x: 30, y: top, w: 340, h: floor - top }, k.design.subject !== "bat");
  const rows = [upper, lower].flatMap((item) => (item ? [item] : []));
  if (rows.length > 0) {
    const path = rows.map((item) => item.path).join("");
    const y = Math.min(...rows.map((item) => item.box.y));
    const end = Math.max(...rows.map((item) => item.box.y + item.box.h));
    k.add(
      "band",
      "Letreiro",
      { x: 22, y, w: 356, h: end - y },
      `<path d="${path}" fill="${gap}" stroke="${gap}" stroke-width="7" stroke-linejoin="round"/><path d="${path}" fill="${bone}"/>`,
      ["band"],
    );
  }
  const after = addVerse(k, base + 10, 9.5, 340);
  addSignature(k, Math.min(470, after + 1), 5.5);
}

/** Lua cheia atras da figura e o letreiro passando na frente dela. */
function moon(k: Kit) {
  const { logo, bone } = k.colors;
  const isBat = k.design.photoId === null && k.design.subject === "bat";
  // As asas dela ja levam a cor: a lua fica neutra, para nao virar um borrao so.
  const isAngel = isWinged(k.design);
  const cy = 176;
  const r = 158;
  k.add(
    "moon",
    "Lua",
    { x: 200 - r, y: cy - r, w: r * 2, h: r * 2 },
    `<circle cx="200" cy="${cy}" r="${r}" fill="${logo === bone || isAngel ? k.colors.dim : logo}"/>`,
  );
  if (isBat) addSubject(k, getArea(k, cy - 18, 260));
  else {
    // O anjo cresce, e o pe some atras do letreiro.
    addSubject(k, { x: 16, y: isAngel ? 4 : 12, w: 368, h: isAngel ? 400 : 344 }, true);
  }
  const isThorns = k.design.font === "thorns";
  const title = addLogo(k, { x: 8, y: isThorns ? 296 : 290, w: 384, h: isThorns ? 134 : 146 }, bone);
  const end = addVerse(k, Math.min(438, title.y + title.h + 14), 11);
  addSignature(k, Math.min(468, end + 1));
}

/** Frase escrita a mao, em ate duas linhas desencontradas que sobem um pouco. */
function addHandVerse(k: Kit, y: number, isOver = false) {
  const text = k.design.verse.trim();
  if (!text) return y;
  // Uma linha so fica entre as raizes dos espinhos.
  const isThorns = k.design.font === "thorns";
  const rows = text.length > 22 ? splitBand(text).filter(Boolean) : [text];
  const settings = rows.map((row) => setText(row, HAND_FACES.hand));
  const widest = Math.max(...settings.map(inkWidth));
  const scale = isOver
    ? Math.min(0.034, 340 / widest)
    : Math.min(0.03, (rows.length > 1 ? 316 : isThorns ? 276 : 340) / widest);
  const step = 1150 * scale;
  const stagger = rows.length > 1 ? 22 : 0;
  const slope = 0.05;
  const first = y + 900 * scale;
  let path = "";
  settings.forEach((setting, i) => {
    const x = 200 - (inkWidth(setting) * scale) / 2 + (i * 2 - 1) * stagger;
    path += drawText(setting, x, first + i * step, scale);
  });
  path = path.replace(
    /(-?[\d.]+) (-?[\d.]+)/g,
    (_, px: string, py: string) =>
      `${px} ${(Number(py) - (Number(px) - 200) * slope).toFixed(2)}`,
  );
  const half = (widest * scale) / 2 + stagger;
  // A perna do "f" desce bem mais que a das outras letras.
  const end = Math.max(
    ...settings.map(({ bottom }, i) => first + i * step + bottom * scale + half * slope * 0.6),
  );
  k.add(
    "verse",
    "Frase",
    { x: 200 - half, y: y - half * slope, w: half * 2, h: end - y + half * slope },
    // Por cima do letreiro, um contorno separa a escrita das letras.
    (isOver
      ? `<path d="${path}" fill="${k.colors.gap}" stroke="${k.colors.gap}" stroke-width="7" stroke-linejoin="round"/>`
      : "") + `<path d="${path}" fill="${k.colors.bone}"/>`,
    ["verse"],
  );
  return end;
}

/** Largura sobre altura da figura em mancha. */
function getStainRatio(k: Kit) {
  const file = k.design.photoId === null ? STAIN_FILES[k.design.subject] : undefined;
  if (file) return file.ratio;
  const map = getSubjectMap(k);
  return map.width / map.height;
}

/** Figura em mancha de uma cor so. */
function addStain(k: Kit, box: Rect, color: string) {
  const side = k.fabric === "light" ? "dark" : "light";
  const file = k.design.photoId === null ? STAIN_FILES[k.design.subject] : undefined;
  k.add(
    "subject",
    "Desenho",
    box,
    file
      ? paintMask("stain", `${file.base}-${side}${k.draft ? "-thumb" : ""}.webp`, box, color)
      : screenPrint(stainMap(getSubjectMap(k)), box, {
          color,
          ink: side,
          treatment: "pixels",
          pitch: k.draft ? 5 : 1.8,
        }),
  );
}

/** Letreiro sobre a mancha: miolo de uma cor e contorno de outra. */
function addStainBand(k: Kit, area: Rect, fill: string, edge: string) {
  const text = k.design.band.trim();
  if (!text) return null;
  const { path, box } = shapeBand(k, text, area);
  const body = getBoldness(k, text);
  const stroke = (color: string, width: number) =>
    `<path d="${path}" fill="${color}" stroke="${color}" stroke-width="${width}" stroke-linejoin="round"/>`;
  k.add("band", "Letreiro", box, stroke(edge, body + 4.6) + stroke(fill, body), ["band"]);
  return box;
}

/** Letreiro vazado; no branco ele sai cheio, porque a linha fina some. */
function addHollowBand(k: Kit, area: Rect) {
  const { bone, gap } = k.colors;
  return k.fabric === "light"
    ? addStainBand(k, area, bone, gap)
    : addStainBand(k, area, gap, bone);
}

/** Mancha em cima, com o letreiro passando na frente do pe dela. */
function placeStain(k: Kit) {
  const ratio = getStainRatio(k);
  const w = Math.min(396, 356 * ratio);
  const h = w / ratio;
  const isThorns = k.design.font === "thorns";
  const tall = isThorns ? 142 : 130;
  // O morcego e baixo: o letreiro so encosta nele.
  const cover = ratio > 1.8 ? 0.45 : isThorns ? 0.86 : 0.8;
  // Figura larga e baixa: o conjunto inteiro desce para o meio.
  const top = (356 - h) / 2.4;
  return {
    figure: { x: 200 - w / 2, y: top, w, h },
    area: { x: 6, y: top + h - tall * cover, w: 388, h: tall },
  };
}

/** Figura colorida, letreiro vazado e frase escrita a mao embaixo. */
function stain(k: Kit) {
  const { logo } = k.colors;
  const { figure, area } = placeStain(k);
  addStain(k, figure, logo);
  const band = addHollowBand(k, area);
  // As raizes dos espinhos descem dos lados: a frase entra entre elas.
  const isThorns = k.design.font === "thorns";
  const end = addHandVerse(k, band ? band.y + band.h + (isThorns ? -2 : 5) : figure.y + figure.h - 30);
  addSignature(k, Math.min(471, end + 5), 5.5);
}

/** Figura clara, letreiro colorido e a frase encostando no pe dele. */
function inked(k: Kit) {
  const { logo, bone, gap } = k.colors;
  const { figure, area } = placeStain(k);
  addStain(k, figure, bone);
  const band = addStainBand(k, area, logo, gap);
  // So as hastes da escrita cruzam as letras: o titulo continua legivel.
  const reach = k.design.font === "thorns" ? 0.8 : 0.93;
  const end = addHandVerse(k, band ? band.y + band.h * reach : figure.y + figure.h - 30, band !== null);
  addSignature(k, Math.min(471, Math.max(end, band ? band.y + band.h : 0) + 6), 5.5);
}

/** Letreiro vazado no alto e a figura colorida embaixo dele. */
function crown(k: Kit) {
  const { logo } = k.colors;
  const isThorns = k.design.font === "thorns";
  const ratio = getStainRatio(k);
  const area = { x: 6, y: isThorns ? 4 : -4, w: 388, h: isThorns ? 142 : 130 };
  const text = k.design.band.trim();
  const lettering = text ? shapeBand(k, text, area).box : null;
  // A figura entra um pouco atras das letras, sem o rosto chegar nelas.
  const top = lettering ? lettering.y + lettering.h - (isThorns ? 40 : 22) : 10;
  const w = Math.min(396, (388 - top) * ratio);
  const h = w / ratio;
  // Figura baixa, como o morcego: o conjunto desce para o meio.
  const drop = (388 - top - h) / 2.4;
  addStain(k, { x: 200 - w / 2, y: top + drop, w, h }, logo);
  addHollowBand(k, { ...area, y: area.y + drop });
  const end = addHandVerse(k, top + drop + h - 12);
  addSignature(k, Math.min(471, end + 5), 5.5);
}

const COMPOSERS: Record<MetalLayout, (kit: Kit) => void> = {
  ritual,
  logo: logoOnly,
  altar,
  icon,
  frame,
  moon,
  stain,
  inked,
  crown,
};

export function renderMetal({
  design,
  seed,
  brand,
  photo,
  fabric,
  draft = false,
}: MetalInput) {
  const colors = getMetalPalette(design.palette, fabric);
  const { parts, add } = collectParts();

  COMPOSERS[design.layout]({
    design,
    colors,
    seed,
    brand: brand.trim().toUpperCase(),
    photo,
    draft,
    fabric,
    add,
  });

  return { parts, wear: draft ? 0 : design.wear };
}
