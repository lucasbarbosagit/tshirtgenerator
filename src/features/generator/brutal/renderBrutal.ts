import { collectParts, type AddPart, type StyleArt } from "../art";
import { type Fabric } from "../shirtColors";
import {
  getPalette,
  type BrutalDesign,
  type CompositionId,
  type Palette,
} from "./design";
import { type CutoutImage } from "../bootleg/renderBootleg";
import { getContrast } from "../customColor";
import { drawIcon } from "../print/icons";
import { warpedGrid } from "../print/graphics";
import { getImage, getLooseImage } from "../print/imagery";
import { LETTERS } from "../letters";
import { drawText, inkWidth, setText } from "../letters/setText";
import { drawComputer } from "./computer";
import {
  barcode,
  block,
  checker,
  frame,
  hazard,
  plusRow,
  rule,
  tag,
} from "./marks";
import {
  screenPrint,
  silhouette,
  type CutShape,
  type Rect,
  type ToneMap,
} from "../print/tone";
import {
  balanceLines,
  fitBlock,
  fitText,
  lineOfHeight,
  micro,
  microBlock,
  microWidth,
  wrapMicro,
  type TypeStyle,
} from "./type";

export interface BrutalInput {
  design: BrutalDesign;
  seed: number;
  /** Assinatura; vazia quando a pessoa escolhe "sem marca". */
  brand: string;
  photo: ToneMap | null;
  /** A mesma foto sem fundo, quando a composicao pede. */
  cutouts?: CutoutImage[];
  fabric: Fabric;
  /** Versao leve para miniaturas. */
  draft?: boolean;
}

