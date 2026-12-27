import { collectParts, type AddPart } from "../art";
import { type Rect } from "../print/tone";
import {
  getTypoInks,
  TYPO_PALETTES,
  type TypoDesign,
  type TypoFont,
  type TypoLayout,
  type TypoPalette,
} from "./design";
import { type Fabric } from "../shirtColors";
import { LETTERS } from "../letters";
import { renderStreet } from "../street/renderStreet";
import { breakings, wrap } from "../letters/lineBreaks";
import { drawText, inkWidth, setText, type Setting } from "../letters/setText";
import { splitSyllables } from "./syllables";

// Regras do estilo, iguais em toda composicao: um elemento manda, o resto e
// pequeno; no maximo duas fontes e duas cores; tudo alinhado as mesmas margens.
const LEFT = 12;
const WIDTH = 376;
const RIGHT = LEFT + WIDTH;
/** Altura das maiusculas dos textos pequenos. */
const SMALL = 9;

export interface TypoInput {
  design: TypoDesign;
  seed: number;
  brand: string;
  fabric: Fabric;
  draft?: boolean;
}

interface Kit {
  design: TypoDesign;
  colors: TypoPalette;
  words: string[];
  code: string;
  roll: number;
  add: AddPart;
}

const TRACKING: Record<TypoFont | "small", number> = {
  tall: -12,
  slab: -8,
  heavy: -14,
  gothic: -6,
  pirate: -12,
  condensed: 0,
  grotesk: -32,
  serif: -14,
  wide: -30,
  small: 4,
};

const fill = (path: string, color: string) =>
  `<path d="${path}" fill="${color}"/>`;

const grow = (box: Rect, by: number): Rect => ({
  x: box.x - by,
  y: box.y - by,
  w: box.w + by * 2,
  h: box.h + by * 2,
});

/** Letras que so funcionam (ou so existem) em maiusculas. */
const CAPS_ONLY: TypoFont[] = ["condensed", "tall", "slab", "heavy", "pirate"];

/** Texto grande: as letras de cartaz vao em maiusculas. */
function setDisplay(k: Kit, text: string) {
  const { font } = k.design;
  const value = font === "serif" || font === "gothic" ? text : text.toUpperCase();
  return setText(value, LETTERS[font], TRACKING[font]);
}

interface Row {
  setting: Setting;
  scaleX: number;
  scaleY: number;
  baseline: number;
}

/** Linhas justificadas: cada uma cresce ate a mesma largura. */
function justify(k: Kit, words: string[], target: number, maxHeight: number) {
  const gap = 9;
  // So a fonte de cartaz aceita ser esticada sem parecer defeito.
  const stretch = k.design.font === "condensed" ? 1.9 : 1;
  let best: Row[] = [];
  let bestScore = Infinity;
  let bestHeight = 0;
  for (const lines of breakings(words)) {
    const settings = lines.map((line) => setDisplay(k, line));
    const scales = settings.map((setting) => WIDTH / inkWidth(setting));
    const inks = settings.map((s, i) => (s.bottom - s.top) * scales[i]);
    const gaps = gap * (lines.length - 1);
    const natural = inks.reduce((sum, ink) => sum + ink, 0);
    const tall = Math.max(1, Math.min(stretch, (target - gaps) / natural));
    const height = natural * tall + gaps;
    const caps = settings.map((s, i) => s.cap * scales[i] * tall);
    const spread = Math.log(Math.max(...caps) / Math.min(...caps));
    const score =
      Math.abs(Math.log(height / target)) * 1.6 +
      Math.max(0, spread - 0.9) +
      spread * 0.15 +
      (tall - 1) * 0.25;
    if (score >= bestScore) continue;
    bestScore = score;
    bestHeight = height;
    let y = 0;
    best = settings.map((setting, i) => {
      const scaleY = scales[i] * tall;
      const row = {
        setting,
        scaleX: scales[i],
        scaleY,
        baseline: y - setting.top * scaleY,
      };
      y += inks[i] * tall + gap;
      return row;
    });
  }
  // Alto demais: encolhe por igual e continua centralizado.
  const shrink = Math.min(1, maxHeight / bestHeight);
  return {
    height: bestHeight * shrink,
    width: WIDTH * shrink,
    rows: best.map((row) => ({
      setting: row.setting,
      scaleX: row.scaleX * shrink,
      scaleY: row.scaleY * shrink,
      baseline: row.baseline * shrink,
    })),
  };
}

