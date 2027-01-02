import { getContrast } from "../customColor";
import { AUTO_INK } from "../layers/inks";
import { fitCase, LETTERS, type LetterId } from "../letters";
import { drawText, inkWidth, setText, type Setting } from "../letters/setText";
import { mapSetting } from "../letters/warpText";
import { type LetteringId } from "./presets";

interface Drawing {
  w: number;
  h: number;
  markup: string;
  /** Quanto um acento passa do topo. */
  rise?: number;
}

interface Kit {
  /** Prefixo dos ids, unico por letreiro na pagina. */
  id: string;
  lines: readonly string[];
  main: string;
  accent: string;
}

/** Largura de todos os letreiros, em unidades da arte. */
const WIDTH = 300;
const f = (value: number) => value.toFixed(2);

const WHOLE = 'x="-60" y="-60" width="420" height="480"';

const fill = (path: string, color: string) => `<path d="${path}" fill="${color}"/>`;

const outline = (path: string, color: string, width: number) =>
  `<path d="${path}" fill="none" stroke="${color}" stroke-width="${f(width)}" stroke-linejoin="round"/>`;

interface Line {
  w: number;
  cap: number;
  /** Quanto os acentos passam do topo das letras. */
  rise: number;
  /** Quanto as letras passam da linha de base. */
  drop: number;
  draw: (x: number, baseline: number) => string;
}

/** Linha que ocupa a largura pedida, sem passar da altura maxima. */
function setLine(
  text: string,
  font: LetterId,
  { width, cap: limit, tracking = 0 }: { width: number; cap: number; tracking?: number },
): Line {
  const face = LETTERS[font];
  const setting = setText(fitCase(text.trim(), font), face, tracking);
  const isEmpty = setting.glyphs.length === 0;
  const scale = Math.min(width / inkWidth(setting), limit / face.cap);
  return {
    w: isEmpty ? 0 : inkWidth(setting) * scale,
    cap: isEmpty ? 0 : face.cap * scale,
    rise: isEmpty ? 0 : Math.max(0, (-setting.top - face.cap) * scale),
    drop: isEmpty ? 0 : Math.max(0, setting.bottom * scale),
    draw: (x, baseline) => (isEmpty ? "" : drawText(setting, x, baseline, scale)),
  };
}

/** Abre espaco em volta das letras, para a camiseta aparecer entre as cores. */
const knockOut = (id: string, path: string, width: number, content: string, attributes = "") =>
  `<mask id="${id}-cut" maskUnits="userSpaceOnUse" ${WHOLE}><rect ${WHOLE} fill="#fff"/><path d="${path}"${attributes} fill="#000" stroke="#000" stroke-width="${width}" stroke-linejoin="round"/></mask><g mask="url(#${id}-cut)">${content}</g>`;

/** Entrelinha que cresce so quando um acento ou cedilha precisa. */
const space = (above: Line, below: Line, gap: number) =>
  Math.max(gap, above.drop + below.rise + 3);

/** Largura de uma palavra deformada: curta demais, ela nao estica. */
const stretch = (setting: Setting, cap: number, width: number) =>
  Math.min(width, (inkWidth(setting) / setting.cap) * cap * 1.25);

const upper = (text: string) => text.toLocaleUpperCase("pt-BR");

/** Linhas de mesma largura, encostadas uma na outra. */
function justify(lines: readonly string[], font: LetterId, limit: number, gap: number) {
  const set = lines
    .filter((line) => line.trim())
    .map((line) => setLine(upper(line), font, { width: WIDTH, cap: limit }));
  let y = 0;
  const paths = set.map((row, i) => {
    y += row.cap + (i > 0 ? space(set[i - 1], row, gap) : 0);
    return row.draw((WIDTH - row.w) / 2, y);
  });
  return {
    paths,
    rise: set[0]?.rise ?? 0,
    h: Math.max(1, y + (set.at(-1)?.drop ?? 0)),
  };
}