interface Kit {
  title: string;
  phrase: string;
  /** A frase como a pessoa escreveu, para a letra manuscrita. */
  script: string;
  brand: string;
  note: string;
  seal: string;
  labels: string[];
  /** Os tres icones da arte; vazio quando a pessoa tira um. */
  icon: (index: number, cx: number, cy: number, r: number, color: string) => string;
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
  /** Foto com fundo, que ocupa o quadro inteiro. */
  isPhoto: boolean;
  /** Foto da pessoa, ja sem fundo. */
  isCutout: boolean;
  /** Desenho deitado, que pede a largura toda. */
  isWide: boolean;
  /** Variacao sorteada pela seed: 0 ou 1. */
  flip: boolean;
  /** Cor clara demais para ficar solta no tecido branco. */
  isPale: boolean;
  /** Tinta que se le em cima da cor de destaque. */
  onAccent: string;
  /** Fundo de cor da imagem. */
  accentBlock: (rect: Rect) => string;
  imageOnAccent: (rect: Rect, options?: Parameters<Kit["image"]>[3]) => string;
  add: AddPart;
  /** Sem frase, a peca some em vez de repetir o titulo. */
  addPhrase: (box: Rect, markup: string) => void;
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
      ? k.accentBlock(imageRect) +
          k.imageOnAccent(imageRect)
      : k.image(imageRect, c.light, "light"),
  );

  const bar = { x: 18, y: 374, w: 262, h: 38 };
  k.addPhrase(
    bar,
    block(bar.x, bar.y, bar.w, bar.h, onColor ? c.light : c.accent) +
      fitBlock(
        [k.phrase],
        { x: bar.x + 10, y: bar.y + 11, w: bar.w - 20, h: 16 },
        k.type(onColor ? c.dark : k.onAccent, { font: "archivo" }),
        { maxTall: 1.4 },
      ).markup,
  );

  k.add("barcode", "Código de barras", { x: 18, y: 424, w: 96, h: 28 }, barcode(18, 424, 96, 28, c.light, k.code));
  k.add("code", "Número", { x: 18, y: 455, w: 60, h: 10 }, micro(`Nº ${k.code}`, 18, 463, 8, c.light));
  k.add("note", "Texto pequeno", { x: 128, y: 422, w: 140, h: 42 }, microBlock(k.note, { x: 128, y: 422, w: 140, h: 42 }, 7, c.light), ["note"]);
  k.add("icon", "Ícone", { x: 282, y: 424, w: 36, h: 36 }, k.icon(0, 300, 442, 18, k.isPale ? c.light : c.accent), ["icons.0"]);
  k.add("brand", "Assinatura", { x: 326, y: 434, w: 56, h: 22 }, lineOfHeight(k.brand, 382, 453, 15, 56, k.type(c.light), "end"), ["brand"]);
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
  // Sem frase, a imagem ocupa a lateral tambem.
  const imageRect = { x: 48, y: 46, w: k.phrase ? 244 : 304, h: titleRect.y - 58 };

  k.add("paper", "Papel", paper, block(paper.x, paper.y, paper.w, paper.h, c.light));
  k.add(
    "image",
    "Imagem",
    imageRect,
      (c.accent === c.light
        ? ""
        : block(imageRect.x, imageRect.y, imageRect.w, imageRect.h, c.accent)) +
      k.imageOnAccent(imageRect) +
      frame(imageRect.x, imageRect.y, imageRect.w, imageRect.h, c.dark, 2),
  );

  k.add("code", "Número", { x: 48, y: 24, w: 80, h: 14 }, micro(`Nº ${k.code}`, 48, 35, 10, c.dark));
  k.add("brand", "Assinatura", { x: 192, y: 24, w: 100, h: 14 }, micro(k.brand || k.seal, 292, 35, 10, c.dark, "end"), k.brand ? ["brand"] : ["seal", "brand"]);
  k.add("icon", "Ícone", { x: 318, y: 22, w: 20, h: 20 }, k.icon(0, 328, 32, 9, c.dark), ["icons.0"]);

  // Coluna lateral: frase na vertical, como lombada de revista.
  const spine = { x: 300, y: 46, w: 52, h: imageRect.h };
  const rotated = fitText(
    k.phrase,
    2,
    { x: 0, y: 0, w: spine.h - 20, h: spine.w - 18 },
    k.type(c.light, { font: "anton" }),
    { gap: 4, maxTall: 1.5 },
  );
  k.addPhrase(
    spine,
    block(spine.x, spine.y, spine.w, spine.h, c.dark) +
      `<g transform="translate(${spine.x + spine.w - (spine.w - rotated.height) / 2},${spine.y + 10}) rotate(90)">${rotated.markup}</g>`,
  );

  const footY = titleRect.y + title.height + 10;
  k.add(
    "title",
    "Título",
    { ...titleRect, h: title.height },
    title.markup,
    ["title"],
  );
  const footH = 456 - footY;
  k.add("rule", "Fio", { x: 48, y: footY - 2, w: 304, h: 4 }, rule(48, footY, 352, footY, c.dark, 2.5));
  k.add("note", "Texto pequeno", { x: 48, y: footY + 5, w: 184, h: footH - 3 }, microBlock(k.note, { x: 48, y: footY + 5, w: 184, h: footH }, 6.6, c.dark), ["note"]);
  k.add("barcode", "Código de barras", { x: 250, y: footY + 8, w: 102, h: Math.min(24, 452 - footY) }, barcode(250, footY + 8, 102, Math.min(24, 452 - footY), c.dark, k.code));
}

