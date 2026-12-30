import { getFigureAccent, getFigureArch, paintMask } from "../print/figures";
import { getLooseImage } from "../print/imagery";
import { collectParts, type AddPart } from "../art";
import {
  FULL_CROP,
  screenPrint,
  silhouette,
  type Rect,
  type ToneMap,
} from "../print/tone";
import { LETTERS } from "../letters";
import { type Fabric } from "../shirtColors";
import { breakings, wrap } from "../letters/lineBreaks";
import { drawIcon } from "../print/icons";
import { drawOrbit, drawPair } from "../print/graphics";
import { stripedSun } from "../print/landscape";
import { drawText, inkWidth, setText, type Setting } from "../letters/setText";
import { setTitleText, type TitleFont } from "../letters/titleFonts";
import { letterWear } from "./letterWear";
import {
  getFigureSource,
  getFigureKind,
  getStreetPalette,
  isPrintReady,
  type StreetDesign,
  type StreetInks,
  type StreetLayout,
} from "./design";

// Regras do estilo: titulo serifado enorme, uma figura, uma linha cursiva por
// cima e um paragrafo pequeno. Tudo no eixo das costas, com uma cor so.
const CENTER = 200;
const WIDTH = 376;

export interface StreetInput {
  design: StreetDesign;
  seed: number;
  brand: string;
  photo: ToneMap | null;
  fabric: Fabric;
  draft?: boolean;
}

interface Kit {
  design: StreetDesign;
  seed: number;
  inks: StreetInks;
  fabric: Fabric;
  map: ToneMap | null;
  /** Assinatura e numero da peca. */
  code: [string, string];
  add: AddPart;
  draft: boolean;
  /** Arcanjo com cenario e moldura; so ele tem partes coloridas. */
  isEngraving: boolean;
  /** Imagem que ja vem pronta, sem reticula. */
  isReady: boolean;
}

const fill = (path: string, color: string) =>
  `<path d="${path}" fill="${color}"/>`;

/** Letras que fogem do espaco padrao do titulo. */
const TRACKING: Partial<Record<TitleFont, number>> = {
  wide: -20,
  engraved: 14,
  gothic: -6,
  script: 0,
  brush: 0,
  lobster: 0,
};

const setHook = (k: Kit, text: string) =>
  setTitleText(text, k.design.font, {
    seed: k.seed,
    tracking: TRACKING[k.design.font] ?? -12,
  });

interface Row {
  setting: Setting;
  scale: number;
  tall: number;
  baseline: number;
}

/** Figura e cursiva abrem espaco no que esta atras delas. */
const cutBy = (
  figure: { halo: string } | null,
  cursive: { halo: string } | null,
) => ({
  cutBy: [
    ...(figure ? [{ id: "figure", halo: figure.halo }] : []),
    ...(cursive ? [{ id: "cursive", halo: cursive.halo }] : []),
  ],
});

/** Titulo justificado: escolhe a quebra que chega mais perto da altura. */
function setTitle(k: Kit, target: number, maxLines: number, width = WIDTH) {
  const words = k.design.hook.trim().split(/\s+/).filter(Boolean);
  const gap = 10;
  let best: Row[] = [];
  let bestScore = Infinity;
  let bestHeight = 0;
  for (const lines of breakings(words.length > 0 ? words : ["—"])) {
    // As raizes de um letreiro de espinhos se embolam com as da linha de baixo.
    if (lines.length > (k.design.font === "thorns" ? 1 : maxLines)) continue;
    const settings = lines.map((line) => setHook(k, line));
    const scales = settings.map((setting) =>
      // Palavra curta nao estica ate virar um bloco.
      Math.min(width / inkWidth(setting), (target * 0.95) / setting.cap),
    );
    const natural = settings.reduce(
      (sum, s, i) => sum + (s.bottom - s.top) * scales[i],
      0,
    );
    const gaps = gap * (lines.length - 1);
    // As estreitas aguentam crescer um pouco na vertical.
    const { font } = k.design;
    const limit = font === "tall" ? 1.55 : font === "condensed" ? 1.35 : 1.15;
    const tall = Math.max(1, Math.min(limit, (target - gaps) / natural));
    const height = natural * tall + gaps;
    const caps = settings.map((s, i) => s.cap * scales[i]);
    const spread = Math.log(Math.max(...caps) / Math.min(...caps));
    const score =
      Math.abs(Math.log(height / target)) * 1.5 +
      Math.max(0, spread - 0.8) +
      (tall - 1) * 0.2;
    if (score >= bestScore) continue;
    bestScore = score;
    bestHeight = height;
    let y = 0;
    best = settings.map((setting, i) => {
      const row = {
        setting,
        scale: scales[i],
        tall: scales[i] * tall,
        baseline: y - setting.top * scales[i] * tall,
      };
      y += (setting.bottom - setting.top) * scales[i] * tall + gap;
      return row;
    });
  }
  const shrink = Math.min(1, (target * 1.12) / bestHeight);
  const rows = best.map((row) => ({
    setting: row.setting,
    scale: row.scale * shrink,
    tall: row.tall * shrink,
    baseline: row.baseline * shrink,
  }));
  return {
    rows,
    height: bestHeight * shrink,
    width: Math.max(...rows.map((row) => inkWidth(row.setting) * row.scale)),
    draw: (y: number) =>
      rows
        .map((row) =>
          drawText(
            row.setting,
            CENTER - (inkWidth(row.setting) * row.scale) / 2,
            y + row.baseline,
            row.scale,
            row.tall,
          ),
        )
        .join(""),
  };
}

const GROW = 3.2;

