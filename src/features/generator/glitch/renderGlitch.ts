import { collectParts, type AddPart } from "../art";
import { barcode, checker, plusRow } from "../brutal/marks";
import { LETTERS } from "../letters";
import { drawText, inkWidth, setText } from "../letters/setText";
import { setTitleText } from "../letters/titleFonts";
import { drawIcon, type IconId } from "../print/icons";
import { type Rect, type ToneMap } from "../print/tone";
import { createRandom } from "../random";
import { type Fabric } from "../shirtColors";
import {
  getGlitchPalette,
  GLITCH_FILES,
  type GlitchDesign,
  type GlitchInks,
  type GlitchLayout,
} from "./design";
import { drawCuts, drawSparks, planTear, planTextTear } from "./tear";

export interface GlitchInput {
  design: GlitchDesign;
  seed: number;
  brand: string;
  photo: ToneMap | null;
  fabric: Fabric;
  draft?: boolean;
}

interface Kit {
  design: GlitchDesign;
  colors: GlitchInks;
  seed: number;
  brand: string;
  photo: ToneMap | null;
  draft: boolean;
  fabric: Fabric;
  random: () => number;
  add: AddPart;
}

const f = (value: number) => value.toFixed(1);

/** Divide em duas linhas de tamanho parecido, quando ha espaco para cortar. */
function splitTitle(text: string): string[] {
  const words = text.trim().split(/\s+/);
  let best = [words.join(" ")];
  for (let i = 1; i < words.length; i += 1) {
    const rows = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    const longest = (items: string[]) => Math.max(...items.map(({ length }) => length));
    if (longest(rows) < longest(best)) best = rows;
  }
  return best;
}

type Bend = (x: number, y: number) => number;

/** Titulo que enche a largura; `tall` limita quanto a letra pode esticar. */
function shapeTitle(
  { design, seed }: Kit,
  rows: string[],
  area: Rect,
  { tall = 1.5, align = 0, bend }: { tall?: number; align?: number; bend?: Bend } = {},
) {
  const gap = 5;
  const room = (area.h - gap * (rows.length - 1)) / rows.length;
  let path = "";
  let y = area.y;
  let widest = 0;
  const lines = rows.map((row) => {
    const setting = setTitleText(row, design.font, { seed });
    const natural = setting.bottom - setting.top;
    const scale = Math.min(area.w / inkWidth(setting), room / natural / 0.72);
    const scaleY = Math.min(scale * tall, room / natural);
    return { setting, scale, scaleY, w: inkWidth(setting) * scale, h: natural * scaleY };
  });
  const total = lines.reduce((sum, { h }) => sum + h, gap * (rows.length - 1));
  y += (area.h - total) * align;
  const top = y;
  for (const { setting, scale, scaleY, w, h } of lines) {
    path += drawText(setting, area.x + (area.w - w) / 2, y - setting.top * scaleY, scale, scaleY);
    widest = Math.max(widest, w);
    y += h + gap;
  }
  const box = { x: area.x + (area.w - widest) / 2, y: top, w: widest, h: total };
  if (!bend) return { path, box };
  const reach: number[] = [];
  path = path.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, px: string, py: string) => {
    const next = bend(Number(px), Number(py));
    reach.push(next);
    return `${px} ${next.toFixed(2)}`;
  });
  const [low, high] = [Math.min(...reach), Math.max(...reach)];
  return { path, box: { ...box, y: low, h: high - low } };
}

/** Titulo com faixas fora do lugar e as duas cores escapando por tras. */
function addTitle(
  k: Kit,
  { path, box }: { path: string; box: Rect },
  { color, halo = true, id = "title" }: { color?: string; halo?: boolean; id?: string } = {},
) {
  if (!path) return;
  const { bone, left, right, gap, hasColorTitle } = k.colors;
  const cuts = drawCuts(`${id}-ink`, planTextTear(box, createRandom(k.seed + 91), k.design.force));
  const ink = color ?? (hasColorTitle ? left : bone);
  const spread = 0.9 + k.design.force * 0.7;
  const ghost = (dx: number, dy: number, fill: string) =>
    `<use href="#${id}-cuts" x="${dx.toFixed(2)}" y="${dy.toFixed(2)}" fill="${fill}"/>`;
  k.add(
    id,
    "Título",
    { x: Math.max(1, box.x - 4), y: box.y, w: Math.min(398, box.w + 8), h: box.h },
    `<defs><path id="${id}-ink" d="${path}"/><g id="${id}-cuts">${cuts}</g></defs>` +
      (halo ? `<path d="${path}" fill="${gap}" stroke="${gap}" stroke-width="7" stroke-linejoin="round"/>` : "") +
      ghost(-spread, 0.4, hasColorTitle && !color ? bone : left) +
      ghost(spread, -0.4, right) +
      ghost(0, 0, ink),
    ["title"],
  );
}