function grade(k: Kit) {
  const { colors: c } = k;
  const lines = balanceLines(k.title, 1);
  const titleRect = { x: 24, y: 16, w: 352, h: 70 };
  const title = fitBlock(lines, titleRect, k.type(c.light), { maxTall: 1.6 });
  k.add("title", "Título", { ...titleRect, h: title.height }, title.markup, ["title"]);

  const phraseY = titleRect.y + title.height + 8;
  k.addPhrase(
    { x: 24, y: phraseY, w: 352, h: 16 },
    micro(k.phrase.toUpperCase(), 24, phraseY + 11, Math.min(10.5, 340 / (Math.max(1, k.phrase.length) * 0.612)), c.light),
  );

  const top = k.phrase ? phraseY + 24 : phraseY + 4;
  const gap = 7;
  const cols = 3;
  const rows = 3;
  const cellW = (352 - gap * (cols - 1)) / cols;
  const cellH = (432 - top - gap * (rows - 1)) / rows;
  const area = { x: 24, y: top, w: 352, h: 432 - top };
  // Duas celulas viram blocos graficos; as outras formam a imagem inteira.
  const solid = k.flip ? [2, 6] : [0, 8];
  const tiles: { x: number; y: number; first: boolean }[] = [];
  let clip = "";
  for (let i = 0; i < cols * rows; i += 1) {
    const x = area.x + (i % cols) * (cellW + gap);
    const y = area.y + Math.floor(i / cols) * (cellH + gap);
    if (!solid.includes(i)) {
      clip += block(x, y, cellW, cellH, "#fff");
      continue;
    }
    tiles.push({ x, y, first: i === solid[0] });
  }
  const clipId = `grade${k.code}`;
  k.add(
    "image",
    "Imagem",
    area,
    `<defs><clipPath id="${clipId}">${clip}</clipPath></defs>` +
      `<g clip-path="url(#${clipId})">${
        k.isPhoto ? "" : block(area.x, area.y, area.w, area.h, c.light)
      }${k.isPhoto ? k.image(area, c.light, "light") : k.image(area, c.dark, "dark")}</g>`,
  );
  tiles.forEach(({ x, y, first }, i) =>
    k.add(
      `tile${i}`,
      `Quadro ${i + 1}`,
      { x, y, w: cellW, h: cellH },
      block(x, y, cellW, cellH, first ? c.accent : c.light) +
        k.icon(i, x + cellW / 2, y + cellH / 2, Math.min(cellW, cellH) * 0.36, first ? k.onAccent : c.dark),
      [`icons.${i}`],
    ),
  );

  k.add("barcode", "Código de barras", { x: 24, y: 443, w: 80, h: 20 }, barcode(24, 443, 80, 20, c.light, k.code));
  k.add("code", "Número", { x: 114, y: 444, w: 50, h: 9 }, micro(`Nº ${k.code}`, 114, 451, 8, c.light));
  k.add("seal", "Selo", { x: 114, y: 455, w: 80, h: 9 }, micro(k.seal, 114, 462, 8, c.light), ["seal"]);
  k.add("marks", "Cruzetas", { x: 207, y: 448, w: 62, h: 10 }, plusRow(212, 453, 5, 13, c.accent));
  k.add("brand", "Assinatura", { x: 286, y: 442, w: 90, h: 22 }, lineOfHeight(k.brand, 376, 462, 17, 90, k.type(c.light), "end"), ["brand"]);
}