/** Linha cursiva inclinada; devolve tambem o contorno que a separa do fundo. */
function setCursive(k: Kit, y: number, maxWidth: number, maxCap: number) {
  const text = k.design.cursive.trim();
  if (!text) return null;
  const setting = setText(text, LETTERS[k.design.script]);
  const scale = Math.min(maxWidth / inkWidth(setting), maxCap / setting.cap);
  const w = inkWidth(setting) * scale;
  const h = (setting.bottom - setting.top) * scale;
  const path = drawText(setting, CENTER - w / 2, y - setting.top * scale, scale);
  const turn = `rotate(-5 ${CENTER} ${(y + h / 2).toFixed(1)})`;
  const lean = Math.sin((5 * Math.PI) / 180) * (w / 2);
  return {
    height: h,
    box: { x: CENTER - w / 2, y: y - lean, w, h: h + lean * 2 },
    markup: (color: string) =>
      `<g transform="${turn}">${fill(path, color)}</g>`,
    halo: `<path transform="${turn}" d="${path}" fill="#000" stroke="#000" stroke-width="${GROW * 2}" stroke-linejoin="round"/>`,
  };
}

/** Cursiva apoiada em `floor`, sem encostar no que vem embaixo. */
function setCursiveAbove(k: Kit, floor: number, maxWidth: number, maxCap: number) {
  const probe = setCursive(k, 0, maxWidth, maxCap);
  if (!probe) return null;
  const { y, h } = probe.box;
  return setCursive(k, floor - (y + h), maxWidth, maxCap);
}

/** Partes coloridas da gravura, com a cor da arte. */
function drawAccent(k: Kit, rect: Rect) {
  const href = k.isEngraving ? getFigureAccent(k.design.figure) : undefined;
  return href ? paintMask("engraving-accent", href, rect, k.inks.accent) : "";
}

/** Figura inteira dentro da area, sem cortar nem distorcer. */
function setFigure(k: Kit, area: Rect) {
  const { map } = k;
  if (!map) return null;
  const scale = Math.min(area.w / map.width, area.h / map.height);
  const w = map.width * scale;
  const h = map.height * scale;
  const rect = { x: CENTER - w / 2, y: area.y + (area.h - h), w, h };
  return {
    rect,
    markup: (color: string) =>
      screenPrint(map, rect, {
        color,
        treatment: k.isReady ? "none" : k.design.treatment,
        isDraft: k.draft,
        ink: k.fabric === "light" ? "dark" : "light",
        pitch: k.draft ? 3.2 : 2.2,
      }) + drawAccent(k, rect),
    halo: silhouette(map, rect, "#000", FULL_CROP, "rect", 2),
  };
}

/** Paragrafo centralizado e, embaixo, a assinatura com o numero da peca. */
function addPassage(k: Kit, y: number, width = 250, cap = 7.6) {
  const text = k.design.passage.trim();
  const unit = cap / setText("H", "small").cap;
  const set = (line: string) => setText(line, "small", 8);
  let top = y;
  if (text) {
    const measure = (line: string) => inkWidth(set(line)) * unit;
    // Estreita a coluna enquanto couber, para nao sobrar palavra sozinha.
    let lines = wrap(text, width, measure);
    for (let w = width - 6; w > width * 0.55; w -= 6) {
      const next = wrap(text, w, measure);
      if (next.length > lines.length) break;
      lines = next;
    }
    const leading = cap * 1.75;
    const widest = Math.max(...lines.map(measure));
    const height = cap + (lines.length - 1) * leading;
    k.add(
      "passage",
      "Texto pequeno",
      { x: CENTER - widest / 2 - 5, y: y - 5, w: widest + 10, h: height + 11 },
      lines
        .map((line, i) =>
          fill(
            drawText(set(line), CENTER - measure(line) / 2, y + cap + i * leading, unit),
            k.inks.main,
          ),
        )
        .join(""),
      ["passage"],
    );
    top += height + 13;
  }
  addSignature(k, top);
}

function addSignature(k: Kit, top: number) {
  const small = 5 / setText("H", "small").cap;
  const setting = setText(k.code.join(" ").trim(), "small", 60);
  const w = inkWidth(setting) * small;
  k.add(
    "brand",
    "Assinatura",
    { x: CENTER - w / 2 - 5, y: top - 5, w: w + 10, h: 15 },
    fill(drawText(setting, CENTER - w / 2, top + 5, small), k.inks.main),
    ["brand"],
  );
}

/** Quanto o paragrafo e a assinatura ocupam, para reservar o rodape. */
const FOOT = 52;
const BOTTOM = 474;

function figureLayout(k: Kit) {
  // As maos somem embaixo de um titulo de duas linhas.
  const isOneLine = k.design.figure === "hands" && k.design.hook.trim().length <= 16;
  const title = setTitle(k, 184, isOneLine ? 1 : 2);
  const top = 8;
  const last = title.rows[title.rows.length - 1];
  const lastHeight = last.setting.cap * last.tall;
  // A figura cobre so a base da ultima linha: o titulo continua legivel.
  // Titulo baixo nao tem altura para perder.
  const overlap = lastHeight < 70 ? 0.06 : 0.24;
  const figureTop = top + title.height - lastHeight * overlap;
  let floor = BOTTOM - FOOT;
  let area = { x: 40, y: figureTop, w: 320, h: floor - 8 - figureTop };
  if (k.map && isWide(k)) {
    // Encosta no titulo e o rodape sobe atras dela, sem vao no meio da arte.
    const h = Math.min(floor - 30 - figureTop, (WIDTH * k.map.height) / k.map.width);
    area = { x: 12, y: figureTop, w: WIDTH, h };
    floor = Math.min(floor, figureTop + h + 44);
  }
  const figure = setFigure(k, area);
  const cursive = setCursiveAbove(k, floor - 5, 330, 58);
  k.add(
    "hook",
    "Título",
    { x: CENTER - title.width / 2, y: top, w: title.width, h: title.height },
    fill(title.draw(top), k.inks.accent),
    ["hook"],
    cutBy(figure, cursive),
  );
  if (figure) {
    k.add("figure", "Figura", figure.rect, figure.markup(k.inks.main), undefined, cutBy(null, cursive));
  }
  if (cursive) {
    k.add("cursive", "Letra cursiva", cursive.box, cursive.markup(k.inks.accent), ["cursive"]);
  }
  addPassage(k, floor);
}