function stack({ lines, main, accent }: Kit): Drawing {
  const { paths, h, rise } = justify(lines, "condensed", 150, 9);
  return {
    w: WIDTH,
    h,
    rise,
    markup: paths
      .map((path, i) => fill(path, i === paths.length - 1 && i > 0 ? accent : main))
      .join(""),
  };
}

function hollow({ lines, main, accent }: Kit): Drawing {
  const { paths, h, rise } = justify(lines, "impact", 150, 12);
  return {
    w: WIDTH,
    h,
    rise,
    markup: paths
      .map((path, i) => (i === 0 ? outline(path, main, 2.6) : fill(path, accent)))
      .join(""),
  };
}

function echo({ id, lines, main, accent }: Kit): Drawing {
  const word = setLine(upper(lines[0]), "impact", { width: WIDTH, cap: 92 });
  const step = word.cap * 0.3 + word.rise * 0.4;
  const copies = 4;
  const at = (i: number, attributes: string) =>
    `<use href="#${id}-word" y="${f(i * step)}" ${attributes}/>`;
  // O contorno de tras some onde as copias da frente passam.
  const behind = Array.from({ length: copies }, (_, i) => {
    const front = Array.from({ length: copies - i }, (_, k) =>
      at(i + k + 1, 'fill="#000" stroke="#000" stroke-width="12" stroke-linejoin="round"'),
    ).join("");
    return `<mask id="${id}-e${i}" maskUnits="userSpaceOnUse" ${WHOLE}><rect ${WHOLE} fill="#fff"/>${front}</mask><g mask="url(#${id}-e${i})">${at(i, `fill="none" stroke="${main}" stroke-width="2.2" stroke-linejoin="round"`)}</g>`;
  }).join("");
  return {
    w: WIDTH,
    h: word.cap + step * copies + word.drop,
    rise: word.rise,
    markup: `<defs><path id="${id}-word" d="${word.draw((WIDTH - word.w) / 2, word.cap)}"/></defs>${behind}${at(copies, `fill="${accent}"`)}`,
  };
}

function overlay({ id, lines, main, accent }: Kit): Drawing {
  const block = setLine(upper(lines[0]), "heavy", { width: WIDTH, cap: 120 });
  const script = setLine(lines[1], "script", { width: WIDTH * 0.72, cap: block.cap * 0.85 });
  const baseline = block.cap + script.cap * 0.8;
  const path = script.draw(WIDTH - script.w, baseline);
  const turn = ` transform="rotate(-6 ${WIDTH / 2} ${f(block.cap)})"`;
  const word = fill(block.draw((WIDTH - block.w) / 2, block.cap), main);
  return {
    w: WIDTH,
    h: Math.max(block.cap + block.drop, baseline + script.drop * 0.6),
    rise: block.rise,
    markup: `${knockOut(id, path, 8, word, turn)}<path d="${path}"${turn} fill="${accent}"/>`,
  };
}

function varsity({ id, lines, main, accent }: Kit): Drawing {
  const face = LETTERS.college;
  const setting = setText(upper(lines[0].trim()), face, 40);
  const arch = (u: number) => 40 * (1 - Math.sin(u * Math.PI));
  const cap = 84;
  const wide = stretch(setting, cap, WIDTH - 16);
  const word = mapSetting(setting, (u, v) => [
    (WIDTH - wide) / 2 + u * wide,
    // Pes quase retos e topo em arco: as letras do meio crescem.
    cap + 12 + arch(u) * 0.35 - v * (cap - arch(u) * 0.65),
  ]);
  const small = setLine(upper(lines[1]), "college", { width: WIDTH - 70, cap: 17, tracking: 90 });
  const year = setLine(lines[2], "college", { width: 90, cap: 34, tracking: 60 });
  const over = Math.max(0, (-setting.top / setting.cap - 1) * cap);
  const y = cap + 12 + 14 + Math.max(0, (setting.bottom / setting.cap) * cap);
  const smallY = y + 14 + small.cap;
  const yearY = smallY + (year.cap ? 16 + year.cap : 0);
  const side = (WIDTH - year.w) / 2 - 12;
  const bar = (x: number) =>
    `<rect x="${f(x)}" y="${f(yearY - year.cap / 2 - 2)}" width="${f(side - 30)}" height="4" fill="${accent}"/>`;
  return {
    w: WIDTH,
    h: yearY,
    rise: over * 0.8,
    markup:
      knockOut(
        id,
        word,
        5,
        `<path d="${word}" fill="${accent}" stroke="${accent}" stroke-width="13" stroke-linejoin="round"/>`,
      ) +
      fill(word, main) +
      fill(small.draw((WIDTH - small.w) / 2, smallY), main) +
      (year.cap
        ? fill(year.draw((WIDTH - year.w) / 2, yearY), main) + bar(30) + bar(WIDTH - side)
        : ""),
  };
}

