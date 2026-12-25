import { type Fabric } from "../shirtColors";
import {
  PALETTES,
  type BrutalDesign,
  type CompositionId,
  type Palette,
} from "./design";
import { getImage } from "./imagery";
import {
  arrow,
  barcode,
  block,
  burst,
  checker,
  frame,
  globe,
  hazard,
  plusRow,
  rule,
  tag,
  target,
} from "./marks";
import {
  screenPrint,
  silhouette,
  type CutShape,
  type Rect,
  type ToneMap,
} from "./tone";
import {
  balanceLines,
  fitBlock,
  fitText,
  lineOfHeight,
  micro,
  microBlock,
  microWidth,
  type TypeStyle,
} from "./type";

/** Textos que podem ser editados clicando na propria estampa. */
export type TextField =
  | "title"
  | "phrase"
  | "brand"
  | "note"
  | "seal"
  | "labels"
  | "name"
  | "tribute"
  | "detail"
  | "headline"
  | "tagline"
  | "footnote"
  | "band"
  | "verse"
  | "dates"
  | "words"
  | "caption"
  | "grammar"
  | "definition"
  | "hook"
  | "cursive"
  | "passage";

export interface ArtPart {
  id: string;
  label: string;
  fields?: TextField[];
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BrutalArt {
  markup: string;
  parts: ArtPart[];
}

export interface BrutalInput {
  design: BrutalDesign;
  seed: number;
  /** Assinatura; vazia quando a pessoa escolhe "sem marca". */
  brand: string;
  photo: ToneMap | null;
  fabric: Fabric;
  /** Versao leve para miniaturas. */
  draft?: boolean;
}

interface Kit {
  title: string;
  phrase: string;
  brand: string;
  note: string;
  seal: string;
  labels: string[];
  code: string;
  colors: Palette;
  type: (fill: string, extra?: Partial<TypeStyle>) => TypeStyle;
  /** Imagem impressa; `extraZoom` fecha o enquadramento para detalhes. */
  image: (
    rect: Rect,
    color: string,
    ink: "light" | "dark",
    options?: { extraZoom?: number; shape?: CutShape; pitch?: number },
  ) => string;
  cutout: (rect: Rect, color: string, shape?: CutShape) => string;
  isPhoto: boolean;
  /** Variacao sorteada pela seed: 0 ou 1. */
  flip: boolean;
  add: (
    id: string,
    label: string,
    box: Rect,
    markup: string,
    fields?: TextField[],
  ) => void;
}

function monolito(k: Kit) {
  const { colors: c } = k;
  const titleRect = { x: 18, y: 16, w: 364, h: 160 };
  const title = fitText(k.title, 2, titleRect, k.type(c.light), {
    maxTall: 1.7,
  });
  k.add("title", "Título", { ...titleRect, h: title.height }, title.markup, ["title"]);

  const top = titleRect.y + title.height + 12;
  const imageRect = { x: 18, y: top, w: 364, h: 402 - top };
  const onColor = k.flip;
  k.add(
    "image",
    "Imagem",
    imageRect,
    onColor
      ? block(imageRect.x, imageRect.y, imageRect.w, imageRect.h, c.accent) +
          k.image(imageRect, c.dark, "dark")
      : k.image(imageRect, c.light, "light"),
  );

  const bar = { x: 18, y: 374, w: 262, h: 38 };
  k.add(
    "phrase",
    "Frase",
    bar,
    block(bar.x, bar.y, bar.w, bar.h, onColor ? c.light : c.accent) +
      fitBlock(
        [k.phrase],
        { x: bar.x + 10, y: bar.y + 11, w: bar.w - 20, h: 16 },
        k.type(c.dark, { font: "archivo" }),
        { maxTall: 1.4 },
      ).markup,
    ["phrase"],
  );

  k.add(
    "details",
    "Detalhes",
    { x: 18, y: 424, w: 364, h: 40 },
    barcode(18, 424, 96, 28, c.light, k.code) +
      micro(`Nº ${k.code}`, 18, 463, 8, c.light) +
      microBlock(k.note, { x: 128, y: 422, w: 140, h: 42 }, 7, c.light) +
      burst(300, 442, 18, c.accent, 12, 0.5) +
      lineOfHeight(k.brand, 382, 453, 15, 56, k.type(c.light), "end"),
    ["note", "brand"],
  );
}

function poster(k: Kit) {
  const { colors: c } = k;
  const paper = { x: 36, y: 14, w: 328, h: 452 };
  const lines = balanceLines(k.title, 2);
  const titleRect = {
    x: paper.x + 12,
    y: lines.length > 1 ? 336 : 366,
    w: paper.w - 24,
    h: lines.length > 1 ? 84 : 54,
  };
  const title = fitBlock(lines, titleRect, k.type(c.dark), { maxFlat: 0.45 });
  const imageRect = { x: 48, y: 46, w: 244, h: titleRect.y - 58 };

  k.add(
    "image",
    "Imagem",
    imageRect,
    block(paper.x, paper.y, paper.w, paper.h, c.light) +
      (c.accent === c.light
        ? ""
        : block(imageRect.x, imageRect.y, imageRect.w, imageRect.h, c.accent)) +
      k.image(imageRect, c.dark, "dark") +
      frame(imageRect.x, imageRect.y, imageRect.w, imageRect.h, c.dark, 2),
  );

  k.add(
    "details",
    "Detalhes",
    { x: 48, y: 20, w: 304, h: 22 },
    micro(`Nº ${k.code}`, 48, 35, 10, c.dark) +
      micro(k.brand || k.seal, 292, 35, 10, c.dark, "end") +
      target(328, 32, 9, c.dark, 1.6),
    k.brand ? ["brand"] : ["seal", "brand"],
  );

  // Coluna lateral: frase na vertical, como lombada de revista.
  const spine = { x: 300, y: 46, w: 52, h: imageRect.h };
  const rotated = fitText(
    k.phrase,
    2,
    { x: 0, y: 0, w: spine.h - 20, h: spine.w - 18 },
    k.type(c.light, { font: "anton" }),
    { gap: 4, maxTall: 1.5 },
  );
  k.add(
    "phrase",
    "Frase",
    spine,
    block(spine.x, spine.y, spine.w, spine.h, c.dark) +
      `<g transform="translate(${spine.x + spine.w - (spine.w - rotated.height) / 2},${spine.y + 10}) rotate(90)">${rotated.markup}</g>`,
    ["phrase"],
  );

  const footY = titleRect.y + title.height + 10;
  k.add(
    "title",
    "Título",
    { ...titleRect, h: title.height },
    title.markup,
    ["title"],
  );
  k.add(
    "footer",
    "Rodapé",
    { x: 48, y: footY, w: 304, h: 458 - footY },
    rule(48, footY, 352, footY, c.dark, 2.5) +
      microBlock(
        k.note,
        { x: 48, y: footY + 5, w: 184, h: 456 - footY },
        6.6,
        c.dark,
      ) +
      barcode(250, footY + 8, 102, Math.min(24, 452 - footY), c.dark, k.code),
    ["note"],
  );
}

function grade(k: Kit) {
  const { colors: c } = k;
  const lines = balanceLines(k.title, 1);
  const titleRect = { x: 24, y: 16, w: 352, h: 70 };
  const title = fitBlock(lines, titleRect, k.type(c.light), { maxTall: 1.6 });
  k.add("title", "Título", { ...titleRect, h: title.height }, title.markup, ["title"]);

  const phraseY = titleRect.y + title.height + 8;
  k.add(
    "phrase",
    "Frase",
    { x: 24, y: phraseY, w: 352, h: 16 },
    micro(k.phrase.toUpperCase(), 24, phraseY + 11, Math.min(10.5, 340 / (Math.max(1, k.phrase.length) * 0.612)), c.light),
    ["phrase"],
  );

  const top = phraseY + 24;
  const gap = 7;
  const cols = 3;
  const rows = 3;
  const cellW = (352 - gap * (cols - 1)) / cols;
  const cellH = (432 - top - gap * (rows - 1)) / rows;
  const area = { x: 24, y: top, w: 352, h: 432 - top };
  // Duas celulas viram blocos graficos; as outras formam a imagem inteira.
  const solid = k.flip ? [2, 6] : [0, 8];
  let tiles = "";
  let clip = "";
  for (let i = 0; i < cols * rows; i += 1) {
    const x = area.x + (i % cols) * (cellW + gap);
    const y = area.y + Math.floor(i / cols) * (cellH + gap);
    if (!solid.includes(i)) {
      clip += block(x, y, cellW, cellH, "#fff");
      continue;
    }
    const first = i === solid[0];
    tiles += block(x, y, cellW, cellH, first ? c.accent : c.light);
    const cx = x + cellW / 2;
    const cy = y + cellH / 2;
    const r = Math.min(cellW, cellH) * 0.36;
    tiles += first ? burst(cx, cy, r, c.dark, 14, 0.5) : globe(cx, cy, r, c.dark, 2.4);
  }
  const clipId = `grade${k.code}`;
  k.add(
    "image",
    "Imagem",
    area,
    `<defs><clipPath id="${clipId}">${clip}</clipPath></defs>` +
      `<g clip-path="url(#${clipId})">${
        k.isPhoto ? "" : block(area.x, area.y, area.w, area.h, c.light)
      }${k.isPhoto ? k.image(area, c.light, "light") : k.image(area, c.dark, "dark")}</g>` +
      tiles,
  );

  k.add(
    "details",
    "Detalhes",
    { x: 24, y: 442, w: 352, h: 22 },
    barcode(24, 443, 80, 20, c.light, k.code) +
      micro(`Nº ${k.code}`, 114, 451, 8, c.light) +
      micro(k.seal, 114, 462, 8, c.light) +
      plusRow(212, 453, 5, 13, c.accent) +
      lineOfHeight(k.brand, 376, 462, 17, 90, k.type(c.light), "end"),
    ["seal", "brand"],
  );
}

function eco(k: Kit) {
  const { colors: c } = k;
  const lines = balanceLines(k.title, 1);
  const rows = 6;
  const top = 18;
  const gap = 7;
  const rowH = (396 - gap * (rows - 1)) / rows;
  let echoes = "";
  let used = 0;
  for (let i = 0; i < rows; i += 1) {
    const filled = i === 0 || i === rows - 1;
    const row = fitBlock(
      lines,
      { x: 18, y: top + i * (rowH + gap), w: 364, h: rowH },
      filled
        ? k.type(i === 0 ? c.light : c.accent)
        : k.type(c.dark, { stroke: c.light, strokeWidth: 2.6 }),
      { maxTall: 3, maxFlat: 0.3 },
    );
    echoes += row.markup;
    used = Math.max(used, top + i * (rowH + gap) + row.height);
  }
  k.add("title", "Título", { x: 18, y: top, w: 364, h: used - top }, echoes, ["title"]);

  const imageRect = { x: 62, y: 64, w: 276, h: 304 };
  const shape: CutShape = k.isPhoto ? "circle" : "rect";
  k.add(
    "image",
    "Imagem",
    imageRect,
    k.cutout(imageRect, c.dark, shape) +
      k.image(imageRect, c.light, "light", { shape }),
  );

  const y = 428;
  k.add(
    "phrase",
    "Frase",
    { x: 18, y, w: 364, h: 36 },
    block(18, y, 364, 20, c.light) +
      fitBlock(
        [k.phrase],
        { x: 26, y: y + 5, w: 348, h: 10.5 },
        k.type(c.dark, { font: "archivo" }),
        { maxTall: 1 },
      ).markup +
      micro(k.brand || k.seal, 18, y + 34, 9, c.light) +
      micro(`Nº ${k.code}`, 382, y + 34, 9, c.light, "end"),
    ["phrase", "brand"],
  );
}

function torre(k: Kit) {
  const { colors: c } = k;
  const column = { x: 18, y: 16, w: 118, h: 448 };
  // Palavras muito curtas se repetem para ocupar a altura toda.
  const repeats = Math.max(1, Math.ceil(7 / k.title.length));
  const title = fitText(
    Array(repeats).fill(k.title).join(" "),
    repeats > 1 ? 1 : 2,
    { x: 0, y: 0, w: column.h, h: column.w },
    k.type(c.light),
    { gap: 6, maxTall: 1.5, maxFlat: 0.5 },
  );
  k.add(
    "title",
    "Título",
    { ...column, w: title.height },
    `<g transform="translate(${column.x},${column.y + column.h}) rotate(-90)">${title.markup}</g>`,
    ["title"],
  );

  const x = column.x + title.height + 12;
  const w = 382 - x;
  const hero = { x, y: 16, w, h: 262 };
  k.add(
    "image",
    "Imagem",
    hero,
    block(hero.x, hero.y, hero.w, hero.h, c.accent) +
      k.image(hero, c.dark, "dark"),
  );

  // Mosaico de apoio: detalhe ampliado e blocos graficos.
  const gap = 7;
  const half = (w - gap) / 2;
  const y2 = hero.y + hero.h + gap;
  const h2 = 112;
  const detail = { x, y: y2, w: half, h: h2 };
  const cx = x + half + gap + half / 2;
  k.add(
    "details",
    "Mosaico",
    { x, y: y2, w, h: h2 },
    k.image(detail, c.light, "light", { extraZoom: 2.4, pitch: 3.4 }) +
      frame(detail.x, detail.y, detail.w, detail.h, c.light, 2) +
      block(x + half + gap, y2, half, h2, c.light) +
      (k.flip
        ? globe(cx, y2 + h2 / 2, Math.min(half, h2) * 0.38, c.dark, 2.6)
        : burst(cx, y2 + h2 / 2, Math.min(half, h2) * 0.42, c.dark, 16, 0.45)),
  );

  const y3 = y2 + h2 + gap;
  const h3 = 464 - y3;
  const strip = Math.min(56, w * 0.24);
  k.add(
    "phrase",
    "Frase",
    { x, y: y3, w, h: h3 },
    checker(x, y3, Math.round(strip / (h3 / 5)), 5, h3 / 5, c.accent) +
      fitText(
        k.phrase,
        2,
        { x: x + strip + 10, y: y3 + 1, w: w - strip - 10, h: h3 - 18 },
        k.type(c.light, { font: "archivo" }),
        { gap: 4, maxTall: 1.3 },
      ).markup +
      micro(
        `${k.brand ? `${k.brand} ` : ""}Nº ${k.code}`,
        x + strip + 10,
        464,
        7.5,
        c.light,
      ),
    ["phrase", "brand"],
  );
}

function alerta(k: Kit) {
  const { colors: c } = k;
  k.add(
    "stripes",
    "Faixas",
    { x: 18, y: 16, w: 364, h: 18 },
    hazard(18, 16, 364, 18, c.accent, 20),
  );
  const lines = balanceLines(k.title, 2);
  const panel = { x: 18, y: 42, w: 364, h: lines.length > 1 ? 156 : 122 };
  const title = fitText(
    k.title,
    2,
    { x: 32, y: panel.y + 14, w: 336, h: panel.h - 28 },
    k.type(c.dark),
    { maxFlat: 0.5 },
  );
  const panelH = title.height + 28;
  k.add(
    "title",
    "Título",
    { ...panel, h: panelH },
    block(panel.x, panel.y, panel.w, panelH, c.accent) + title.markup,
    ["title"],
  );

  const top = panel.y + panelH + 10;
  const bottom = 396;
  const side = 104;
  // O assunto invade o painel do titulo; foto fica dentro do quadro.
  const overlap = k.isPhoto ? 0 : 34;
  const room = 364 - side - 10;
  const height = bottom - top + overlap;
  // Recorte inteiro (proporcao 5:6), sem decepar o assunto.
  const width = k.isPhoto ? room : Math.min(room, (height * 5) / 6);
  const imageRect = {
    x: 18 + side + 10 + (room - width) / 2,
    y: top - overlap,
    w: width,
    h: height,
  };
  k.add(
    "image",
    "Imagem",
    imageRect,
    (k.isPhoto ? "" : k.cutout(imageRect, c.dark)) +
      k.image(imageRect, c.light, "light"),
  );

  const boxH = (bottom - top - 14) / 3;
  const icons = [
    (cx: number, cy: number, r: number) => burst(cx, cy, r, c.light, 12, 0.5),
    (cx: number, cy: number, r: number) => globe(cx, cy, r * 0.9, c.light, 2),
    (cx: number, cy: number, r: number) =>
      arrow(cx - r * 0.8, cy - r * 0.8, r * 1.6, c.light),
  ];
  let boxes = "";
  icons.forEach((icon, i) => {
    const y = top + i * (boxH + 7);
    boxes += frame(19, y + 1, side - 2, boxH - 2, c.light, 2);
    boxes += icon(18 + side / 2, y + boxH / 2 - 6, Math.min(24, boxH * 0.3));
    boxes += micro(k.labels[i] ?? "", 18 + side / 2, y + boxH - 7, 8.5, c.light, "middle");
  });
  k.add("details", "Avisos", { x: 18, y: top, w: side, h: bottom - top }, boxes, ["labels"]);

  const phraseY = bottom + 10;
  const signature = `${k.brand ? `${k.brand} ` : ""}Nº ${k.code}`;
  k.add(
    "phrase",
    "Frase",
    { x: 18, y: phraseY, w: 364, h: 464 - phraseY },
    fitBlock(
      [k.phrase],
      { x: 18, y: phraseY, w: 364, h: 24 },
      k.type(c.light, { font: "anton" }),
      { maxTall: 1.5, maxFlat: 0.5 },
    ).markup +
      hazard(18, 446, 364 - microWidth(signature, 9) - 22, 18, c.accent, 20) +
      tag(signature, 382 - microWidth(signature, 9) - 10.8, 447, 9, c.light, c.dark),
    ["phrase", "brand"],
  );
}

const COMPOSERS: Record<CompositionId, (kit: Kit) => void> = {
  monolito,
  poster,
  grade,
  eco,
  torre,
  alerta,
};

/** Falhas de tinta de uma estampa ja lavada. */
export function wearMask(id: string, amount: number, seed: number) {
  let state = seed + 1;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  let specks = "";
  for (let i = 0; i < amount * 420; i += 1) {
    const size = 0.25 + random() ** 6 * 1.9;
    const x = random() * 400;
    const y = random() * 480;
    specks += `M${x.toFixed(1)} ${y.toFixed(1)}l${(size * (random() - 0.2) * 2).toFixed(1)} ${(size * random()).toFixed(1)}l${(-size * random()).toFixed(1)} ${(size * 1.4).toFixed(1)}z`;
  }
  let scratches = "";
  for (let i = 0; i < amount * 16; i += 1) {
    scratches += `M${(random() * 400).toFixed(1)} ${(random() * 480).toFixed(1)}l${((random() - 0.5) * 26).toFixed(1)} ${(random() * 34).toFixed(1)}`;
  }
  return `<mask id="${id}" maskUnits="userSpaceOnUse" x="-400" y="-480" width="1200" height="1440"><rect x="-400" y="-480" width="1200" height="1440" fill="#fff"/><path d="${specks}" fill="#000" stroke="#000" stroke-width=".5"/><path d="${scratches}" fill="none" stroke="#000" stroke-width=".45"/></mask>`;
}

/** Tecido claro: a tinta principal vira preta e os vazados, brancos. */
function invertPalette({ id, label, light, accent, dark }: Palette): Palette {
  return {
    id,
    label,
    light: dark,
    accent: accent === light ? dark : accent,
    dark: "#ffffff",
  };
}

export function renderBrutal({
  design,
  seed,
  brand,
  photo,
  fabric,
  draft = false,
}: BrutalInput): BrutalArt {
  const map = photo ?? getImage(design.image);
  const palette =
    PALETTES.find((item) => item.id === design.palette) ?? PALETTES[0];
  const isLight = fabric === "light";
  const colors = isLight ? invertPalette(palette) : palette;
  const code = String(seed).padStart(5, "0");
  const offsets = design.offsets[design.composition] ?? {};
  const parts: ArtPart[] = [];
  let markup = "";

  const kit: Kit = {
    title: design.title.trim().toUpperCase() || "SEM TÍTULO",
    phrase: (design.phrase.trim() || design.title.trim()).toUpperCase(),
    brand: brand.trim().toUpperCase(),
    note: design.note.trim(),
    seal: design.seal.trim().toUpperCase(),
    labels: design.labels.map((label) => label.trim().toUpperCase()),
    code,
    colors,
    type: (fill, extra) => ({ font: design.font, fill, ...extra }),
    image: (rect, color, ink, options = {}) =>
      screenPrint(map, rect, {
        color,
        // As tintas trocaram de papel: sem isto a imagem sairia em negativo.
        ink: isLight === (ink === "light") ? "dark" : "light",
        treatment: design.treatment,
        pitch: (options.pitch ?? 2.5) * (draft ? 1.8 : 1),
        shape: options.shape,
        crop: {
          zoom: design.imageZoom * (options.extraZoom ?? 1),
          x: design.imageX,
          y: design.imageY,
        },
      }),
    cutout: (rect, color, shape) =>
      silhouette(
        map,
        rect,
        color,
        { zoom: design.imageZoom, x: design.imageX, y: design.imageY },
        shape,
      ),
    isPhoto: photo !== null,
    flip: ((seed * 7919) >>> 3) % 2 === 1,
    add: (id, label, box, content, fields) => {
      const offset = offsets[id] ?? { x: 0, y: 0 };
      parts.push({ id, label, ...box, fields });
      markup +=
        offset.x === 0 && offset.y === 0
          ? content
          : `<g transform="translate(${offset.x},${offset.y})">${content}</g>`;
    },
  };
  COMPOSERS[design.composition](kit);

  if (design.wear > 0 && !draft) {
    const id = `wear${code}`;
    markup = `<defs>${wearMask(id, design.wear, seed)}</defs><g mask="url(#${id})">${markup}</g>`;
  }
  return { markup, parts };
}
