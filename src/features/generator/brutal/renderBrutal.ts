import { collectParts, type AddPart, type StyleArt } from "../art";
import { type Fabric } from "../shirtColors";
import {
  getPalette,
  splitVoice,
  type BrutalDesign,
  type CompositionId,
  type Palette,
} from "./design";
import { type CutoutImage } from "../bootleg/renderBootleg";
import { getContrast } from "../customColor";
import { drawIcon } from "../print/icons";
import { drawPair, warpedGrid } from "../print/graphics";
import { LETTERS } from "../letters";
import { drawText, inkWidth, setText } from "../letters/setText";
import { drawComputer, drawFace, type FaceId } from "./computer";
import { fitCutout, getFocus, getFramed, getLoose, isWholeOnly } from "./images";
import {
  barcode,
  block,
  checker,
  frame,
  hazard,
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
  /** Linhas que o titulo pode ter: palavra curta sozinha sairia enorme. */
  titleLines: number;
  phrase: string;
  /** Titulo e frase como a pessoa escreveu, para a letra manuscrita. */
  titleText: string;
  script: string;
  /** Cara do computador; sem ela, a tela mostra a imagem. */
  face: FaceId | null;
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
  /** Figura inteira em duas tintas, com a clara cobrindo o que esta atras. */
  figure: (rect: Rect) => string;
  /** Foto com fundo, que ocupa o quadro inteiro. */
  isPhoto: boolean;
  /** Foto da pessoa, ja sem fundo. */
  isCutout: boolean;
  /** Figura que comeca no canto de cima, e nao no meio. */
  isCornered: boolean;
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
  // A figura solta invade o titulo; no quadro cheio ela aparece de perto.
  const isLoose = !k.isPhoto && !k.flip;
  const titleRect = { x: 18, y: 16, w: 364, h: isLoose ? 128 : 160 };
  const title = fitText(k.title, k.titleLines, titleRect, k.type(c.light), {
    maxTall: 1.7,
  });
  k.add("title", "Título", { ...titleRect, h: title.height }, title.markup, ["title"]);

  const top = titleRect.y + title.height + 12;
  const imageRect = { x: 18, y: top, w: 364, h: 412 - top };
  if (isLoose) {
    k.add("block", "Bloco de cor", imageRect, block(imageRect.x, imageRect.y, imageRect.w, imageRect.h, c.accent));
    const rise = 12 + Math.min(34, title.height * 0.3);
    const figureRect = { ...imageRect, y: top - rise, h: imageRect.h + rise };
    k.add("image", "Imagem", figureRect, k.figure(figureRect));
  } else {
    k.add(
      "image",
      "Imagem",
      imageRect,
      k.flip
        ? k.accentBlock(imageRect) + k.imageOnAccent(imageRect)
        : k.image(imageRect, c.light, "light"),
    );
  }

  const bar = { x: 18, y: 384, w: 262, h: 38 };
  const isLightBar = k.flip || isLoose;
  k.addPhrase(
    bar,
    block(bar.x, bar.y, bar.w, bar.h, isLightBar ? c.light : c.accent) +
      fitBlock(
        [k.phrase],
        { x: bar.x + 10, y: bar.y + 11, w: bar.w - 20, h: 16 },
        k.type(isLightBar ? c.dark : k.onAccent, { font: "archivo" }),
        { maxTall: 1.4 },
      ).markup,
  );
  footer(k, 18, 434);
}

/** Texto pequeno em ate tres linhas parecidas. */
const noteLines = (text: string, x: number, y: number, w: number, size: number, fill: string) =>
  balanceNote(text, w, size, 3)
    .map((line, i) => micro(line, x, y + size + i * size * 1.35, size, fill))
    .join("");

/** Rodape curto: o fato sobre a figura de um lado, a assinatura do outro. */
function footer(k: Kit, x: number, y: number) {
  const { light } = k.colors;
  const right = 400 - x;
  k.add("note", "Texto pequeno", { x, y, w: 212, h: 32 }, noteLines(k.note, x, y, 212, 7.6, light), ["note"]);
  k.add("brand", "Assinatura", { x: right - 100, y, w: 100, h: 17 }, lineOfHeight(k.brand, right, y + 16, 15, 100, k.type(light), "end"), ["brand"]);
  k.add("code", "Número", { x: right - 60, y: y + 20, w: 60, h: 10 }, micro(`Nº ${k.code}`, right, y + 28, 8, light, "end"));
}

