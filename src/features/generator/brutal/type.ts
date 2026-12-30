import { type Rect } from "../print/tone";

export const BRUTAL_FONTS = ["anton", "archivo", "rubik", "unbounded"] as const;
export type BrutalFont = (typeof BRUTAL_FONTS)[number];

interface FontMetrics {
  family: string;
  weight: number;
  /** Altura das maiusculas, em milesimos do corpo. */
  cap: number;
  widths: Record<string, number>;
}

// Larguras medidas nas proprias fontes: permitem encaixar o texto com precisao
// sem depender do navegador, inclusive no arquivo exportado.
const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ .,!?&-+/:'\"#$%@*()Ç";
const DIGITS = "0123456789";

function metrics(
  family: string,
  weight: number,
  cap: number,
  digits: string,
  chars: string,
): FontMetrics {
  const widths: Record<string, number> = {};
  digits.split(" ").forEach((value, i) => (widths[DIGITS[i]] = Number(value)));
  chars.split(" ").forEach((value, i) => (widths[CHARS[i]] = Number(value)));
  return { family, weight, cap, widths };
}

const FONTS: Record<BrutalFont, FontMetrics> = {
  anton: metrics(
    "Anton",
    400,
    859,
    "494 331 494 494 494 494 494 494 494 494",
    "485 479 474 493 412 399 485 499 227 466 472 397 746 498 486 472 494 477 461 396 474 469 712 484 446 410 234 229 236 229 492 520 311 355 405 242 214 429 546 462 1057 864 452 291 291 474",
  ),
  archivo: metrics(
    "Archivo Black",
    400,
    688,
    "667 667 667 667 667 667 667 667 667 667",
    "778 778 778 778 722 667 833 833 389 667 833 667 944 833 833 722 833 778 722 722 833 778 1000 778 778 722 333 333 333 333 611 889 333 660 278 333 278 500 660 667 1000 740 556 389 389 778",
  ),
  rubik: metrics(
    "Rubik Mono One",
    400,
    703,
    "850 850 850 850 850 850 850 850 850 850",
    "850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850 850",
  ),
  unbounded: metrics(
    "Unbounded",
    900,
    750,
    "946 552 865 862 899 828 878 785 918 878",
    "996 907 949 946 812 791 976 956 378 824 895 781 1275 995 976 837 977 876 870 840 889 968 1390 922 957 830 236 328 330 352 739 982 384 620 485 350 306 562 877 843 1349 1066 548 430 430 949",
  ),
};

const MICRO = { family: "Space Mono", advance: 0.612 };

export function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function measure(text: string, font: FontMetrics) {
  const plain = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return [...plain].reduce(
    (total, char) => total + (font.widths[char] ?? font.widths.O),
    0,
  );
}

/** Divide em ate `max` linhas com comprimentos parecidos. */
export function balanceLines(text: string, max: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 1 || max <= 1) return [words.join(" ")];
  let best = [words.join(" ")];
  let bestScore = Infinity;
  const visit = (start: number, lines: string[]) => {
    if (start === words.length) {
      const longest = Math.max(...lines.map((line) => line.length));
      const shortest = Math.min(...lines.map((line) => line.length));
      const score = longest + (longest - shortest) * 0.35;
      if (score < bestScore) {
        bestScore = score;
        best = lines;
      }
      return;
    }
    if (lines.length === max) return;
    for (let end = start + 1; end <= words.length; end += 1) {
      visit(end, [...lines, words.slice(start, end).join(" ")]);
    }
  };
  visit(0, []);
  return best;
}

export interface TypeStyle {
  font: BrutalFont;
  fill: string;
  stroke?: string;
  strokeWidth?: number;
}

function drawLine(
  text: string,
  x: number,
  baseline: number,
  width: number,
  height: number,
  { font, fill, stroke, strokeWidth = 1 }: TypeStyle,
) {
  const face = FONTS[font];
  const size = (height / face.cap) * 1000;
  const natural = (measure(text, face) / 1000) * size;
  const stretch = natural > 0 ? width / natural : 1;
  const outline = stroke
    ? ` stroke="${stroke}" stroke-width="${strokeWidth}" paint-order="stroke" vector-effect="non-scaling-stroke"`
    : "";
  return `<text transform="translate(${x.toFixed(2)},${baseline.toFixed(2)}) scale(${stretch.toFixed(4)},1)" font-family="'${face.family}',Impact,sans-serif" font-weight="${face.weight}" font-size="${size.toFixed(2)}" fill="${fill}"${outline}>${escapeXml(text)}</text>`;
}

const hasTopAccent = (text: string) =>
  /[\u0300-\u0304\u0308]/.test(text.normalize("NFD"));