function stack(k: Kit) {
  const title = setTitle(k, 345, 4);
  const top = Math.max(8, (BOTTOM - FOOT - title.height) / 2 - 10);
  // A cursiva cruza a emenda entre as linhas, onde menos atrapalha a leitura.
  const middle = Math.max(1, Math.floor(title.rows.length / 2));
  const seam =
    title.rows.length > 1
      ? title.rows[middle - 1].baseline
      : title.height * 0.8;
  const probe = setCursive(k, 0, 350, 72);
  // E pende para a linha maior, que continua legivel com um risco por cima.
  const capOf = (row: Row | undefined) => (row ? row.setting.cap * row.tall : 0);
  const isLowerBigger = capOf(title.rows[middle]) > capOf(title.rows[middle - 1]) * 1.15;
  const lift = isLowerBigger ? 0.22 : 0.64;
  const cursive = probe && setCursive(k, top + seam - probe.height * lift, 350, 72);
  k.add(
    "hook",
    "Título",
    { x: CENTER - title.width / 2, y: top, w: title.width, h: title.height },
    fill(title.draw(top), k.inks.main),
    ["hook"],
    cutBy(null, cursive),
  );
  if (cursive) {
    k.add("cursive", "Letra cursiva", cursive.box, cursive.markup(k.inks.accent), ["cursive"]);
  }
  addPassage(k, top + title.height + 18);
}

/** Titulo em uma linha, com altura e largura controladas. */
function setLine(k: Kit, width: number, maxCap: number, maxTall: number) {
  const setting = setHook(k, k.design.hook.trim() || "—");
  const scale = Math.min(width / inkWidth(setting), maxCap / setting.cap);
  const tall = Math.min(maxCap / setting.cap, scale * maxTall);
  return {
    setting,
    scale,
    tall,
    w: inkWidth(setting) * scale,
    h: (setting.bottom - setting.top) * tall,
  };
}

/** Centro da cabeca, em fracoes da figura; as outras ficam por volta disso. */
const HEAD: Partial<Record<string, readonly [number, number]>> = {
  michael: [0.585, 0.41],
  raphael: [0.485, 0.3],
  uriel: [0.52, 0.33],
};

/** Altura do arcanjo e largura dos textos, que ocupam os cantos livres do pe. */
const TALL: Partial<Record<string, { top: number; h: number; column: number }>> = {
  michael: { top: 50, h: 417, column: 92 },
  uriel: { top: 66, h: 401, column: 84 },
  // De joelhos, o manto toma os cantos: os textos ficam embaixo dele.
  raphael: { top: 66, h: 374, column: 172 },
};

/** Textos nos dois cantos de baixo, para a figura descer ate o pe da arte. */
function addCorners(k: Kit, column: number) {
  const bottom = 464;
  const put = (
    id: "cursive" | "passage",
    label: string,
    text: string,
    face: "serif" | "small",
    caps: readonly [number, number],
    color: string,
  ) => {
    if (!text) return;
    const tracking = face === "serif" ? 20 : 8;
    const set = (line: string) => setText(line, face, tracking);
    const maxLines = column > 100 ? 3 : 6;
    const fit = (cap: number) => {
      const unit = cap / setText("H", face).cap;
      const measure = (line: string) => inkWidth(set(line)) * unit;
      const lines = wrap(text, column, measure);
      return { cap, unit, lines, widths: lines.map(measure) };
    };
    let block = fit(caps[0]);
    while (
      block.cap > caps[1] &&
      (block.lines.length > maxLines || Math.max(...block.widths) > column)
    ) {
      block = fit(block.cap - 0.5);
    }
    const { cap, unit, lines, widths } = block;
    const leading = cap * 1.6;
    const isLeft = id === "cursive";
    const w = Math.max(...widths);
    const h = cap + (lines.length - 1) * leading;
    k.add(
      id,
      label,
      { x: (isLeft ? 14 : 386 - w) - 4, y: bottom - h - 5, w: w + 8, h: h + 10 },
      lines
        .map((line, i) =>
          fill(
            drawText(set(line), isLeft ? 14 : 386 - widths[i], bottom - h + cap + i * leading, unit),
            color,
          ),
        )
        .join(""),
      [id],
    );
  };
  const { cursive, passage } = k.design;
  put("cursive", "Segunda linha", cursive.trim().toUpperCase(), "serif", [13, 7], k.inks.main);
  put("passage", "Texto pequeno", passage.trim(), "small", [6.4, 4.5], k.inks.main);
}

/**
 * O arcanjo na altura toda: a palavra fica mais baixa, atras das asas, e nada
 * divide a altura com ele.
 */
function tallHalo(k: Kit, { top, h, column }: { top: number; h: number; column: number }) {
  const line = setLine(k, WIDTH, 128, 2);
  // Sem os textos dos cantos, a figura vai sempre ate o pe.
  const isClean = !k.design.cursive.trim() && !k.design.passage.trim();
  const figure = setFigure(k, { x: 4, y: top, w: 392, h: isClean ? 467 - top : h });
  if (figure) {
    const [hx, hy] = HEAD[k.design.figure] ?? [0.5, 0.2];
    const { rect } = figure;
    const [cx, cy, r] = [rect.x + rect.w * hx, rect.y + rect.h * hy, 60];
    k.add(
      "sun",
      "Disco",
      { x: cx - r, y: cy - r, w: r * 2, h: r * 2 },
      `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}" fill="${k.inks.accent}"/>`,
      undefined,
      cutBy(figure, null),
    );
  }
  k.add(
    "hook",
    "Título",
    { x: CENTER - line.w / 2, y: 6, w: line.w, h: line.h },
    fill(drawText(line.setting, CENTER - line.w / 2, 6 - line.setting.top * line.tall, line.scale, line.tall), k.inks.main),
    ["hook"],
    cutBy(figure, null),
  );
  if (figure) k.add("figure", "Figura", figure.rect, figure.markup(k.inks.main));
  addCorners(k, column);
  addSignature(k, 471);
}