/** A figura rasgada: silhueta, duas cores fora de registro e a tinta clara. */
function addFigure(k: Kit, area: Rect, { align = 0.5, melt = 26, floor = 428 }: { align?: number; melt?: number; floor?: number } = {}) {
  const { design, colors, fabric, draft, photo } = k;
  const file = design.photoId === null ? GLITCH_FILES[design.subject] : null;
  // Foto ainda carregando: o lugar fica vazio por um instante.
  if (!file && !photo?.source) return area;
  const ratio = file?.ratio ?? Math.max(0.75, Math.min(1.3, photo ? photo.width / photo.height : 1));
  const w = Math.min(area.w, area.h * ratio);
  const h = w / ratio;
  const box = { x: area.x + (area.w - w) / 2, y: area.y + (area.h - h) * align, w, h };

  const plan = planTear(box, k.random, {
    force: design.force,
    side: k.random() < 0.5 ? -1 : 1,
    melt: file?.isFloating ? 0 : melt,
    floor,
    calm: file?.calm,
    draft,
  });
  const place = `x="${f(box.x)}" y="${f(box.y)}" width="${f(w)}" height="${f(h)}"`;
  const image = (id: string, kind: "ink" | "shape") => {
    if (file) {
      const name = kind === "shape" ? "shape" : fabric === "light" ? "dark" : "light";
      return `<image id="${id}" href="${file.base}-${name}${draft ? "-thumb" : ""}.webp" ${place} preserveAspectRatio="none"/>`;
    }
    const href = (draft ? photo?.source?.thumb : photo?.source?.href) ?? "";
    return `<image id="${id}" href="${href}" ${place} preserveAspectRatio="xMidYMid slice" filter="url(#tear-${kind}-tone)"/>`;
  };
  // A foto da pessoa vira cinza na hora: tinta clara, ou o negativo no branco.
  const luma = ["0.36 0.72 0.13", "-0.36 -0.72 -0.13"][fabric === "light" ? 1 : 0];
  const shift = fabric === "light" ? "1.1" : "-0.12";
  const tones = file
    ? ""
    : `<filter id="tear-ink-tone" color-interpolation-filters="sRGB"><feColorMatrix values="${`${luma} 0 ${shift} `.repeat(3)}0 0 0 1 0"/></filter>` +
      `<filter id="tear-shape-tone" color-interpolation-filters="sRGB"><feColorMatrix values="${"0 0 0 1 0 ".repeat(3)}0 0 0 1 0"/></filter>`;

  const whole = `x="0" y="0" width="400" height="480"`;
  const mask = (id: string, source: string, dx: number, dy = 0) =>
    `<mask id="${id}" maskUnits="userSpaceOnUse" ${whole}><use href="#${source}" x="${dx.toFixed(2)}" y="${dy.toFixed(2)}"/></mask>`;
  const paint = (id: string, color: string, extra = "") =>
    `<rect ${whole} fill="${color}" mask="url(#${id})"${extra}/>`;
  const spread = 1.2 + design.force * 1.5;
  k.add(
    "subject",
    "Figura",
    { x: Math.max(2, box.x - 12), y: box.y, w: Math.min(398 - Math.max(2, box.x - 12), w + 24), h: Math.min(478 - box.y, h + 6) },
    `<defs>${tones}${image("tear-ink", "ink")}${image("tear-shape", "shape")}` +
      `<g id="tear-ink-cuts">${drawCuts("tear-ink", plan)}</g><g id="tear-shape-cuts">${drawCuts("tear-shape", plan)}</g>` +
      mask("tear-back", "tear-shape-cuts", 0) +
      mask("tear-left", "tear-ink-cuts", -spread, 0.6) +
      mask("tear-right", "tear-ink-cuts", spread, -0.6) +
      mask("tear-front", "tear-ink-cuts", 0) +
      `</defs>` +
      paint("tear-back", colors.gap) +
      paint("tear-left", colors.left) +
      paint("tear-right", colors.right) +
      // Dentro da figura as cores baixam: aparecem mais nas bordas.
      paint("tear-back", colors.gap, ' opacity=".62"') +
      paint("tear-front", colors.bone) +
      drawSparks(plan, [colors.left, colors.right, colors.bone]),
  );
  return box;
}