const drawRow = (row: Row, x: number, y: number) =>
  drawText(row.setting, x, y + row.baseline, row.scaleX, row.scaleY);

/** Linha pequena, com a altura das maiusculas em `cap`. */
function smallLine(
  text: string,
  x: number,
  y: number,
  color: string,
  { cap = SMALL, maxWidth = WIDTH, align = "start" as "start" | "end" } = {},
) {
  const setting = setText(text, "small", TRACKING.small);
  const natural = (inkWidth(setting) * cap) / setting.cap;
  const scale = (cap / setting.cap) * Math.min(1, maxWidth / natural);
  const w = inkWidth(setting) * scale;
  const left = align === "end" ? x - w : x;
  return {
    markup: fill(drawText(setting, left, y + cap, scale), color),
    box: { x: left, y, w, h: cap },
  };
}

/** Rodape: frase pequena a esquerda e assinatura com o numero a direita. */
function addFooter(k: Kit, y: number, left = LEFT, right = RIGHT) {
  const caption = k.design.caption.trim();
  const { main } = k.colors;
  const code = smallLine(k.code, right, y, main, { align: "end", maxWidth: 170 });
  k.add("brand", "Assinatura", grow(code.box, 5), code.markup, ["brand"]);
  if (!caption) return;
  const line = smallLine(caption, left, y, main, {
    maxWidth: Math.max(90, right - left - code.box.w - 18),
  });
  k.add("caption", "Linha pequena", grow(line.box, 5), line.markup, ["caption"]);
}

/** Uma palavra ocupa o peito; o resto da frase fica pequeno em volta. */
function giant(k: Kit) {
  const letters = (word: string) => word.replace(/[^\p{L}\p{N}]/gu, "").length;
  const hero = k.words.reduce(
    (best, word, i) => (letters(word) > letters(k.words[best]) ? i : best),
    0,
  );
  const before = k.words.slice(0, hero).join(" ");
  const after = k.words.slice(hero + 1).join(" ");
  const setting = setDisplay(k, k.words[hero]);
  const scaleX = WIDTH / inkWidth(setting);
  const natural = (setting.bottom - setting.top) * scaleX;
  const isPoster = k.design.font === "condensed";
  const limit = before || after ? 300 : 350;
  const height = Math.min(limit, isPoster ? natural * 2.5 : natural);
  // Palavra muito curta nao pode passar da altura: estreita junto.
  const scaleY = height / (setting.bottom - setting.top);
  const usedX = isPoster ? scaleX : scaleY;
  const width = inkWidth(setting) * usedX;
  const cap = 21;
  const extra = (before ? cap + 14 : 0) + (after ? cap + 14 : 0) + 14 + SMALL;
  let y = Math.max(8, Math.min(70, (440 - height - extra) / 2));

  const side = (text: string, id: string, top: number, align: "start" | "end") => {
    const line = smallLine(text, align === "end" ? LEFT + width : LEFT, top, k.colors.accent, {
      cap,
      maxWidth: width,
      align,
    });
    k.add(id, "Frase", grow(line.box, 5), line.markup, ["words"]);
  };
  if (before) {
    side(before, "before", y, "start");
    y += cap + 14;
    // Sem acento embaixo da linha pequena, ela encosta no topo das letras.
    const small = setText(before, "small", TRACKING.small);
    const reach = (inkWidth(small) * cap) / small.cap + 16;
    const under = setting.glyphs
      .filter((glyph) => (glyph.x - setting.left) * usedX < reach)
      .map((glyph) => setText(glyph.char, LETTERS[k.design.font]).top);
    y -= Math.max(0, Math.min(...under) - setting.top) * scaleY;
    y = Math.max(8, y);
  }
  k.add(
    "words",
    "Frase",
    { x: LEFT, y, w: width, h: height },
    fill(
      drawText(setting, LEFT, y - setting.top * scaleY, usedX, scaleY),
      k.colors.main,
    ),
    ["words"],
  );
  y += height + 14;
  if (after) {
    side(after, "after", y, "end");
    y += cap + 16;
  }
  addFooter(k, y, LEFT, LEFT + Math.max(width, 260));
}