/** Uma palavra enorme, a figura solta por cima e um disco de cor atras da cabeca. */
function halo(k: Kit) {
  const tall = k.design.photoId ? undefined : TALL[k.design.figure];
  if (tall) {
    tallHalo(k, tall);
    return;
  }
  const line = setLine(k, WIDTH, 150, 2);
  const top = 8;
  // Texto pequeno em duas linhas precisa de mais rodape.
  const floor = k.design.passage.trim().length > 72 ? 412 : 424;
  // Asa e espada cruzam a palavra, e a cabeca fica abaixo dela. A asa do
  // Rafael e fechada e tapa mais: ele desce.
  const figureTop = top + Math.max(20, line.h * (k.design.figure === "raphael" ? 0.45 : 0.26));
  const figure = setFigure(k, { x: 10, y: figureTop, w: 380, h: floor - 4 - figureTop });
  if (figure) {
    const [hx, hy] = (k.design.photoId ? undefined : HEAD[k.design.figure]) ?? [0.5, 0.2];
    const { x, y, w, h } = figure.rect;
    const [cx, cy, r] = [x + w * hx, y + h * hy, 50];
    k.add(
      "sun",
      "Disco",
      { x: cx - r, y: cy - r, w: r * 2, h: r * 2 },
      `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}" fill="${k.inks.accent}"/>`,
      undefined,
      cutBy(figure, null),
    );
  }
  k.add(
    "hook",
    "Título",
    { x: CENTER - line.w / 2, y: top, w: line.w, h: line.h },
    fill(drawText(line.setting, CENTER - line.w / 2, top - line.setting.top * line.tall, line.scale, line.tall), k.inks.main),
    ["hook"],
    cutBy(figure, null),
  );
  if (figure) k.add("figure", "Figura", figure.rect, figure.markup(k.inks.main));
  addLine(k, floor, 230);
  addPassage(k, floor + 27, 330, 7);
}

/**
 * Titulo repetido em contorno ate sumir atras da figura, com um anel que passa
 * por tras e pela frente dela.
 */
function echo(k: Kit) {
  const line = setLine(k, WIDTH, 124, 1.6);
  const top = 8;
  const floor = BOTTOM - FOOT;
  const gap = 9;
  const count = Math.max(2, Math.min(5, Math.floor((330 + gap) / (line.h + gap))));
  const row = (i: number) =>
    drawText(
      line.setting,
      CENTER - line.w / 2,
      top + i * (line.h + gap) - line.setting.top * line.tall,
      line.scale,
      line.tall,
    );
  // A primeira linha fica livre: e ela que se le.
  const figureTop = top + line.h * (count > 2 ? 0.8 : 0.7);
  const figure = setFigure(k, { x: 26, y: figureTop, w: 348, h: floor - 10 - figureTop });
  const cursive = setCursiveAbove(k, floor - 4, 300, 54);
  const middle = figure ? figure.rect.y + figure.rect.h * 0.6 : 280;
  const orbit = drawOrbit({ cx: CENTER, cy: middle, rx: 184, ry: 42, tilt: -11 }, k.inks.main);
  k.add(
    "hook",
    "Título",
    { x: CENTER - line.w / 2, y: top, w: line.w, h: count * (line.h + gap) - gap },
    fill(row(0), k.inks.accent) +
      Array.from({ length: count - 1 }, (_, i) =>
        `<path d="${row(i + 1)}" fill="none" stroke="${k.inks.accent}" stroke-width="1.3" stroke-linejoin="round"/>`,
      ).join(""),
    ["hook"],
    cutBy(figure, cursive),
  );
  if (figure) {
    k.add("orbit", "Anel, atrás", orbit.box, orbit.back, undefined, cutBy(figure, cursive));
    k.add("figure", "Figura", figure.rect, figure.markup(k.inks.main), undefined, cutBy(null, cursive));
    k.add("orbitFront", "Anel, na frente", orbit.box, orbit.front, undefined, cutBy(null, cursive));
  }
  if (cursive) {
    k.add("cursive", "Letra cursiva", cursive.box, cursive.markup(k.inks.accent), ["cursive"]);
  }
  addMarks(k, floor + 16);
  addPassage(k, floor + 2, 232);
}

/** Globo e brilho nas pontas do rodape. */
function addMarks(k: Kit, y: number) {
  k.add("globe", "Globo", { x: 20, y: y - 14, w: 28, h: 28 }, drawIcon("globe", 34, y, 14, k.inks.main));
  k.add("sparkle", "Brilho", { x: 352, y: y - 14, w: 28, h: 28 }, drawIcon("sparkle", 366, y, 14, k.inks.accent));
}

/**
 * Titulo que sobe por um lado, da a volta e desce pelo outro, com a figura
 * dentro. Cada letra gira inteira, sem entortar.
 */
