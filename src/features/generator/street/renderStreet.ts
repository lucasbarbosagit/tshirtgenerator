import { getImage } from "../brutal/imagery";
import {
  wearMask,
  type ArtPart,
  type TextField,
} from "../brutal/renderBrutal";
import {
  FULL_CROP,
  screenPrint,
  silhouette,
  type Rect,
  type ToneMap,
} from "../brutal/tone";
import { LETTERS } from "../letters";
import { type Fabric } from "../shirtColors";
import { breakings, wrap } from "../typo/renderTypo";
import { drawText, inkWidth, setText, type Setting } from "../typo/setText";
import {
  getFigureSource,
  getStreetPalette,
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
  inks: StreetInks;
  fabric: Fabric;
  map: ToneMap | null;
  code: string;
  add: (
    id: string,
    label: string,
    box: Rect,
    markup: string,
    fields?: TextField[],
    /** Pecas que passam na frente e abrem espaco nesta. */
    behind?: string,
  ) => void;
  /** Recorte que acompanha a peca quando ela e arrastada. */
  follow: (id: string, markup: string) => string;
  draft: boolean;
}

const fill = (path: string, color: string) =>
  `<path d="${path}" fill="${color}"/>`;

function setHook(k: Kit, text: string) {
  const { font } = k.design;
  return font === "gothic"
    ? setText(text, LETTERS.gothic, -6)
    : setText(text.toUpperCase(), LETTERS[font], font === "wide" ? -20 : -12);
}

interface Row {
  setting: Setting;
  scale: number;
  tall: number;
  baseline: number;
}

/** Titulo justificado: escolhe a quebra que chega mais perto da altura. */
function setTitle(k: Kit, target: number, maxLines: number, width = WIDTH) {
  const words = k.design.hook.trim().split(/\s+/).filter(Boolean);
  const gap = 10;
  let best: Row[] = [];
  let bestScore = Infinity;
  let bestHeight = 0;
  for (const lines of breakings(words.length > 0 ? words : ["—"])) {
    if (lines.length > maxLines) continue;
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
    halo: k.follow(
      "cursive",
      `<path transform="${turn}" d="${path}" fill="#000" stroke="#000" stroke-width="${GROW * 2}" stroke-linejoin="round"/>`,
    ),
  };
}

/** Cursiva apoiada em `floor`, sem encostar no que vem embaixo. */
function setCursiveAbove(k: Kit, floor: number, maxWidth: number, maxCap: number) {
  const probe = setCursive(k, 0, maxWidth, maxCap);
  if (!probe) return null;
  const { y, h } = probe.box;
  return setCursive(k, floor - (y + h), maxWidth, maxCap);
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
        treatment: "dots",
        ink: k.fabric === "light" ? "dark" : "light",
        pitch: k.draft ? 3.2 : 2.2,
      }),
    halo: k.follow("figure", silhouette(map, rect, "#000", FULL_CROP, "rect", 2)),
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
  const small = 5 / setText("H", "small").cap;
  const setting = setText(k.code, "small", 60);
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
  const title = setTitle(k, 184, 2);
  const top = 8;
  const last = title.rows[title.rows.length - 1];
  const lastHeight = last.setting.cap * last.tall;
  // A figura cobre so a base da ultima linha: o titulo continua legivel.
  // Titulo baixo nao tem altura para perder.
  const overlap = lastHeight < 70 ? 0.06 : 0.24;
  const figureTop = top + title.height - lastHeight * overlap;
  const floor = BOTTOM - FOOT;
  const figure = setFigure(k, { x: 40, y: figureTop, w: 320, h: floor - 8 - figureTop });
  const cursive = setCursiveAbove(k, floor - 5, 330, 58);
  k.add(
    "hook",
    "Título",
    { x: CENTER - title.width / 2, y: top, w: title.width, h: title.height },
    fill(title.draw(top), k.inks.accent),
    ["hook"],
    (figure?.halo ?? "") + (cursive?.halo ?? ""),
  );
  if (figure) {
    k.add("figure", "Figura", figure.rect, figure.markup(k.inks.main), undefined, cursive?.halo);
  }
  if (cursive) {
    k.add("cursive", "Letra cursiva", cursive.box, cursive.markup(k.inks.accent), ["cursive"]);
  }
  addPassage(k, floor);
}