/** Retangulo solido de texto; so uma linha recebe a segunda cor. */
function blockLayout(k: Kit) {
  const { rows, height, width } = justify(k, k.words, 350, 430);
  const x = LEFT + (WIDTH - width) / 2;
  const y = Math.max(6, Math.min(50, (440 - height) / 2));
  // A cor vai para a palavra mais longa, que costuma ser o assunto da frase.
  const longest = (row: Row) =>
    Math.max(
      ...row.setting.text
        .split(" ")
        .map((word) => word.replace(/[^\p{L}\p{N}]/gu, "").length),
    );
  const key = rows.reduce(
    (best, row, i) => (longest(row) > longest(rows[best]) ? i : best),
    0,
  );
  const markup = rows
    .map((row, i) =>
      fill(
        drawRow(row, x, y),
        i === key && rows.length > 1 ? k.colors.accent : k.colors.main,
      ),
    )
    .join("");
  k.add("words", "Frase", { x, y, w: width, h: height }, markup, ["words"]);
  addFooter(k, y + height + 14, x, x + width);
}

/** Texto pequeno no alto do peito e muito tecido vazio em volta. */
function quiet(k: Kit) {
  const { font } = k.design;
  const cap = { condensed: 34, grotesk: 29, serif: 32, wide: 23, tall: 38, slab: 25, heavy: 24, gothic: 36, pirate: 36 }[font];
  const text = k.words.join(" ");
  const set = (line: string) =>
    CAPS_ONLY.includes(font)
      ? setDisplay(k, line)
      : setText(line, LETTERS[font], TRACKING[font]);
  const measure = (line: string) => {
    const setting = set(line);
    return (inkWidth(setting) * cap) / setting.cap;
  };
  const longest = Math.max(...k.words.map(measure));
  const lines = wrap(text, Math.max(230, longest), measure);
  const scale = Math.min(1, WIDTH / longest) * (cap / set("H").cap);
  const leading = cap * 1.52;
  const widths = lines.map((line) => inkWidth(set(line)) * scale);
  const width = Math.max(...widths);
  const x = 200 - width / 2;
  const top = 96;
  let markup = lines
    .map((line, i) =>
      fill(drawText(set(line), x, top + cap + i * leading, scale), k.colors.main),
    )
    .join("");
  // O unico enfeite: o ponto final na segunda cor.
  if (!/[.!?…]$/.test(text)) {
    const r = cap * 0.15;
    const last = lines.length - 1;
    markup += `<circle cx="${(x + widths[last] + r * 2.1).toFixed(1)}" cy="${(top + cap + last * leading - r).toFixed(1)}" r="${r.toFixed(1)}" fill="${k.colors.accent}"/>`;
  }
  const height = cap + (lines.length - 1) * leading;
  k.add(
    "words",
    "Frase",
    { x: x - 4, y: top - 8, w: width + 14, h: height + 18 },
    markup,
    ["words"],
  );
  const caption = k.design.caption.trim();
  if (!caption) return;
  const line = smallLine(caption, x, top + height + 24, k.colors.main, {
    cap: 7.5,
    maxWidth: 260,
  });
  k.add("caption", "Linha pequena", grow(line.box, 5), line.markup, ["caption"]);
}

/** A mesma palavra empilhada: uma cheia, as outras so no contorno. */
function repeatLayout(k: Kit) {
  const text = k.words.join(" ");
  const gap = 8;
  const room = 424;
  const fit = (count: number) => {
    const copies = Array.from({ length: count }, () => text).join(" ");
    const setting = setDisplay(k, copies);
    const scale = WIDTH / inkWidth(setting);
    return { setting, scale, height: (setting.bottom - setting.top) * scale };
  };
  // Palavra curta se repete tambem na linha, para sobrar altura para a pilha.
  let count = 1;
  while (count < 4 && fit(count).height > 100) count += 1;
  const { setting, scale, height } = fit(count);
  const stretch = k.design.font === "condensed" ? 1.35 : 1;
  const rows = Math.max(3, Math.min(9, Math.floor((room + gap) / (height * stretch + gap))));
  const tall = Math.min(stretch, ((room + gap) / rows - gap) / height);
  const step = height * tall + gap;
  const total = step * rows - gap;
  const y = Math.max(6, (446 - total) / 2);
  const solid = rows > 4 ? 1 + Math.floor(k.roll * (rows - 2)) : Math.floor(k.roll * rows);

  let outlines = "";
  let filled = "";
  for (let i = 0; i < rows; i += 1) {
    const path = drawText(
      setting,
      LEFT,
      y + i * step - setting.top * scale * tall,
      scale,
      scale * tall,
    );
    if (i === solid) filled = path;
    else outlines += path;
  }
  // So a metade de fora do traco aparece: some a emenda dentro das letras.
  const markup =
    `<defs><mask id="typoOutline" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="480"><rect width="400" height="480" fill="#fff"/><path d="${outlines}" fill="#000"/></mask></defs>` +
    `<path d="${outlines}" fill="none" stroke="${k.colors.main}" stroke-width="3.2" stroke-linejoin="round" mask="url(#typoOutline)"/>` +
    fill(filled, k.colors.accent === k.colors.main ? k.colors.main : k.colors.accent);
  k.add("words", "Frase", { x: LEFT, y, w: WIDTH, h: total }, markup, ["words"]);
  addFooter(k, y + total + 13);
}