function portal(k: Kit) {
  const radius = 126;
  const turn = Math.PI * radius;
  const setting = setHook(k, k.design.hook.trim() || "—");
  const { glyphs, left } = setting;
  const ink = inkWidth(setting);
  const maxLeg = 168;
  const scale = Math.min(50 / setting.cap, (turn + maxLeg * 2) / ink);
  // Titulo curto abre o espaco entre as letras para fechar a volta.
  const slots = Math.max(1, [...setting.text].length - 1);
  const wanted = turn + 2 * 110;
  const extra = Math.max(0, Math.min(setting.cap * scale * 0.6, (wanted - ink * scale) / slots));
  const length = ink * scale + extra * slots;
  const leg = Math.max(0, (length - turn) / 2);
  const top = 10;
  const centerY = top + Math.max(setting.cap, -setting.top) * scale + radius;

  /** Ponto do trilho e a direcao em que o texto anda ali. */
  const track = (s: number) => {
    const t = s - (length - turn) / 2;
    if (t < 0) return { x: CENTER - radius, y: centerY - t, angle: -Math.PI / 2 };
    if (t > turn) return { x: CENTER + radius, y: centerY + t - turn, angle: Math.PI / 2 };
    const a = t / radius - Math.PI / 2;
    return { x: CENTER + Math.sin(a) * radius, y: centerY - Math.cos(a) * radius, angle: a };
  };
  const chars = [...setting.text];
  let index = -1;
  const path = glyphs
    .map((glyph) => {
      index = chars.indexOf(glyph.char, index + 1);
      const numbers = glyph.path.match(/-?\d+/g)?.map(Number) ?? [];
      const xs = numbers.filter((_, i) => i % 2 === 0);
      const middle = (Math.min(...xs) + Math.max(...xs)) / 2;
      // O letreiro de espinhos e uma peca so: ali cada ponto segue a curva.
      const isWhole = glyphs.length === 1;
      const start = (glyph.x - left) * scale + Math.max(0, index) * extra;
      return glyph.path.replace(/(-?\d+) (-?\d+)/g, (_, px: string, py: string) => {
        const x = Number(px);
        const { x: tx, y: ty, angle } = track(start + (isWhole ? x : middle) * scale);
        const dx = isWhole ? 0 : (x - middle) * scale;
        const dy = Number(py) * scale;
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        return `${(tx + dx * cos - dy * sin).toFixed(2)} ${(ty + dx * sin + dy * cos).toFixed(2)}`;
      });
    })
    .join("");
  const foot = centerY + leg;

  const lineTop = 392;
  const wide = isWide(k);
  const area = wide
    ? { x: CENTER - 126, y: centerY - 80, w: 252, h: 170 }
    : { x: CENTER - 116, y: centerY - 88, w: 232, h: lineTop - 14 - (centerY - 88) };
  const figure = setFigure(k, area);
  const outer = radius + setting.cap * scale;
  k.add(
    "hook",
    "Título",
    { x: CENTER - outer, y: top, w: outer * 2, h: foot - top },
    fill(path, k.inks.main),
    ["hook"],
    cutBy(figure, null),
  );
  if (figure) k.add("figure", "Figura", figure.rect, figure.markup(k.inks.main));
  if (wide) {
    k.add(
      "sparkle",
      "Brilhos",
      { x: CENTER - 58, y: 330, w: 116, h: 30 },
      drawIcon("sparkle", CENTER, 345, 15, k.inks.accent) +
        drawPair("sparkle", CENTER, 345, 44, 8, k.inks.accent),
    );
  }
  addLine(k, lineTop, 230);
  addPassage(k, lineTop + 30, 210, 7);
}

/** Segunda linha em letra de forma, entre dois brilhos. */
function addLine(k: Kit, top: number, width: number) {
  const text = k.design.cursive.trim().toUpperCase();
  if (!text) return;
  const setting = setText(text, LETTERS.serif, 20);
  const scale = Math.min(width / inkWidth(setting), 17 / setting.cap);
  const w = inkWidth(setting) * scale;
  const h = setting.cap * scale;
  k.add(
    "cursive",
    "Segunda linha",
    { x: CENTER - w / 2 - 30, y: top - 3, w: w + 60, h: h + 6 },
    fill(drawText(setting, CENTER - w / 2, top + h, scale), k.inks.main) +
      drawPair("sparkle", CENTER, top + h / 2, w / 2 + 20, 8, k.inks.accent),
    ["cursive"],
  );
}

/** Titulo em pe dos dois lados e a figura no meio, na frente de um sol. */
function sides(k: Kit) {
  const top = 10;
  const floor = BOTTOM - FOOT;
  const length = floor - 22 - top;
  const line = setLine(k, length, 74, 1.7);
  const flat = drawText(
    line.setting,
    -line.w / 2,
    -line.setting.bottom * line.tall,
    line.scale,
    line.tall,
  );
  const middle = top + length / 2;
  // A base das letras fica para dentro nos dois lados.
  const inner = CENTER - 14 - line.h;
  const side = (turn: number) =>
    `<path transform="translate(${CENTER + (turn > 0 ? inner : -inner)},${middle}) rotate(${turn})" d="${flat}" fill="${k.inks.main}"/>`;
  // Encosta nas letras sem esconder a palavra.
  const width = inner * 2 + 4;
  const wide = isWide(k);
  const figure = setFigure(
    k,
    wide && k.map
      ? // Baixa demais para a altura das letras: fica no centro, sobre o sol.
        { x: CENTER - width / 2, y: middle - 100, w: width, h: Math.min(200, (width * k.map.height) / k.map.width) }
      : { x: CENTER - width / 2, y: top, w: width, h: floor - 12 - top },
  );
  // Cabe entre os dois titulos, sem riscar a ponta deles.
  const cursive = setCursiveAbove(k, floor - 4, width - 4, 60);
  const radius = Math.min(112, inner - 4);
  // O sol aparece por cima da cabeca, como uma aureola.
  const sunY = figure && !wide ? Math.max(top + radius, figure.rect.y + radius * 0.3) : middle - 20;
  k.add(
    "sun",
    "Sol",
    { x: CENTER - radius, y: sunY - radius, w: radius * 2, h: radius * 2 },
    stripedSun(CENTER, sunY, radius, k.inks.accent, "sides-sun"),
    undefined,
    cutBy(figure, cursive),
  );
  k.add(
    "hook",
    "Título",
    { x: 14, y: middle - line.w / 2, w: 372, h: line.w },
    side(-90) + side(90),
    ["hook"],
    cutBy(figure, cursive),
  );
  if (figure) {
    k.add("figure", "Figura", figure.rect, figure.markup(k.inks.main), undefined, cutBy(null, cursive));
  }
  if (cursive) {
    k.add("cursive", "Letra cursiva", cursive.box, cursive.markup(k.inks.accent), ["cursive"]);
  }
  addMarks(k, floor + 16);
  addPassage(k, floor + 2, 232);
}

/** Titulo em arco: as pontas descem e as letras seguem em pe. */
function setArc(k: Kit, top: number, maxCap: number, bend: number) {
  const setting = setHook(k, k.design.hook.trim() || "—");
  const scale = Math.min(WIDTH / inkWidth(setting), maxCap / setting.cap);
  const w = inkWidth(setting) * scale;
  const natural = (setting.bottom - setting.top) * scale;
  const tall = scale * Math.max(1, Math.min(1.7, (maxCap * 0.875) / natural));
  const h = (setting.bottom - setting.top) * tall;
  const rise = Math.min(bend, w * 0.17);
  const flat = drawText(setting, CENTER - w / 2, top - setting.top * tall, scale, tall);
  // Cada ponto desce conforme se afasta do centro: as letras seguem em pe.
  const path = flat.replace(
    /(-?[\d.]+) (-?[\d.]+)/g,
    (_, x: string, y: string) => {
      const u = (Number(x) - CENTER) / (w / 2);
      return `${x} ${(Number(y) + rise * u * u).toFixed(2)}`;
    },
  );
  return { path, h, rise, box: { x: CENTER - w / 2, y: top, w, h: h + rise } };
}