function sliced({ id, lines, main, accent }: Kit): Drawing {
  const word = setLine(upper(lines[0]), "impact", { width: WIDTH - 12, cap: 130 });
  const small = setLine(upper(lines[1]), "wide", { width: WIDTH * 0.62, cap: 8.5, tracking: 60 });
  const gap = small.cap ? small.cap + 11 : 5;
  const middle = word.cap * 0.54;
  const rise = 12;
  const path = word.draw((WIDTH - word.w) / 2, word.cap);
  const top = `M-60 -60H360V${f(middle - rise)}L-60 ${f(middle + rise)}z`;
  const bottom = `M-60 ${f(middle + rise)}L360 ${f(middle - rise)}V480H-60z`;
  const angle = (-Math.atan((rise * 2) / 420) * 180) / Math.PI;
  const cy = middle + gap / 2;
  return {
    w: WIDTH,
    h: word.cap + gap + word.drop,
    rise: word.rise,
    markup: `<clipPath id="${id}-top"><path d="${top}"/></clipPath><clipPath id="${id}-low"><path d="${bottom}"/></clipPath><g transform="translate(-6,0)"><path clip-path="url(#${id}-top)" d="${path}" fill="${main}"/></g><g transform="translate(6,${f(gap)})"><path clip-path="url(#${id}-low)" d="${path}" fill="${main}"/></g><path transform="rotate(${f(angle)} ${WIDTH / 2} ${f(cy)})" d="${small.draw((WIDTH - small.w) / 2, cy + small.cap / 2)}" fill="${accent}"/>`,
  };
}

/** Tinta que se le sobre uma tarja desta cor. */
const inkOver = (color: string) =>
  getContrast(color, AUTO_INK.light) > getContrast(color, AUTO_INK.dark)
    ? AUTO_INK.light
    : AUTO_INK.dark;

function tape({ lines, main, accent }: Kit): Drawing {
  const rows = lines.filter((line) => line.trim());
  const high = 50;
  const strips = rows.map((line, i) => {
    const text = setLine(upper(line), "grotesk", { width: WIDTH - 52, cap: 25 });
    const w = text.w + 36;
    const x = i % 2 === 0 ? 0 : WIDTH - w;
    const y = i * (high - 3);
    const color = i % 2 === 0 ? main : accent;
    return {
      // Cheias, e nao vazadas: a fita pode passar por cima de uma figura.
      words: fill(text.draw(x + 18, y + high / 2 + text.cap / 2), inkOver(color)),
      // Pontas rasgadas, como fita cortada na mao.
      shape: `<path d="M${f(x)} ${f(y)}H${f(x + w)}l-5 ${high / 4}l5 ${high / 4}l-5 ${high / 4}l5 ${high / 4}H${f(x)}l5 ${-high / 4}l-5 ${-high / 4}l5 ${-high / 4}z" fill="${color}"/>`,
      turn: `rotate(${i % 2 === 0 ? -3 : 2.5} ${WIDTH / 2} ${f(y + high / 2)})`,
    };
  });
  return {
    w: WIDTH,
    h: Math.max(high, strips.length * (high - 3) + 3),
    markup: strips
      .map(
        ({ words, shape, turn }) => `<g transform="${turn}">${shape}${words}</g>`,
      )
      .join(""),
  };
}