/** Texto enorme fatiado; as fatias escorregam sem perder a leitura. */
function sliced(k: Kit) {
  const { rows, height, width } = justify(k, k.words, 290, 380);
  const inset = 0.92;
  const w = width * inset;
  const h = height * inset;
  const x = LEFT + (WIDTH - w) / 2;
  const y = Math.max(10, Math.min(80, (430 - h) / 2 - 10));
  const path = rows
    .map((row) =>
      drawText(
        row.setting,
        x,
        y + row.baseline * inset,
        row.scaleX * inset,
        row.scaleY * inset,
      ),
    )
    .join("");
  // Os cortes passam so pela linha mais alta: as outras seguem inteiras.
  const heights = rows.map(({ setting, scaleY }) => setting.cap * scaleY * inset);
  const cutRow = heights.indexOf(Math.max(...heights));
  const tall = heights[cutRow];
  const top = y + rows[cutRow].baseline * inset - tall;
  const patterns = [
    { cuts: [0.38, 0.64], shifts: [0, 1, 0], slope: 0 },
    { cuts: [0.36, 0.64], shifts: [0, 1, 0], slope: -1 },
    { cuts: [0.5], shifts: [-0.5, 0.5], slope: 0 },
    { cuts: [0.5], shifts: [-0.5, 0.5], slope: 1 },
  ];
  // Com varias linhas, so o miolo desliza: as margens continuam alinhadas.
  // Letra baixa so aguenta um corte.
  const options =
    rows.length > 1
      ? patterns.slice(0, 2)
      : tall < 75
        ? patterns.slice(2, 3)
        : patterns;
  const { cuts, shifts, slope } = options[Math.floor(k.roll * options.length)];
  const slit = Math.min(4.5, tall * 0.035);
  const reach = Math.min(13, tall * 0.11);
  const lean = slope * Math.min(16, tall * 0.1);
  let defs = "";
  let bands = "";
  shifts.forEach((shift, i) => {
    const from = i === 0 ? -200 : top + tall * cuts[i - 1] + slit / 2;
    const to = i === shifts.length - 1 ? 700 : top + tall * cuts[i] - slit / 2;
    const [a, b] = [from - lean, from + lean];
    const [c, d] = [to + lean, to - lean];
    defs += `<clipPath id="typoCut${i}"><path d="M0 ${a.toFixed(1)}L400 ${b.toFixed(1)}L400 ${c.toFixed(1)}L0 ${d.toFixed(1)}Z"/></clipPath>`;
    const color = i === 1 ? k.colors.accent : k.colors.main;
    bands += `<g transform="translate(${(shift * reach).toFixed(1)},0)"><path clip-path="url(#typoCut${i})" d="${path}" fill="${color}"/></g>`;
  });
  k.add(
    "words",
    "Frase",
    { x: x - 10, y, w: w + 20, h },
    `<defs>${defs}</defs>${bands}`,
    ["words"],
  );
  addFooter(k, y + h + 18, x, x + w);
}