function poster(k: Kit) {
  const { colors: c } = k;
  const paper = { x: 36, y: 14, w: 328, h: 452 };
  const lines = balanceLines(k.title, k.titleLines);
  const titleRect = {
    x: paper.x + 12,
    y: lines.length > 1 ? 336 : 366,
    w: paper.w - 24,
    h: lines.length > 1 ? 84 : 54,
  };
  const title = fitBlock(lines, titleRect, k.type(c.dark), { maxFlat: 0.45 });
  // Sem frase, a imagem ocupa a lateral tambem.
  const imageRect = { x: 48, y: 46, w: k.phrase ? 244 : 304, h: titleRect.y - 58 };
  // Solta, a figura passa por cima da moldura e o papel aparece nos claros.
  const isLoose = !k.isPhoto && !k.flip && !k.isWide;
  // As maos comecam no canto, em cima do numero: ficam dentro da moldura.
  const rise = isLoose && !k.isCornered ? 24 : 0;
  const figureRect = { x: imageRect.x, y: imageRect.y - rise, w: imageRect.w, h: imageRect.h + rise };

  k.add("paper", "Papel", paper, block(paper.x, paper.y, paper.w, paper.h, c.light));
  k.add("code", "Número", { x: 48, y: 24, w: 80, h: 14 }, micro(`Nº ${k.code}`, 48, 35, 10, c.dark));
  k.add("brand", "Assinatura", { x: 252, y: 24, w: 100, h: 14 }, micro(k.brand || k.seal, 352, 35, 10, c.dark, "end"), k.brand ? ["brand"] : ["seal", "brand"]);
  const border = frame(imageRect.x, imageRect.y, imageRect.w, imageRect.h, c.dark, 2);
  const base =
    c.accent === c.light
      ? ""
      : block(imageRect.x, imageRect.y, imageRect.w, imageRect.h, c.accent);
  k.add(
    "image",
    "Imagem",
    figureRect,
    isLoose ? base + border + k.figure(figureRect) : base + k.imageOnAccent(imageRect) + border,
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
  k.add("note", "Texto pequeno", { x: 48, y: footY + 5, w: 184, h: footH - 3 }, noteLines(k.note, 48, footY + 5, 190, 6.6, c.dark), ["note"]);
  k.add("barcode", "Código de barras", { x: 250, y: footY + 8, w: 102, h: Math.min(24, 452 - footY) }, barcode(250, footY + 8, 102, Math.min(24, 452 - footY), c.dark, k.code));
}

function grade(k: Kit) {
  const { colors: c } = k;
  const lines = balanceLines(k.title, 1);
  const titleRect = { x: 24, y: 16, w: 352, h: 84 };
  const title = fitBlock(lines, titleRect, k.type(c.light), { maxTall: 1.6 });
  k.add("title", "Título", { ...titleRect, h: title.height }, title.markup, ["title"]);

  const top = titleRect.y + title.height + 12;
  const gap = 7;
  const cols = 3;
  const rows = 3;
  const area = { x: 24, y: top, w: 352, h: 426 - top };
  const cellW = (area.w - gap * (cols - 1)) / cols;
  const cellH = (area.h - gap * (rows - 1)) / rows;
  const cell = (index: number): Rect => ({
    x: area.x + (index % cols) * (cellW + gap),
    y: area.y + Math.floor(index / cols) * (cellH + gap),
    w: cellW,
    h: cellH,
  });
  // Um quadro mostra o detalhe na cor e outro leva a frase; o resto e a imagem.
  const [detailAt, phraseAt] = k.flip ? [2, 6] : [0, 8];
  let clip = "";
  for (let i = 0; i < cols * rows; i += 1) {
    if (i === detailAt || (i === phraseAt && k.phrase)) continue;
    const { x, y, w, h } = cell(i);
    clip += block(x, y, w, h, "#fff");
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
  const detail = cell(detailAt);
  k.add(
    "tile0",
    "Detalhe da imagem",
    detail,
    // Em uma cor so, o detalhe se separa por sair invertido.
    c.accent === c.light && !k.isPhoto
      ? k.image(detail, c.light, "light", { extraZoom: 1.7 }) +
          frame(detail.x + 1, detail.y + 1, detail.w - 2, detail.h - 2, c.light, 2)
      : k.accentBlock(detail) + k.imageOnAccent(detail, { extraZoom: 1.7 }),
  );
  const note = cell(phraseAt);
  const inner = { x: note.x + 9, y: note.y + 9, w: note.w - 18, h: note.h - 18 };
  const phrase = fitText(k.phrase, 4, inner, k.type(c.dark, { font: "archivo" }), { gap: 4, maxTall: 1.5, maxFlat: 0.6 });
  k.addPhrase(
    note,
    block(note.x, note.y, note.w, note.h, c.light) +
      `<g transform="translate(0,${((inner.h - phrase.height) / 2).toFixed(2)})">${phrase.markup}</g>`,
  );
  footer(k, 24, 436);
}

/**
 * Computador antigo que fala: cursiva e letra pesada em cima e embaixo, malha
 * solta atras de tudo e a cara dele na tela.
 */
function tela(k: Kit) {
  const { colors: c } = k;
  const ink = k.isPale ? c.light : c.accent;
  const [soft, loud] = splitVoice(k.titleText);
  const [softEnd, loudEnd] = splitVoice(k.script);

  /** Letra pesada com a cursiva montada na borda de cima. */
  const voice = (small: string, big: string, y: number, maxH: number, cap: number) => {
    const w = 352;
    const block = fitBlock([big.toUpperCase()], { x: 0, y: 0, w, h: maxH }, k.type(c.light), { maxTall: 1.35, maxFlat: 0.55 });
    const bigX = 200 - block.width / 2;
    let markup = "";
    let halo = "";
    let bigY = y;
    let left = bigX;
    let right = bigX + block.width;
    if (small) {
      const setting = setText(small, LETTERS.script);
      const size = Math.min(236 / inkWidth(setting), cap / setting.cap);
      const smallW = inkWidth(setting) * size;
      const smallH = (setting.bottom - setting.top) * size;
      const x = 200 - smallW / 2;
      const path = drawText(setting, x, y - setting.top * size, size);
      markup = `<path d="${path}" fill="${ink}"/>`;
      halo = `<path d="${path}" fill="#000" stroke="#000" stroke-width="7" stroke-linejoin="round"/>`;
      bigY = y + smallH * 0.8;
      left = Math.min(left, x);
      right = Math.max(right, x + smallW);
    }
    const draw = (fill: string, stroke?: string) =>
      `<g transform="translate(${bigX.toFixed(1)},${bigY.toFixed(1)})">${
        fitBlock([big.toUpperCase()], { x: 0, y: 0, w, h: maxH }, k.type(fill, stroke ? { stroke, strokeWidth: 10 } : {}), { maxTall: 1.35, maxFlat: 0.55 }).markup
      }</g>`;
    return {
      box: { x: left, y, w: right - left, h: bigY + block.height - y },
      bottom: bigY + block.height,
      small: markup,
      halo,
      big: draw(c.light),
      clear: draw("#000", "#000") + halo,
    };
  };

  const head = voice(soft, loud, 14, 66, 30);
  // O rodape e montado de baixo para cima.
  const lines = k.note ? balanceNote(k.note, 330, 8) : [];
  const badgeY = 455;
  const noteTop = badgeY - 8 - lines.length * 11.5;
  const probe = k.script ? voice(softEnd, loudEnd, 0, 40, 22) : null;
  const foot = probe && voice(softEnd, loudEnd, noteTop - 8 - probe.bottom, 40, 22);
  const top = head.bottom + 14;
  const floor = (foot ? foot.box.y : noteTop) - 8;

  const scale = Math.min((floor - top) / 250, 1.16);
  const machine = drawComputer(194, floor, scale, { light: c.light, dark: c.dark });
  const grid = { x: 22, y: head.bottom - 16, w: 356, h: (foot ? foot.box.y + 26 : floor + 2) - head.bottom + 16 };
  k.add("grid", "Malha", grid, warpedGrid(grid, c.light, 21, 0.75), undefined, {
    cutBy: [
      { id: "title", halo: head.clear },
      ...(foot ? [{ id: "phrase", halo: foot.clear }] : []),
    ],
  });
  const burst = { x: machine.box.x + 236 * scale, y: machine.box.y + 66 * scale };
  const burstR = Math.min(88 * scale, 396 - burst.x);
  k.add(
    "burst",
    "Explosão",
    { x: burst.x - burstR, y: burst.y - burstR, w: burstR * 2, h: burstR * 2 },
    k.icon(0, burst.x, burst.y, burstR, ink),
    ["icons.0"],
  );
  k.add("computer", "Computador", machine.box, machine.markup);
  const { screen } = machine;
  k.add(
    "image",
    k.face ? "Cara" : "Imagem na tela",
    screen,
    k.face
      ? drawFace(k.face, screen, c.light)
      : block(screen.x, screen.y, screen.w, screen.h, c.accent) + k.imageOnAccent(screen, { pitch: 2 }),
  );
  const sideY = (top + floor) / 2 + 24;
  k.add(
    "sparkles",
    "Brilhos",
    { x: 10, y: sideY - 11, w: 380, h: 22 },
    drawPair("burst", 200, sideY, 178, 11, c.light),
  );
  k.add("title", "Título", head.box, cutOut("title-gap", head.big, head.halo) + head.small, ["title"]);
  if (foot) {
    k.addPhrase(foot.box, cutOut("phrase-gap", foot.big, foot.halo) + foot.small);
  }
  k.add(
    "note",
    "Texto pequeno",
    { x: 30, y: noteTop - 2, w: 340, h: lines.length * 11.5 + 2 },
    lines.map((line, i) => micro(line, 200, noteTop + 7 + i * 11.5, 8, c.light, "middle")).join(""),
    ["note"],
  );

  const oval = (text: string, x: number, y: number) => {
    const w = Math.max(66, microWidth(text, 8.5) + 26);
    const left = x < 200 ? x : x > 200 ? x - w : x - w / 2;
    return {
      box: { x: left, y, w, h: 21 },
      markup:
        `<rect x="${(left + 1).toFixed(1)}" y="${y + 1}" width="${(w - 2).toFixed(1)}" height="19" rx="${(w / 2 - 1).toFixed(1)}" ry="9.500" fill="none" stroke="${c.light}" stroke-width="1.6"/>` +
        micro(text, left + w / 2, y + 13.4, 8.5, c.light, "middle"),
    };
  };
  const badge = oval(`${k.brand ? `${k.brand} ` : ""}Nº ${k.code}`, 200, badgeY);
  k.add("brand", "Assinatura", badge.box, badge.markup, ["brand"]);
}

/** Recorta das letras pesadas o contorno da cursiva que passa por cima. */
const cutOut = (id: string, markup: string, halo: string) =>
  halo
    ? `<defs><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="480"><rect width="400" height="480" fill="#fff"/>${halo}</mask></defs><g mask="url(#${id})">${markup}</g>`
    : markup;

/** Linhas parecidas, sem palavra sozinha na ultima. */
function balanceNote(text: string, width: number, size: number, max = 2) {
  let lines = wrapMicro(text, width, size).slice(0, max);
  for (let w = width - 10; w > 120; w -= 10) {
    const next = wrapMicro(text, w, size);
    if (next.length > lines.length) break;
    lines = next;
  }
  return lines;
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
    : k.isPhoto
      ? { x: 62, y: 64, w: 276, h: 304 }
      : { x: 40, y: 50, w: 320, h: floor + (k.isCutout ? 0 : 22) - 50 };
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
  // Palavra curta entra uma vez so, gigante: a letra larga preenche a altura.
  const isShort = k.title.length <= 6;
  const title = fitText(
    k.title,
    isShort ? 1 : k.titleLines,
    { x: 0, y: 0, w: column.h, h: column.w },
    k.type(c.light, isShort ? { font: "archivo" } : {}),
    { gap: 6, maxTall: 1.5, maxFlat: isShort ? 0.4 : 0.5 },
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
  const lines = balanceLines(k.title, k.titleLines);
  const panel = { x: 18, y: 42, w: 364, h: lines.length > 1 ? 156 : 122 };
  const title = fitText(
    k.title,
    k.titleLines,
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

export function renderBrutal({
  design,
  seed,
  brand,
  photo,
  cutouts = [],
  fabric,
  draft = false,
}: BrutalInput): StyleArt {
  const cut = design.photoId && photo ? cutouts.at(0) : undefined;
  // Sem foto da pessoa, `photo` traz o arquivo da figura.
  const isOwn = design.photoId === null;
  const own = design.image;
  const map = isOwn ? getFramed(own, photo) : (photo ?? getFramed("skull", null));
  const loose = isOwn
    ? getLoose(own, photo)
    : cut
      ? fitCutout(cut.tone, cut.cuts.bottom)
      : map;
  const isLooseLayout =
    design.composition === "eco" || design.composition === "alerta";
  const main = cut || (isOwn && isLooseLayout) ? loose : map;
  const focus = isOwn ? getFocus(own) : 0;
  const palette = getPalette(design.palette);
  const isLight = fabric === "light";
  const colors = isLight ? invertPalette(palette) : palette;
  const code = String(seed).padStart(5, "0");
  const { parts, add } = collectParts();
  // No tecido branco, branco sobre limao ou ciano nao se le: ali vai preto.
  const isBlackOnAccent =
    isLight && getContrast(colors.accent, "#ffffff") < 2.6;

  const title = design.title.trim().toUpperCase() || "SEM TÍTULO";
  const kit: Kit = {
    title,
    titleLines: balanceLines(title, 2).some((line) => line.length < 4) ? 1 : 2,
    phrase: design.phrase.trim().toUpperCase(),
    titleText: design.title.trim() || "Sem título",
    script: design.phrase.trim(),
    face: !isOwn || design.screen === "image" ? null : design.screen,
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
      (!isOwn && photo && !cut && design.backdrop === "keep" && ink === "light" && options.shape !== "circle"
        ? block(rect.x + 0.8, rect.y + 0.8, rect.w - 1.6, rect.h - 1.6, colors.dark)
        : "") +
      screenPrint(main, rect, {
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
          y: design.imageY || focus,
        },
      }),
    cutout: (rect, color, shape) =>
      silhouette(
        main,
        rect,
        color,
        { zoom: design.imageZoom, x: design.imageX, y: design.imageY },
        shape,
      ),
    figure: (rect) => {
      const crop = { zoom: design.imageZoom, x: design.imageX, y: design.imageY };
      // No tecido claro as tintas trocam: o papel da figura e sempre o claro.
      const [paper, ink] = isLight
        ? [colors.dark, colors.light]
        : [colors.light, colors.dark];
      return (
        silhouette(loose, rect, paper, crop) +
        screenPrint(loose, rect, {
          color: ink,
          ink: "dark",
          treatment: design.treatment,
          pitch: 2.2 * (draft ? 1.8 : 1),
          isDraft: draft,
          crop,
        })
      );
    },
    isPhoto: !isOwn && photo !== null && !cut,
    isCutout: cut !== undefined,
    isCornered: isOwn && own === "hands",
    isWide: isOwn && loose.width > loose.height,
    flip:
      ((seed * 7919) >>> 3) % 2 === 1 &&
      !(isOwn && isWholeOnly(own) && design.composition !== "grade"),
    isPale: isLight && getContrast(colors.accent, "#ffffff") < 1.7,
    onAccent: isBlackOnAccent ? colors.light : colors.dark,
    accentBlock: ({ x, y, w, h }) => {
      // A foto cobre tudo: um fundo do mesmo tamanho vazaria como contorno.
      const isFull = isOwn ? own === "eye" : !cut;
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