type Anchor = "start" | "middle" | "end";

/** Texto miudo em contornos, na letra digital. */
function small(text: string, x: number, baseline: number, height: number, color: string, anchor: Anchor = "start") {
  const setting = setText(text.toUpperCase(), LETTERS.tech, 40);
  const scale = height / setting.cap;
  const w = inkWidth(setting) * scale;
  const from = anchor === "start" ? x : anchor === "end" ? x - w : x - w / 2;
  return { w, x: from, markup: `<path d="${drawText(setting, from, baseline, scale)}" fill="${color}"/>` };
}

/** Frase quebrada para caber na largura; diminui se passar de `rows` linhas. */
function addVerse(
  k: Kit,
  { x, y, w }: { x: number; y: number; w: number },
  { height = 6.6, rows = 3, anchor = "start" as Anchor, color = k.colors.bone } = {},
): number {
  const text = k.design.verse.trim();
  if (!text) return y;
  const wrap = (size: number, room = w) => {
    const lines: string[] = [];
    for (const word of text.split(/\s+/)) {
      const last = lines[lines.length - 1];
      const next = last ? `${last} ${word}` : word;
      if (last && small(next, 0, 0, size, color).w <= room) lines[lines.length - 1] = next;
      else lines.push(word);
    }
    return lines;
  };
  let size = height;
  let lines = wrap(size);
  while (size > 3.6 && (lines.length > rows || lines.some((line) => small(line, 0, 0, size, color).w > w))) {
    size *= 0.94;
    lines = wrap(size);
  }
  // Linhas parecidas: sem uma palavra sozinha no fim.
  for (let room = w * 0.96; room > w * 0.4; room -= w * 0.04) {
    const next = wrap(size, room);
    if (next.length > lines.length) break;
    lines = next;
  }
  const step = size * 1.72;
  const at = anchor === "start" ? x : anchor === "end" ? x + w : x + w / 2;
  const drawn = lines.map((line, i) => small(line, at, y + size + i * step, size, color, anchor));
  const left = Math.min(...drawn.map((line) => line.x));
  const widest = Math.max(...drawn.map((line) => line.w));
  const end = y + size + (lines.length - 1) * step;
  k.add(
    "verse",
    "Frase",
    { x: left - 3, y: y - 3, w: widest + 6, h: end - y + 6 },
    drawn.map(({ markup }) => markup).join(""),
    ["verse"],
  );
  return end;
}

const getCode = ({ seed }: Kit) => String(seed).padStart(5, "0");

function addSignature(k: Kit, x: number, baseline: number, anchor: Anchor, height = 5) {
  const { x: left, w, markup } = small(
    `${k.brand ? `${k.brand} ` : ""}${getCode(k)}`,
    x,
    baseline,
    height,
    k.colors.accent,
    anchor,
  );
  k.add("brand", "Assinatura", { x: left - 3, y: baseline - height - 3, w: w + 6, h: height + 6 }, markup, ["brand"]);
}

/** Barra de progresso parada no numero da seed. */
function progress(x: number, y: number, w: number, h: number, share: number, color: string, fill: string) {
  const cells = Math.max(6, Math.round(w / (h * 0.8)));
  const step = (w - 4) / cells;
  let path = "";
  for (let i = 0; i < Math.round(cells * share); i += 1) {
    path += `M${f(x + 2 + i * step)} ${f(y + 2)}h${f(step - 1.2)}v${f(h - 4)}h-${f(step - 1.2)}z`;
  }
  return `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="none" stroke="${color}" stroke-width="1.2"/><path d="${path}" fill="${fill}"/>`;
}

const SEALS: readonly IconId[] = ["globe", "target", "eye", "warning", "bolt"];

/** Selos diferentes a cada seed, sem repetir. */
function pickSeals(k: Kit, count: number) {
  const start = Math.floor(k.random() * SEALS.length);
  return Array.from({ length: count }, (_, i) => SEALS[(start + i) % SEALS.length]);
}