/** Verbete de dicionario: silabas, classe da palavra e significado. */
function entry(k: Kit) {
  const { font, grammar, definition, caption } = k.design;
  const face = font === "serif" ? "serif" : "grotesk";
  const value = k.words
    .map((word) => splitSyllables(word.toLowerCase()).join("·"))
    .join(" ");
  const setting = setText(value, face, TRACKING[face]);
  const scale = Math.min(WIDTH / inkWidth(setting), 96 / setting.cap);
  const head = {
    x: LEFT,
    y: 70,
    w: inkWidth(setting) * scale,
    h: (setting.bottom - setting.top) * scale,
  };
  const baseline = head.y - setting.top * scale;
  k.add(
    "words",
    "Frase",
    grow(head, 3),
    fill(drawText(setting, head.x, baseline, scale, scale, (c) => c !== "·"), k.colors.main) +
      fill(drawText(setting, head.x, baseline, scale, scale, (c) => c === "·"), k.colors.accent),
    ["words"],
  );
  let y = head.y + head.h + 20;
  if (grammar.trim()) {
    const line = smallLine(grammar.trim(), LEFT, y, k.colors.accent, { cap: 10 });
    k.add("grammar", "Classe", grow(line.box, 5), line.markup, ["grammar"]);
    y += 30;
  }
  const text = definition.trim() || caption.trim();
  if (!text) return;
  const cap = 14.5;
  const unit = cap / setText("H", "small").cap;
  const set = (line: string) => setText(line, "small", 0);
  const lines = wrap(text, 330, (line) => inkWidth(set(line)) * unit);
  const leading = cap * 1.85;
  const longest = Math.max(...lines.map((line) => inkWidth(set(line)) * unit));
  k.add(
    "definition",
    "Significado",
    { x: LEFT - 4, y: y - 5, w: longest + 8, h: lines.length * leading },
    lines
      .map((line, i) =>
        fill(drawText(set(line), LEFT, y + cap + i * leading, unit), k.colors.main),
      )
      .join(""),
    [definition.trim() ? "definition" : "caption"],
  );
}

/** Pecas do streetwear com o nome que os textos tem aqui. */
const FIELDS: Record<string, { id: string; label: string }> = {
  hook: { id: "words", label: "Frase" },
  cursive: { id: "caption", label: "Letra cursiva" },
  brand: { id: "brand", label: "Assinatura" },
};

/** Titulo empilhado com a cursiva por cima, igual ao do streetwear. */
function renderScript({ design, seed, brand, fabric, draft }: TypoInput) {
  const { main, accent } = getTypoInks(design.palette, fabric);
  const [plain] = TYPO_PALETTES;
  // A cor da arte vai sempre na cursiva; o titulo fica claro.
  const color = accent === getTypoInks(plain.id, fabric).main ? main : accent;
  const { parts } = renderStreet({
    design: {
      hook: design.words,
      cursive: design.caption,
      passage: "",
      layout: "stack",
      figure: "skull",
      photoId: null,
      treatment: "dots",
      tone: "serious",
      font: design.font,
      script: "script",
      frame: "gothic",
      palette: color,
      wear: 0,
      pinned: [],
      offsets: {},
    },
    seed,
    brand,
    photo: null,
    fabric,
    draft,
  });
  return {
    parts: parts.map((part) => {
      const { id, label } = FIELDS[part.id];
      return {
        ...part,
        id,
        label,
        fields: [id],
        cutBy: part.cutBy?.map((cut) => ({ ...cut, id: FIELDS[cut.id].id })),
      };
    }),
    wear: draft ? 0 : design.wear,
  };
}

const COMPOSERS: Record<
  Exclude<TypoLayout, "script">,
  (kit: Kit) => void
> = {
  giant,
  block: blockLayout,
  quiet,
  repeat: repeatLayout,
  sliced,
  entry,
};

export function renderTypo(input: TypoInput) {
  const { design, seed, brand, fabric, draft = false } = input;
  const { layout } = design;
  if (layout === "script") return renderScript(input);
  const colors = getTypoInks(design.palette, fabric);
  const { parts, add } = collectParts();
  const words = design.words.trim().split(/\s+/).filter(Boolean);
  const code = String(seed).padStart(5, "0");

  COMPOSERS[layout]({
    design,
    colors,
    // Campo apagado: um traco segura o lugar ate a pessoa escrever.
    words: words.length > 0 ? words : ["—"],
    code: brand.trim() ? `${brand.trim()} ${code}` : `Nº ${code}`,
    roll: ((seed * 7919) % 1009) / 1009,
    add,
  });

  return { parts, wear: draft ? 0 : design.wear };
}