/** Computador antigo com a imagem na tela, sobre uma malha torta. */
function tela(k: Kit) {
  const { colors: c } = k;
  const titleRect = { x: 24, y: 40, w: 352, h: 84 };
  const title = fitText(k.title, 2, titleRect, k.type(c.light), { maxTall: 1.5, maxFlat: 0.5 });
  const top = titleRect.y + title.height + 14;
  const floor = 388;

  const grid = { x: 26, y: top - 6, w: 348, h: floor + 10 - top };
  k.add("grid", "Malha", grid, warpedGrid(grid, c.light, 26, 0.9));

  // A maquina tem proporcao fixa e cresce ate encher o espaco.
  const scale = Math.min((floor - top) / 250, 1.12);
  const machine = drawComputer(200, floor, scale, { light: c.light, dark: c.dark });
  const burstR = 84 * scale;
  const burst = { x: machine.box.x + 226 * scale, y: Math.max(top, machine.box.y - 12 * scale) };
  k.add(
    "burst",
    "Explosão",
    { x: burst.x - burstR, y: burst.y, w: burstR * 2, h: burstR * 2 },
    k.icon(0, burst.x, burst.y + burstR, burstR, c.accent),
    ["icons.0"],
  );
  k.add("computer", "Computador", machine.box, machine.markup);
  k.add(
    "image",
    "Imagem na tela",
    machine.screen,
    block(machine.screen.x, machine.screen.y, machine.screen.w, machine.screen.h, c.accent) +
      k.imageOnAccent(machine.screen, { pitch: 2 }),
  );
  k.add("title", "Título", { ...titleRect, h: title.height }, title.markup, ["title"]);

  const oval = (text: string, cx: number) => {
    const w = Math.max(64, microWidth(text, 8.5) + 24);
    return {
      box: { x: cx < 200 ? 24 : 376 - w, y: 14, w, h: 19 },
      draw: (x: number) =>
        `<rect x="${x + 1}" y="15" width="${w - 2}" height="17" rx="8.5" fill="none" stroke="${c.light}" stroke-width="1.8"/>` +
        micro(text, x + w / 2, 26.6, 8.5, c.light, "middle"),
    };
  };
  const code = oval(`Nº ${k.code}`, 0);
  k.add("code", "Número", code.box, code.draw(code.box.x));
  const name = k.brand || k.seal;
  if (name) {
    const badge = oval(name, 400);
    k.add("brand", "Assinatura", badge.box, badge.draw(badge.box.x), k.brand ? ["brand"] : ["seal", "brand"]);
  }

  // Frase manuscrita: o contraste com a letra pesada e a graca da arte.
  const phrase = k.script;
  if (phrase) {
    const setting = setText(phrase, LETTERS.script);
    const size = Math.min(340 / inkWidth(setting), 21 / setting.cap);
    const w = inkWidth(setting) * size;
    const h = (setting.bottom - setting.top) * size;
    const y = 402;
    k.addPhrase(
      { x: 200 - w / 2, y, w, h },
      `<path d="${drawText(setting, 200 - w / 2, y - setting.top * size, size)}" fill="${k.isPale ? c.light : c.accent}"/>`,
    );
  }
  // Duas linhas parecidas, sem palavra sozinha na segunda.
  let lines = wrapMicro(k.note, 300, 7.5).slice(0, 2);
  for (let w = 290; w > 120; w -= 10) {
    const next = wrapMicro(k.note, w, 7.5);
    if (next.length > lines.length) break;
    lines = next;
  }
  k.add(
    "note",
    "Texto pequeno",
    { x: 50, y: 446, w: 300, h: 22 },
    lines.map((line, i) => micro(line, 200, 454 + i * 10.5, 7.5, c.light, "middle")).join(""),
    ["note"],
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
        ? i > 0 && k.isPale
          ? k.type(c.accent, { stroke: c.light, strokeWidth: 2.6 })
          : k.type(i === 0 ? c.light : c.accent)
        : k.type(c.dark, { stroke: c.light, strokeWidth: 2.6 }),
      { maxTall: 3, maxFlat: 0.3 },
    );
    echoes += row.markup;
    used = Math.max(used, top + i * (rowH + gap) + row.height);
  }
  k.add("title", "Título", { x: 18, y: top, w: 364, h: used - top }, echoes, ["title"]);

  // Recorte de foto fica de pe na ultima linha; o desenho passa um pouco dela.
  const floor = top + (rows - 1) * (rowH + gap);
  const imageRect = k.isWide
    ? { x: 22, y: 64, w: 356, h: 304 }
    : { x: 62, y: 64, w: 276, h: k.isCutout ? floor - 64 : 304 };
  const shape: CutShape = k.isPhoto ? "circle" : "rect";
  k.add(
    "image",
    "Imagem",
    imageRect,
    k.cutout(imageRect, c.dark, shape) +
      k.image(imageRect, c.light, "light", { shape }),
  );

  const y = 428;
  k.addPhrase(
    { x: 18, y, w: 364, h: 20 },
    block(18, y, 364, 20, c.light) +
      fitBlock(
        [k.phrase],
        { x: 26, y: y + 5, w: 348, h: 10.5 },
        k.type(c.dark, { font: "archivo" }),
        { maxTall: 1 },
      ).markup,
  );
  k.add("brand", "Assinatura", { x: 18, y: y + 25, w: 110, h: 12 }, micro(k.brand || k.seal, 18, y + 34, 9, c.light), k.brand ? ["brand"] : ["seal", "brand"]);
  k.add("code", "Número", { x: 332, y: y + 25, w: 50, h: 12 }, micro(`Nº ${k.code}`, 382, y + 34, 9, c.light, "end"));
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
    k.accentBlock(hero) +
      k.imageOnAccent(hero),
  );

  // Mosaico de apoio: detalhe ampliado e blocos graficos.
  const gap = 7;
  const half = (w - gap) / 2;
  const y2 = hero.y + hero.h + gap;
  const h2 = 112;
  const detail = { x, y: y2, w: half, h: h2 };
  const cx = x + half + gap + half / 2;
  k.add(
    "detail",
    "Detalhe da imagem",
    detail,
    k.image(detail, c.light, "light", { extraZoom: 2.4, pitch: 3.4 }) +
      frame(detail.x, detail.y, detail.w, detail.h, c.light, 2),
  );
  k.add(
    "tile",
    "Quadro",
    { x: x + half + gap, y: y2, w: half, h: h2 },
    block(x + half + gap, y2, half, h2, c.light) +
      k.icon(0, cx, y2 + h2 / 2, Math.min(half, h2) * 0.4, c.dark),
    ["icons.0"],
  );

  const y3 = y2 + h2 + gap;
  const h3 = 464 - y3;
  const strip = Math.min(56, w * 0.24);
  k.add("checker", "Xadrez", { x, y: y3, w: strip, h: h3 }, checker(x, y3, Math.round(strip / (h3 / 5)), 5, h3 / 5, c.accent));
  k.addPhrase(
    { x: x + strip + 10, y: y3, w: w - strip - 10, h: h3 - 16 },
      fitText(
        k.phrase,
        2,
        { x: x + strip + 10, y: y3 + 1, w: w - strip - 10, h: h3 - 18 },
        k.type(c.light, { font: "archivo" }),
        { gap: 4, maxTall: 1.3 },
      ).markup,
  );
  k.add(
    "brand",
    "Assinatura",
    { x: x + strip + 10, y: 456, w: w - strip - 10, h: 10 },
    micro(`${k.brand ? `${k.brand} ` : ""}Nº ${k.code}`, x + strip + 10, 464, 7.5, c.light),
    ["brand"],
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
    k.type(k.onAccent),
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
  const phraseH = k.phrase ? 40 : 0;
  const bottom = 436 - phraseH;
  const side = 104;
  // O assunto invade o painel do titulo; foto fica dentro do quadro.
  const overlap = k.isPhoto ? 0 : k.isCutout ? 12 : 34;
  const room = 364 - side - 10;
  const height = bottom - top + overlap;
  // Recorte inteiro (proporcao 5:6), sem decepar o assunto.
  const width = k.isPhoto || k.isCutout || k.isWide ? room : Math.min(room, (height * 5) / 6);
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
  k.labels.forEach((label, i) => {
    const y = top + i * (boxH + 7);
    // Sem legenda, o icone fica no meio do quadro e cresce.
    const r = Math.min(label ? 24 : 32, boxH * (label ? 0.3 : 0.36));
    k.add(
      `notice${i}`,
      `Aviso ${i + 1}`,
      { x: 18, y, w: side, h: boxH },
      frame(19, y + 1, side - 2, boxH - 2, c.light, 2) +
        k.icon(i, 18 + side / 2, y + boxH / 2 - (label ? 6 : 0), r, c.light) +
        micro(label, 18 + side / 2, y + boxH - 7, 8.5, c.light, "middle"),
      [`labels.${i}`, `icons.${i}`],
    );
  });

  const phraseY = bottom + 10;
  const signature = `${k.brand ? `${k.brand} ` : ""}Nº ${k.code}`;
  k.addPhrase(
    { x: 18, y: phraseY, w: 364, h: 28 },
    fitBlock(
      [k.phrase],
      { x: 18, y: phraseY, w: 364, h: 24 },
      k.type(c.light, { font: "anton" }),
      { maxTall: 1.5, maxFlat: 0.5 },
    ).markup,
  );
  const tagX = 382 - microWidth(signature, 9) - 10.8;
  k.add("stripes2", "Faixa de baixo", { x: 18, y: 446, w: tagX - 29.2, h: 18 }, hazard(18, 446, tagX - 29.2, 18, c.accent, 20));
  k.add("brand", "Assinatura", { x: tagX, y: 446, w: 382 - tagX, h: 18 }, tag(signature, tagX, 447, 9, c.light, c.dark), ["brand"]);
}