export interface BlockResult {
  markup: string;
  /** Altura realmente ocupada. */
  height: number;
  width: number;
}

/**
 * Linhas justificadas que preenchem o retangulo. A deformacao e limitada:
 * passou do limite, o bloco encolhe em vez de esmagar as letras.
 */
export function fitBlock(
  lines: string[],
  rect: Rect,
  style: TypeStyle,
  { gap = 5, maxTall = 2.1, maxFlat = 0.62, align = "start" } = {},
): BlockResult {
  const face = FONTS[style.font];
  const visible = lines.filter(Boolean);
  if (visible.length === 0) return { markup: "", height: 0, width: 0 };
  // Acentos ocupam espaco acima da linha: a folga evita colisao entre linhas.
  const gaps = visible.map((line) =>
    hasTopAccent(line) ? 0.24 : 0,
  );
  const naturals = visible.map(
    (line) => (rect.w * face.cap) / Math.max(1, measure(line, face)),
  );
  const demand = naturals.reduce((sum, h, i) => sum + h * (1 + gaps[i]), 0);
  const room = rect.h - gap * (visible.length - 1);
  let factor = room / demand;
  let width = rect.w;
  if (factor < maxFlat) {
    width = rect.w * (factor / maxFlat);
    factor = maxFlat * (width / rect.w);
  }
  factor = Math.min(factor, maxTall);

  const x = align === "end" ? rect.x + rect.w - width : rect.x;
  let y = rect.y;
  let markup = "";
  visible.forEach((line, i) => {
    const height = naturals[i] * factor;
    y += height * (1 + gaps[i]);
    markup += drawLine(line, x, y, width, height, style);
    y += gap;
  });
  return { markup, height: y - gap - rect.y, width };
}

/** Testa de 1 a `max` linhas e fica com a quebra que mais ocupa o espaco. */
export function fitText(
  text: string,
  max: number,
  rect: Rect,
  style: TypeStyle,
  options?: Parameters<typeof fitBlock>[3],
): BlockResult {
  let best = fitBlock([text], rect, style, options);
  for (let count = 2; count <= max; count += 1) {
    const next = fitBlock(balanceLines(text, count), rect, style, options);
    if (next.width * next.height > best.width * best.height) best = next;
  }
  return best;
}

/** Uma linha com altura fixa, sem passar da largura maxima. */
export function lineOfHeight(
  text: string,
  x: number,
  baseline: number,
  height: number,
  maxWidth: number,
  style: TypeStyle,
  align: "start" | "middle" | "end" = "start",
) {
  const face = FONTS[style.font];
  const natural = (measure(text, face) / face.cap) * height;
  const width = Math.min(natural, maxWidth);
  const shift = align === "start" ? 0 : align === "end" ? width : width / 2;
  return drawLine(text, x - shift, baseline, width, height, style);
}

/** Entrelinha com folga para acento e cedilha. */
const LEADING = 1.4;

/** Frase no pe do quadro, na maior letra que cabe, com as linhas do mesmo tamanho. */
export function evenLines(
  text: string,
  { x, y, w, h }: { x: number; y: number; w: number; h: number },
  maxHeight: number,
  style: TypeStyle,
) {
  const face = FONTS[style.font];
  let height = maxHeight;
  let lines: string[] = [];
  for (; ; height -= 0.5) {
    lines = [];
    for (const word of text.trim().split(/\s+/)) {
      const last = lines[lines.length - 1];
      const joined = last ? `${last} ${word}` : word;
      const fits = (measure(joined, face) / face.cap) * height <= w;
      if (last && fits) lines[lines.length - 1] = joined;
      else lines.push(word);
    }
    const widest = Math.max(...lines.map((line) => measure(line, face)));
    const isFitting =
      lines.length * height * LEADING <= h && (widest / face.cap) * height <= w;
    if (isFitting || height <= 4) break;
  }
  return lines
    .map((line, i) =>
      lineOfHeight(line, x, y + h - (lines.length - 1 - i) * height * LEADING, height, w, style),
    )
    .join("");
}

export function micro(
  text: string,
  x: number,
  y: number,
  size: number,
  fill: string,
  anchor: "start" | "middle" | "end" = "start",
) {
  return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-family="'${MICRO.family}',monospace" font-weight="700" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${escapeXml(text)}</text>`;
}

export const microWidth = (text: string, size: number) =>
  text.length * size * MICRO.advance;

export function wrapMicro(text: string, width: number, size: number) {
  const limit = Math.max(4, Math.floor(width / (size * MICRO.advance)));
  const lines: string[] = [];
  let current = "";
  for (const word of text.trim().split(/\s+/)) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > limit && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}