function gothic({ lines, main, accent }: Kit): Drawing {
  const word = setLine(lines[0], "gothic", { width: WIDTH, cap: 92 });
  const small = setLine(upper(lines[1]), "wide", { width: WIDTH * 0.66, cap: 7.5, tracking: 260 });
  const top = word.cap * 0.18;
  const baseline = word.cap + top;
  const y = baseline + Math.max(word.drop, 6) + 14 + small.cap;
  const side = (WIDTH - small.w) / 2 - 12;
  const rule = (x: number) =>
    `<rect x="${f(x)}" y="${f(y - small.cap / 2 - 0.6)}" width="${f(side)}" height="1.2" fill="${accent}"/>`;
  return {
    w: WIDTH,
    h: small.cap ? y : baseline + word.drop,
    rise: Math.max(0, word.rise - top),
    markup:
      fill(word.draw((WIDTH - word.w) / 2, baseline), main) +
      (small.cap ? fill(small.draw((WIDTH - small.w) / 2, y), accent) + rule(0) + rule(WIDTH - side) : ""),
  };
}

function extrude({ id, lines, main, accent }: Kit): Drawing {
  const depth = 15;
  const { paths, h, rise } = justify(lines, "slab", 100, 14);
  const word = paths.join("");
  const shrink = (WIDTH - depth) / WIDTH;
  const scale = ` transform="scale(${f(shrink)})"`;
  const copies = Array.from(
    { length: depth },
    (_, i) => `<use href="#${id}-word" x="${depth - i}" y="${depth - i}"/>`,
  ).join("");
  return {
    w: WIDTH,
    h: h * shrink + depth,
    rise: rise * shrink,
    markup: `<defs><path id="${id}-word"${scale} d="${word}"/></defs>${knockOut(id, word, 3.4, `<g fill="${accent}">${copies}</g>`, scale)}<use href="#${id}-word" fill="${main}"/>`,
  };
}

function wave({ id, lines, main, accent }: Kit): Drawing {
  const setting = setText(fitCase(lines[0].trim(), "groovy"), LETTERS.groovy);
  const cap = 86;
  const wide = stretch(setting, cap, WIDTH - 20);
  const swell = (u: number) => Math.sin(u * Math.PI * 2) * 20;
  const word = (dy: number) =>
    mapSetting(setting, (u, v) => [
      (WIDTH - wide) / 2 + u * wide,
      24 + cap + dy + swell(u) - v * (cap + Math.cos(u * Math.PI * 2) * 12),
    ]);
  const small = setLine(lines[1], "groovy", { width: WIDTH * 0.6, cap: 20 });
  const y = cap + 24 + 34 + small.cap + 16;
  return {
    w: WIDTH,
    h: small.cap ? y : cap + 72,
    rise: Math.max(0, (-setting.top / setting.cap - 1) * cap - 8),
    markup:
      knockOut(id, word(0), 5, outline(word(18), accent, 2.2) + outline(word(9), accent, 2.2)) +
      fill(word(0), main) +
      fill(small.draw((WIDTH - small.w) / 2, y), accent),
  };
}