/** Titulo largo em cima e o rosto grande, quase da largura da camiseta. */
function face(k: Kit) {
  const { bone, left, right, accent, hasColorTitle } = k.colors;
  const rows = splitTitle(k.design.title);
  const title = shapeTitle(k, rows, { x: 14, y: 8, w: 372, h: rows.length > 1 ? 112 : 84 }, { tall: 1.35 });
  const top = title.path ? title.box.y + title.box.h - 16 : 10;
  const figure = addFigure(k, { x: 34, y: top, w: 332, h: 424 - top }, { align: 1 });
  addTitle(k, title);

  // As margens ao lado do rosto recebem a parte tecnica.
  const [seal] = pickSeals(k, 1);
  const share = 0.2 + (k.seed % 70) / 100;
  k.add("seal", "Selo", { x: 12, y: 300, w: 34, h: 34 }, figure.x > 50 ? drawIcon(seal, 29, 317, 15, left) : "");
  k.add(
    "ticks",
    "Marcas",
    { x: 380, y: 130, w: 10, h: 130 },
    figure.x > 30
      ? `<path d="${Array.from({ length: 14 }, (_, i) => `M390 ${130 + i * 10}h${i % 4 === 0 ? -10 : -5}`).join("")}" stroke="${bone}" stroke-width="1.3" fill="none"/>`
      : "",
  );
  k.add("bar", "Barra", { x: 268, y: 440, w: 120, h: 11 }, progress(268, 440, 120, 11, share, bone, hasColorTitle ? accent : right));
  addVerse(k, { x: 12, y: 440, w: 236 }, { height: 6.8, rows: 3 });
  addSignature(k, 388, 465, "end");
}

/** Titulo muito alto, cortado pela figura que passa na frente. */
function behind(k: Kit) {
  const { bone, left, right } = k.colors;
  const title = shapeTitle(k, [k.design.title.trim()], { x: 14, y: 8, w: 372, h: 204 }, { tall: 2.1 });
  addTitle(k, title, { halo: false });
  const top = title.path ? title.box.y + title.box.h * 0.5 : 20;
  const figure = addFigure(k, { x: 54, y: top, w: 292, h: 418 - top }, { align: 1 });
  const floor = figure.y + figure.h;
  const [first, second] = pickSeals(k, 2);
  const y = Math.min(floor - 70, title.box.y + title.box.h + 44);
  const hasRoom = figure.x > 58;
  k.add(
    "seals",
    "Selos",
    { x: 12, y: y - 16, w: 376, h: 70 },
    hasRoom
      ? [
          drawIcon(first, 28, y, 14, bone),
          drawIcon(second, 372, y, 14, bone),
          drawIcon("sparkle", 28, y + 38, 13, left),
          drawIcon("sparkle", 372, y + 38, 13, right),
        ].join("")
      : "",
  );
  const end = addVerse(k, { x: 40, y: 438, w: 320 }, { height: 7.4, rows: 2, anchor: "middle" });
  addSignature(k, 200, Math.min(474, end + 14), "middle");
}

/** Objeto no meio, titulo subindo em curva e selos em volta. */
function seals(k: Kit) {
  const { bone, left, right } = k.colors;
  const isWide = k.design.photoId === null && k.design.subject === "sport";
  const rows = splitTitle(k.design.title);
  // Sobe para a direita e arqueia, como uma placa entortada na batida.
  const bend: Bend = (x, y) => y - (x - 200) * 0.13 + ((x - 200) / 188) ** 2 * 12;
  const title = shapeTitle(
    k,
    rows,
    { x: 14, y: isWide ? 62 : 32, w: 372, h: isWide ? 150 : rows.length > 1 ? 118 : 84 },
    { tall: isWide ? 2.3 : 1.6, bend },
  );
  const under = title.path ? title.box.y + title.box.h : 40;
  const area = isWide
    ? { x: 14, y: under - 34, w: 372, h: 200 }
    : { x: 74, y: under - 44, w: 252, h: 410 - under + 44 };
  const figure = addFigure(k, area, { align: isWide ? 0 : 1, melt: 22 });
  addTitle(k, title);

  const [first, second] = pickSeals(k, 2);
  const floor = isWide ? figure.y + figure.h : 410;
  k.add(
    "sparkles",
    "Brilhos",
    { x: 14, y: under - 4, w: 372, h: 60 },
    drawIcon("star", 32, under + 12, 15, left) +
      (isWide ? "" : drawIcon("sparkle", 366, under + 6, 19, bone) + drawIcon("sparkle", 346, under + 34, 9, right)),
  );
  const line = Math.min(432, floor + 22);
  k.add("code", "Código de barras", { x: 292, y: line, w: 96, h: 22 }, barcode(292, line, 96, 22, bone, getCode(k)));
  k.add(
    "seals",
    "Selos",
    { x: 230, y: line, w: 52, h: 22 },
    drawIcon(first, 241, line + 11, 10.5, left) + drawIcon(second, 269, line + 11, 10.5, right),
  );
  addVerse(k, { x: 12, y: line, w: 204 }, { height: 7, rows: 3 });
  addSignature(k, 388, line + 33, "end");
}