function stack(k: Kit) {
  const title = setTitle(k, 370, 4);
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
    cursive?.halo,
  );
  if (cursive) {
    k.add("cursive", "Letra cursiva", cursive.box, cursive.markup(k.inks.accent), ["cursive"]);
  }
  addPassage(k, top + title.height + 18);
}

function arch(k: Kit) {
  const setting = setHook(k, k.design.hook.trim() || "—");
  const scale = Math.min(WIDTH / inkWidth(setting), 96 / setting.cap);
  const w = inkWidth(setting) * scale;
  const natural = (setting.bottom - setting.top) * scale;
  const tall = scale * Math.max(1, Math.min(1.7, 84 / natural));
  const h = (setting.bottom - setting.top) * tall;
  const rise = Math.min(62, w * 0.17);
  const top = 8;
  const flat = drawText(setting, CENTER - w / 2, top - setting.top * tall, scale, tall);
  // Cada ponto desce conforme se afasta do centro: as letras seguem em pe.
  const path = flat.replace(
    /(-?[\d.]+) (-?[\d.]+)/g,
    (_, x: string, y: string) => {
      const u = (Number(x) - CENTER) / (w / 2);
      return `${x} ${(Number(y) + rise * u * u).toFixed(2)}`;
    },
  );
  const floor = BOTTOM - FOOT;
  const figureTop = top + h + 12;
  const figure = setFigure(k, { x: 80, y: figureTop, w: 240, h: floor - 40 - figureTop });
  const cursive = setCursiveAbove(k, floor - 8, 300, 52);
  k.add(
    "hook",
    "Título",
    { x: CENTER - w / 2, y: top, w, h: h + rise },
    fill(path, k.inks.main),
    ["hook"],
    figure?.halo,
  );
  if (figure) {
    k.add("figure", "Figura", figure.rect, figure.markup(k.inks.main), undefined, cursive?.halo);
  }
  if (cursive) {
    k.add("cursive", "Letra cursiva", cursive.box, cursive.markup(k.inks.accent), ["cursive"]);
  }
  addPassage(k, floor);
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
  stack,
  arch,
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
  const source = getFigureSource(design.figure);
  const map =
    photo ??
    (design.photoId === null && "image" in source ? getImage(source.image) : null);
  const offsets = design.offsets[design.layout] ?? {};
  const code = String(seed).padStart(5, "0");
  const parts: ArtPart[] = [];
  let defs = "";
  let markup = "";

  const follow = (id: string, content: string) => {
    const offset = offsets[id];
    return offset && (offset.x !== 0 || offset.y !== 0)
      ? `<g transform="translate(${offset.x},${offset.y})">${content}</g>`
      : content;
  };

  COMPOSERS[design.layout]({
    design,
    fabric,
    map,
    inks: palette[fabric],
    code: brand.trim() ? `${brand.trim()} Nº ${code}` : `Nº ${code}`,
    follow,
    draft,
    add: (id, label, box, content, fields, behind) => {
      parts.push({ id, label, ...box, fields });
      const moved = follow(id, content);
      if (!behind) {
        markup += moved;
        return;
      }
      const mask = `street${id}`;
      defs += `<mask id="${mask}" maskUnits="userSpaceOnUse" x="-400" y="-480" width="1200" height="1440"><rect x="-400" y="-480" width="1200" height="1440" fill="#fff"/>${behind}</mask>`;
      markup += `<g mask="url(#${mask})">${moved}</g>`;
    },
  });

  if (design.wear > 0 && !draft) {
    defs += wearMask("streetWear", design.wear, seed);
    markup = `<g mask="url(#streetWear)">${markup}</g>`;
  }
  return { markup: (defs ? `<defs>${defs}</defs>` : "") + markup, parts };
}