function seal({ lines, main, accent }: Kit): Drawing {
  const r = 125;
  const ring = (text: string, isBottom: boolean) => {
    const setting = setText(upper(text.trim()), LETTERS.grotesk, 90);
    if (setting.glyphs.length === 0) return "";
    const high = 19;
    const base = isBottom ? r - 12 : r - 12 - high;
    const middle = base + (isBottom ? -high / 2 : high / 2);
    const angle = Math.min(
      ((inkWidth(setting) / setting.cap) * high) / middle,
      isBottom ? Math.PI * 0.75 : Math.PI * 1.05,
    );
    return fill(
      mapSetting(setting, (u, v) => {
        const t = (u - 0.5) * angle;
        const at = isBottom ? base - v * high : base + v * high;
        return [r + Math.sin(t) * at, isBottom ? r + Math.cos(t) * at : r - Math.cos(t) * at];
      }),
      main,
    );
  };
  // Sem frases em volta, os dois aneis se juntam e a palavra cresce.
  const hasNotes = lines.slice(0, 2).some((line) => line.trim());
  const word = setLine(lines[2], "serif", { width: hasNotes ? 128 : 190, cap: 74 });
  const circle = (radius: number, width: number, color: string) =>
    `<circle cx="${r}" cy="${r}" r="${radius}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
  const dot = (x: number) => `<circle cx="${f(x)}" cy="${r + 6}" r="4" fill="${accent}"/>`;
  return {
    w: r * 2,
    h: r * 2,
    markup:
      circle(r - 2, 4, main) +
      circle(r - (hasNotes ? 42 : 11), 1.6, main) +
      ring(lines[0], false) +
      ring(lines[1], true) +
      (hasNotes ? dot(21) + dot(r * 2 - 21) : "") +
      fill(word.draw(r - word.w / 2, r + word.cap / 2), accent),
  };
}

function headline({ lines, main, accent }: Kit): Drawing {
  const big = lines.slice(0, 2).filter((line) => line.trim());
  // As duas linhas no mesmo corpo, alinhadas a esquerda como em jornal.
  const sizes = big.map((line) => setLine(line, "serif", { width: WIDTH, cap: 74, tracking: -30 }));
  const cap = Math.min(74, ...sizes.map((line) => line.cap));
  const rows = big.map((line) => setLine(line, "serif", { width: WIDTH, cap, tracking: -30 }));
  const first = 20 + (rows[0]?.rise ?? 0) + cap;
  const step = Math.max(
    cap * 1.2,
    ...rows.slice(1).map((row, i) => cap + space(rows[i], row, 0)),
  );
  const last = first + step * Math.max(0, rows.length - 1);
  const small = setLine(lines[2], "grotesk", { width: WIDTH, cap: 11 });
  const y = last + Math.max(10, ...rows.map((row) => row.drop)) + 14 + small.cap;
  return {
    w: WIDTH,
    h: small.cap ? y + small.drop : last + 12,
    markup:
      `<rect x="0" y="0" width="${WIDTH}" height="7" fill="${accent}"/>` +
      rows.map((row, i) => fill(row.draw(0, first + i * step), main)).join("") +
      fill(small.draw(0, y), accent),
  };
}

function sign({ lines, main, accent }: Kit): Drawing {
  const word = setLine(lines[0], "lobster", { width: WIDTH - 10, cap: 82 });
  const baseline = word.cap + 34;
  const small = setLine(upper(lines[1]), "grotesk", { width: WIDTH * 0.5, cap: 13, tracking: 120 });
  const y = baseline + word.drop * 0.5 + 16;
  const swash = `M${f(WIDTH * 0.06)} ${f(y + 6)}C${f(WIDTH * 0.35)} ${f(y - 6)} ${f(WIDTH * 0.7)} ${f(y - 6)} ${WIDTH} ${f(y - 4)}C${f(WIDTH * 0.72)} ${f(y + 2)} ${f(WIDTH * 0.36)} ${f(y + 4)} ${f(WIDTH * 0.06)} ${f(y + 6)}z`;
  return {
    w: WIDTH,
    h: y + 24 + small.cap,
    rise: Math.max(0, word.rise - 20),
    markup: `<g transform="rotate(-7 ${WIDTH / 2} ${f(baseline)})">${fill(word.draw((WIDTH - word.w) / 2, baseline), main)}${fill(swash, accent)}${fill(small.draw(WIDTH - small.w - 10, y + 14 + small.cap), accent)}</g>`,
  };
}

const RENDERERS: Record<LetteringId, (kit: Kit) => Drawing> = {
  stack,
  overlay,
  varsity,
  echo,
  sliced,
  tape,
  gothic,
  extrude,
  wave,
  seal,
  headline,
  hollow,
  sign,
};

/** Desenho do letreiro: comeca em x 0 e, com acento, um pouco acima de y 0. */
export const renderLettering = (preset: LetteringId, kit: Kit): Drawing =>
  RENDERERS[preset]({ ...kit, lines: [0, 1, 2].map((i) => kit.lines[i] ?? "") });