const COMPOSERS: Record<CompositionId, (kit: Kit) => void> = {
  monolito,
  poster,
  grade,
  tela,
  eco,
  torre,
  alerta,
};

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

const fitted = new WeakMap<ToneMap, ToneMap>();

/** Sempre o mesmo objeto por recorte, para a reticula pronta valer de novo. */
function fitCutout({ tone, cuts }: CutoutImage): ToneMap {
  let map = fitted.get(tone);
  if (!map) {
    map = { ...tone, fit: cuts.bottom ? "bottom" : "center" };
    fitted.set(tone, map);
  }
  return map;
}

/** Solta por cima das letras ou dentro de um quadro, a imagem muda de corte. */
const getOwnImage = ({ image, composition }: BrutalDesign) =>
  composition === "eco" || composition === "alerta"
    ? getLooseImage(image)
    : getImage(image);

export function renderBrutal({
  design,
  seed,
  brand,
  photo,
  cutouts = [],
  fabric,
  draft = false,
}: BrutalInput): StyleArt {
  const cut = photo ? cutouts.at(0) : undefined;
  const map = cut ? fitCutout(cut) : (photo ?? getOwnImage(design));
  const palette = getPalette(design.palette);
  const isLight = fabric === "light";
  const colors = isLight ? invertPalette(palette) : palette;
  const code = String(seed).padStart(5, "0");
  const { parts, add } = collectParts();
  // No tecido branco, branco sobre limao ou ciano nao se le: ali vai preto.
  const isBlackOnAccent =
    isLight && getContrast(colors.accent, "#ffffff") < 2.6;

  const kit: Kit = {
    title: design.title.trim().toUpperCase() || "SEM TÍTULO",
    phrase: design.phrase.trim().toUpperCase(),
    script: design.phrase.trim(),
    brand: brand.trim().toUpperCase(),
    note: design.note.trim(),
    seal: design.seal.trim().toUpperCase(),
    labels: design.labels.map((label) => label.trim().toUpperCase()),
    icon: (index, cx, cy, r, color) => {
      const id = design.icons[index];
      return id === "none" ? "" : drawIcon(id, cx, cy, r, color);
    },
    code,
    colors,
    type: (fill, extra) => ({ font: design.font, fill, ...extra }),
    image: (rect, color, ink, options = {}) =>
      // Nos pontos, preto e falta de tinta: o fundo mantido viraria tecido.
      (photo && !cut && design.backdrop === "keep" && ink === "light" && options.shape !== "circle"
        ? block(rect.x + 0.8, rect.y + 0.8, rect.w - 1.6, rect.h - 1.6, colors.dark)
        : "") +
      screenPrint(map, rect, {
        color,
        // As tintas trocaram de papel: sem isto a imagem sairia em negativo.
        ink: isLight === (ink === "light") ? "dark" : "light",
        treatment: design.treatment,
        pitch: (options.pitch ?? 2.5) * (draft ? 1.8 : 1),
        shape: options.shape,
        isDraft: draft,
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
    isPhoto: photo !== null && !cut,
    isCutout: cut !== undefined,
    isWide: !photo && map.width > map.height,
    flip: ((seed * 7919) >>> 3) % 2 === 1,
    isPale: isLight && getContrast(colors.accent, "#ffffff") < 1.7,
    onAccent: isBlackOnAccent ? colors.light : colors.dark,
    accentBlock: ({ x, y, w, h }) => {
      // A foto cobre tudo: um fundo do mesmo tamanho vazaria como contorno.
      const isFull = photo ? !cut : design.image === "eye";
      const inset = isFull ? 0.8 : 0;
      return block(x + inset, y + inset, w - inset * 2, h - inset * 2, colors.accent);
    },
    imageOnAccent: (rect, options) =>
      isBlackOnAccent
        ? kit.image(rect, colors.light, "light", options)
        : kit.image(rect, colors.dark, "dark", options),
    add,
    addPhrase: (box, content) => {
      if (design.phrase.trim()) add("phrase", "Frase", box, content, ["phrase"]);
    },
  };
  COMPOSERS[design.composition](kit);

  return { parts, wear: draft ? 0 : design.wear };
}