/** Figura de asas abertas, bem mais larga que alta. */
const isWide = (k: Kit) => k.map !== null && k.map.width / k.map.height > 1.25;

function arch(k: Kit) {
  const wide = isWide(k);
  // Arco mais aberto quando a figura e larga: as asas esconderiam as pontas.
  const { path, h, rise, box } = setArc(k, 8, 96, wide ? 30 : 62);
  const bottom = BOTTOM - FOOT;
  const figureTop = 8 + h + 12;
  // Figura larga encosta no titulo e o rodape sobe atras dela: sem isso
  // sobraria um vao no meio da arte.
  const figure =
    wide && k.map
      ? setFigure(k, {
          x: 12,
          y: 8 + h + 4,
          w: WIDTH,
          h: Math.min(bottom - 40 - h, (WIDTH * k.map.height) / k.map.width),
        })
      : setFigure(k, { x: 80, y: figureTop, w: 240, h: bottom - 40 - figureTop });
  const floor =
    wide && figure
      ? Math.min(bottom, Math.max(figure.rect.y + figure.rect.h + 44, 8 + h + rise + 90))
      : bottom;
  const cursive = setCursiveAbove(k, floor - 8, wide ? 340 : 300, wide ? 62 : 52);
  k.add(
    "hook",
    "Título",
    box,
    fill(path, wide ? k.inks.accent : k.inks.main),
    ["hook"],
    cutBy(figure, null),
  );
  if (figure) {
    k.add("figure", "Figura", figure.rect, figure.markup(k.inks.main), undefined, cutBy(null, cursive));
  }
  if (cursive) {
    k.add("cursive", "Letra cursiva", cursive.box, cursive.markup(k.inks.accent), ["cursive"]);
  }
  addPassage(k, floor);
}

/**
 * Metade do titulo em cima e metade embaixo, com a figura no meio por cima das
 * duas. A cursiva fecha a frase embaixo: no meio, quebraria a leitura.
 */
function split(k: Kit) {
  const words = k.design.hook.trim().split(/\s+/).filter(Boolean);
  // A quebra que deixa as duas metades mais parecidas.
  let half = 1;
  const size = (from: number, to?: number) => words.slice(from, to).join(" ").length;
  for (let i = 2; i < words.length; i += 1) {
    if (Math.abs(size(0, i) - size(i)) < Math.abs(size(0, half) - size(half))) half = i;
  }
  // Uma palavra so aparece nas duas pontas.
  const texts =
    words.length > 1
      ? [words.slice(0, half).join(" "), words.slice(half).join(" ")]
      : [words[0] ?? "—", words[0] ?? "—"];
  const top = 8;
  const floor = BOTTOM - FOOT;
  const wide = isWide(k);
  const maxCap = wide ? 104 : 88;
  const lines = texts.map((text) => {
    const setting = setHook(k, text);
    const scale = Math.min(WIDTH / inkWidth(setting), maxCap / setting.cap);
    const tall = Math.min(maxCap / setting.cap, scale * 1.7);
    return {
      w: inkWidth(setting) * scale,
      h: (setting.bottom - setting.top) * tall,
      draw: (y: number) =>
        drawText(setting, CENTER - (inkWidth(setting) * scale) / 2, y - setting.top * tall, scale, tall),
    };
  });
  const [first, second] = lines;
  const cursive = setCursiveAbove(k, floor - 6, 320, 46);
  const lowerTop = floor - 14 - second.h - (cursive ? cursive.box.h * 0.6 : 0);
  // A figura cobre so a beira das letras, que continuam legiveis.
  const upperEdge = top + first.h * 0.74;
  const lowerEdge = lowerTop + second.h * (wide ? 0.1 : 0.26);
  const figure = setFigure(k, { x: 14, y: upperEdge, w: 372, h: lowerEdge - upperEdge });
  if (figure && wide) {
    // Sem altura para preencher, ela fica no meio do vao.
    const shift = (lowerEdge - upperEdge - figure.rect.h) / 2;
    figure.rect.y -= Math.max(0, shift);
  }
  const placed = figure && wide ? setFigure(k, figure.rect) : figure;
  k.add(
    "hook",
    "Título",
    { x: CENTER - Math.max(first.w, second.w) / 2, y: top, w: Math.max(first.w, second.w), h: lowerTop + second.h - top },
    fill(first.draw(top) + second.draw(lowerTop), k.inks.accent),
    ["hook"],
    cutBy(placed, cursive),
  );
  if (placed) {
    k.add("figure", "Figura", placed.rect, placed.markup(k.inks.main), undefined, cutBy(null, cursive));
  }
  if (cursive) {
    k.add("cursive", "Letra cursiva", cursive.box, cursive.markup(k.inks.main), ["cursive"]);
  }
  addMarks(k, floor + 16);
  addPassage(k, floor + 2, 232);
}