/** Malha em perspectiva que some no horizonte. */
function floorGrid({ x, y, w, h }: Rect, color: string) {
  const cx = x + w / 2;
  let path = "";
  for (let i = -9; i <= 9; i += 1) {
    const far = cx + (i / 9) * w * 0.5;
    const near = cx + (i / 9) * w * 2.2;
    const end = Math.max(x, Math.min(x + w, near));
    const share = near === far ? 1 : (end - far) / (near - far);
    path += `M${f(far)} ${f(y)}L${f(end)} ${f(y + h * share)}`;
  }
  for (let i = 0; i <= 8; i += 1) path += `M${f(x)} ${f(y + h * (i / 8) ** 1.9)}h${f(w)}`;
  return `<path d="${path}" stroke="${color}" stroke-width=".9" fill="none"/>`;
}

/** Estouro de pontas irregulares atras da figura. */
function burst(k: Kit, cx: number, cy: number, r: number, color: string) {
  const count = 26;
  const points = Array.from({ length: count * 2 }, (_, i) => {
    const angle = (i / (count * 2)) * Math.PI * 2 + k.random() * 0.06;
    const reach = i % 2 === 0 ? r * (0.72 + k.random() * 0.28) : r * (0.42 + k.random() * 0.1);
    return `${f(cx + Math.cos(angle) * reach)} ${f(cy + Math.sin(angle) * reach)}`;
  });
  return `<path d="M${points.join("L")}z" fill="${color}"/>`;
}

/** Moldura de poster, com o titulo de pe na lateral. */
function poster(k: Kit) {
  const { bone, left, right, dim, hasColorTitle } = k.colors;
  const panel = { x: 92, y: 12, w: 296, h: 408 };
  const { x, y, w, h } = panel;
  k.add(
    "panel",
    "Moldura",
    { x, y, w, h },
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${bone}" stroke-width="1.6"/>` +
      floorGrid({ x, y: y + h - 120, w, h: 120 }, dim) +
      plusRow(x + 14, y + 14, 3, 11, bone) +
      checker(x + w - 46, y + 8, 10, 3, 4, bone),
  );
  k.add(
    "burst",
    "Estouro",
    { x: x + 6, y: y + 40, w: w - 12, h: w - 12 },
    burst(k, x + w / 2, y + 40 + (w - 12) / 2, (w - 12) / 2, hasColorTitle ? right : left),
  );
  addFigure(k, { x: x + 6, y: y + 36, w: w - 12, h: h - 42 }, { align: 1, melt: 20 });

  // Deitado na origem e girado depois: le de baixo para cima. Palavra curta se
  // repete ate encher a coluna.
  const word = k.design.title.trim();
  const times = word ? Math.max(1, Math.floor(11 / (word.length + 1))) : 0;
  const title = shapeTitle(k, [Array(times).fill(word).join(" ")], { x: 0, y: 0, w: h, h: 66 }, { tall: 1.9, align: 0.5 });
  if (title.path) {
    const { box } = title;
    const stand = title.path.replace(
      /(-?[\d.]+) (-?[\d.]+)/g,
      (_, px: string, py: string) =>
        `${(14 + Number(py)).toFixed(2)} ${(y + h - Number(px) + box.x).toFixed(2)}`,
    );
    addTitle(k, { path: stand, box: { x: 14 + box.y, y: y + h - box.w, w: box.h, h: box.w } }, { halo: false });
  }
  const [seal] = pickSeals(k, 1);
  k.add("seal", "Selo", { x: 12, y: 434, w: 30, h: 30 }, drawIcon(seal, 27, 449, 14, hasColorTitle ? bone : right));
  k.add("code", "Código de barras", { x: 300, y: 434, w: 88, h: 18 }, barcode(300, 434, 88, 18, bone, getCode(k)));
  addVerse(k, { x: 54, y: 434, w: 232 }, { height: 7, rows: 3 });
  addSignature(k, 388, 465, "end");
}

const COMPOSERS: Record<GlitchLayout, (kit: Kit) => void> = { face, behind, seals, poster };

export function renderGlitch({ design, seed, brand, photo, fabric, draft = false }: GlitchInput) {
  const { parts, add } = collectParts();
  COMPOSERS[design.layout]({
    design,
    colors: getGlitchPalette(design.palette, fabric),
    seed,
    brand: brand.trim().toUpperCase(),
    photo,
    draft,
    fabric,
    random: createRandom(seed + 77),
    add,
  });
  return { parts, wear: draft ? 0 : design.wear };
}