/** Texto sobre um circulo; no arco de baixo ele se le da esquerda para a direita. */
function setRing(
  setting: Setting,
  { cy, radius, scale, extra, isBelow }: { cy: number; radius: number; scale: number; extra: number; isBelow: boolean },
) {
  const chars = [...setting.text];
  const slots = Math.max(1, chars.length - 1);
  const length = inkWidth(setting) * scale + extra * slots;
  let index = -1;
  return setting.glyphs
    .map((glyph) => {
      index = chars.indexOf(glyph.char, index + 1);
      const numbers = glyph.path.match(/-?\d+/g)?.map(Number) ?? [];
      const xs = numbers.filter((_, i) => i % 2 === 0);
      const middle = (Math.min(...xs) + Math.max(...xs)) / 2;
      // O letreiro de espinhos e uma peca so: ali cada ponto segue a curva.
      const isWhole = setting.glyphs.length === 1;
      const start = (glyph.x - setting.left) * scale + Math.max(0, index) * extra - length / 2;
      return glyph.path.replace(/(-?\d+) (-?\d+)/g, (_, px: string, py: string) => {
        const x = Number(px);
        const angle = (start + (isWhole ? x : middle) * scale) / radius;
        const dx = isWhole ? 0 : (x - middle) * scale;
        const rise = -Number(py) * scale;
        const reach = isBelow ? radius - rise : radius + rise;
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        return isBelow
          ? `${(CENTER + sin * reach + dx * cos).toFixed(2)} ${(cy + cos * reach - dx * sin).toFixed(2)}`
          : `${(CENTER + sin * reach + dx * cos).toFixed(2)} ${(cy - cos * reach + dx * sin).toFixed(2)}`;
      });
    })
    .join("");
}

/** Selo: titulo e segunda linha dao a volta na figura, na frente de um disco. */
function emblem(k: Kit) {
  const outer = 188;
  const setting = setHook(k, k.design.hook.trim() || "—");
  // O titulo ocupa pouco mais de meia volta, de um lado ao outro.
  const cap = 46;
  const radius = outer - cap;
  const maxTurn = Math.PI * 1.08 * radius;
  const scale = Math.min(cap / setting.cap, maxTurn / inkWidth(setting));
  const slots = Math.max(1, [...setting.text].length - 1);
  const extra = Math.max(
    0,
    Math.min(setting.cap * scale * 0.3, (Math.PI * 0.95 * radius - inkWidth(setting) * scale) / slots),
  );
  // Acento passa da altura das letras.
  const cy = 8 + outer + Math.max(0, -setting.top - setting.cap) * scale;
  const line = k.design.cursive.trim().toUpperCase();
  const small = setText(line || "—", LETTERS.serif, 40);
  const smallCap = 20;
  const lower = radius + smallCap + 6;
  const smallScale = Math.min(smallCap / small.cap, (Math.PI * 0.62 * lower) / inkWidth(small));

  const disc = 114;
  const wide = isWide(k);
  // A figura passa do disco: em pe, sai por cima; de asas abertas, pelos lados.
  const figure = setFigure(
    k,
    wide
      ? { x: CENTER - 136, y: cy - 88, w: 272, h: 176 }
      : { x: CENTER - disc, y: cy - 134, w: disc * 2, h: 134 + disc },
  );
  // Busto e foto terminam em corte reto: ali a base segue a curva do disco.
  if (figure && (k.design.photoId || getFigureKind(k.design.figure) === "statue")) {
    const clip = `<clipPath id="seal-clip"><path d="M${CENTER - disc} 0H${CENTER + disc}V${cy}A${disc} ${disc} 0 0 1 ${CENTER - disc} ${cy}z"/></clipPath>`;
    const { markup, halo } = figure;
    figure.markup = (color) => `<defs>${clip}</defs><g clip-path="url(#seal-clip)">${markup(color)}</g>`;
    figure.halo = `<g clip-path="url(#seal-clip)">${halo}</g>`;
  }
  k.add(
    "sun",
    "Disco",
    { x: CENTER - disc, y: cy - disc, w: disc * 2, h: disc * 2 },
    `<circle cx="${CENTER}" cy="${cy}" r="${disc}" fill="${k.inks.accent}"/>`,
    undefined,
    cutBy(figure, null),
  );
  k.add(
    "hook",
    "Título",
    { x: CENTER - outer, y: 8, w: outer * 2, h: outer + 20 },
    fill(setRing(setting, { cy, radius, scale, extra, isBelow: false }), k.inks.main),
    ["hook"],
    cutBy(figure, null),
  );
  if (figure) k.add("figure", "Figura", figure.rect, figure.markup(k.inks.main));
  if (line) {
    k.add(
      "cursive",
      "Segunda linha",
      { x: CENTER - 140, y: cy + 70, w: 280, h: lower - 66 },
      fill(setRing(small, { cy, radius: lower, scale: smallScale, extra: 0, isBelow: true }), k.inks.main),
      ["cursive"],
    );
  }
  const middle = radius + 16;
  k.add(
    "sparkle",
    "Brilhos",
    { x: CENTER - middle - 14, y: cy + 48, w: (middle + 14) * 2, h: 28 },
    drawPair("sparkle", CENTER, cy + 62, middle - 8, 12, k.inks.accent),
  );
  addPassage(k, cy + lower + 24, 240);
}

/**
 * Titulo sobre um circulo, com as letras girando junto, encolhido ate as pontas
 * caberem na largura.
 */
function setCurve(k: Kit, top: number, width: number, maxCap: number, sag: number) {
  const setting = setHook(k, k.design.hook.trim() || "—");
  const ink = inkWidth(setting);
  // Titulo curto alarga um pouco; o longo ganha altura.
  const scale = Math.min((width * 0.94) / ink, (maxCap * 1.45) / setting.cap);
  const tall = Math.min(maxCap / setting.cap, scale * 1.5);
  const half = (ink * scale) / 2;
  const drop = sag * Math.min(1, (half * 2) / width);
  const radius = (half ** 2 + drop ** 2) / (2 * drop);
  const base = top - setting.top * tall;
  const flat = drawText(setting, -half, 0, scale, tall);
  const path = flat.replace(
    /(-?[\d.]+) (-?[\d.]+)/g,
    (_, x: string, y: string) => {
      const angle = Number(x) / radius;
      const reach = radius - Number(y);
      return `${(CENTER + Math.sin(angle) * reach).toFixed(2)} ${(base + radius - Math.cos(angle) * reach).toFixed(2)}`;
    },
  );
  const w = 2 * Math.sin(half / radius) * (radius - setting.top * tall);
  return { path, base, box: { x: CENTER - w / 2, y: top, w, h: base - top + drop } };
}

/**
 * Gravura: ela ocupa quase toda a largura, o titulo gira por cima do arco e o
 * rodape tem duas linhas, com a assinatura dividida nos lados da segunda.
 */
function engraving(k: Kit) {
  const worn = (path: string, color: string) =>
    `<g mask="url(#letter-wear)">${fill(path, color)}</g>`;
  const title = setCurve(k, 6, 340, 52, 27);

  // O rodape sobe a partir da borda de baixo.
  const face = LETTERS.engraved;
  const small = k.design.passage.trim().toUpperCase();
  // Frase que nao cabe em uma linha diminui e ocupa mais largura.
  const isLong = inkWidth(setText(small, face, 20)) * (9.5 / face.cap) > 200;
  const cap = isLong ? 7 : 9.5;
  const unit = cap / face.cap;
  const measure = (line: string) => inkWidth(setText(line, face, 20)) * unit;
  const lines = small ? wrap(small, 250, measure) : [];
  const leading = cap * 1.5;
  const smallTop = BOTTOM - cap - Math.max(0, lines.length - 1) * leading;
  const line = k.design.cursive.trim().toUpperCase();
  const setting = setText(line || "—", face, 10);
  const scale = Math.min(290 / inkWidth(setting), 19 / setting.cap);
  const lineH = line ? setting.cap * scale : 0;
  const lineTop = smallTop - 7 - lineH;

  // O arco da gravura passa da cabeca dela e acompanha a curva do titulo.
  const arch =
    k.design.frame === "gothic" ? getFigureArch(k.design.figure) : undefined;
  const top = title.base + (arch ? 4 : 12);
  const floor = lineTop - 8;
  const figureTop = arch ? floor - (floor - top) / (1 - arch.y) : top;
  const figure = setFigure(k, { x: 18, y: figureTop, w: 364, h: floor - figureTop });
  if (arch && figure) {
    const { x, y, w, h } = figure.rect;
    const frame = { x: x + arch.x * w, y: y + arch.y * h, w: arch.w * w, h: arch.h * h };
    k.add(
      "frame",
      "Moldura",
      frame,
      paintMask("arch-lines", arch.lines, frame, k.inks.main) +
        paintMask("arch-accent", arch.accent, frame, k.inks.accent),
      undefined,
      cutBy(figure, null),
    );
  }
  if (figure) {
    k.add("figure", "Figura", figure.rect, figure.markup(k.inks.main));
  }
  k.add("hook", "Título", title.box, worn(title.path, k.inks.main), ["hook"]);
  if (line) {
    const w = inkWidth(setting) * scale;
    k.add(
      "cursive",
      "Segunda linha",
      { x: CENTER - w / 2 - 3, y: lineTop - 3, w: w + 6, h: lineH + 6 },
      worn(drawText(setting, CENTER - w / 2, lineTop + lineH, scale), k.inks.main),
      ["cursive"],
    );
  }
  const widest = Math.max(0, ...lines.map(measure));
  if (small) {
    k.add(
      "passage",
      "Texto pequeno",
      { x: CENTER - widest / 2 - 3, y: smallTop - 3, w: widest + 6, h: BOTTOM - smallTop + 6 },
      worn(
        lines
          .map((text, i) =>
            drawText(
              setText(text, face, 20),
              CENTER - measure(text) / 2,
              smallTop + cap + i * leading,
              unit,
            ),
          )
          .join(""),
        k.inks.main,
      ),
      ["passage"],
    );
  }
  addSides(k, widest / 2 + 14);
}

/** Assinatura e numero da peca, um de cada lado do centro. */
function addSides(k: Kit, gap: number) {
  const [name, number] = k.code;
  const unit = 5.6 / LETTERS.condensed.cap;
  const set = (text: string) => setText(text.toUpperCase(), LETTERS.condensed, 60);
  const width = (text: string) => inkWidth(set(text)) * unit;
  const side = Math.max(width(name), width(number));
  const y = BOTTOM - 2;
  k.add(
    "brand",
    "Assinatura",
    { x: CENTER - gap - side - 3, y: y - 9, w: (gap + side + 3) * 2, h: 12 },
    fill(
      (name ? drawText(set(name), CENTER - gap - width(name), y, unit) : "") +
        drawText(set(number), CENTER + gap, y, unit),
      k.inks.accent,
    ),
    ["brand"],
  );
}

/** So uma marca entre os ombros; o resto das costas fica vazio. */
function nape(k: Kit) {
  const title = setTitle(k, 46, 1, 230);
  const top = 26;
  k.add(
    "hook",
    "Título",
    { x: CENTER - title.width / 2, y: top, w: title.width, h: title.height },
    fill(title.draw(top), k.inks.main),
    ["hook"],
  );
  let y = top + title.height + 12;
  const cursive = setCursive(k, y, 170, 25);
  if (cursive) {
    k.add("cursive", "Letra cursiva", cursive.box, cursive.markup(k.inks.accent), ["cursive"]);
    y += cursive.height + 18;
  }
  addPassage(k, y, 190, 6.4);
}

const COMPOSERS: Record<StreetLayout, (kit: Kit) => void> = {
  figure: figureLayout,
  halo,
  echo,
  portal,
  sides,
  stack,
  split,
  arch,
  emblem,
  nape,
};

export function renderStreet({
  design,
  seed,
  brand,
  photo,
  fabric,
  draft = false,
}: StreetInput) {
  const palette = getStreetPalette(design.palette);
  const source = getFigureSource(design.figure, design.layout);
  const map =
    photo ??
    (design.photoId === null && "image" in source ? getLooseImage(source.image) : null);
  const code = String(seed).padStart(5, "0");
  const { parts, add } = collectParts();
  const isPoster =
    design.photoId === null &&
    getFigureKind(design.figure) === "engraving" &&
    design.layout === "emblem";
  const compose = isPoster ? engraving : COMPOSERS[design.layout];
  compose({
    design,
    seed,
    fabric,
    map,
    inks: palette[fabric],
    code: [brand.trim(), `Nº ${code}`],
    draft,
    isEngraving: isPoster,
    isReady: design.photoId === null && isPrintReady(design.figure),
    add,
  });

  return {
    parts,
    defs: isPoster ? letterWear("letter-wear", seed) : "",
    wear: draft ? 0 : design.wear,
  };
}
