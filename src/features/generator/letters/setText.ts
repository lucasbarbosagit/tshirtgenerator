import { TYPO_FACES, type TypoFace, type TypoFaceId } from "./textFaces";

/** Linha de texto ja composta, em unidades da fonte, com a tinta medida. */
export interface Setting {
  text: string;
  glyphs: { char: string; path: string; x: number }[];
  cap: number;
  /** Limites da tinta; y cresce para baixo e a linha de base e 0. */
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const plain = (char: string) =>
  char.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const boundsCache = new Map<string, [number, number, number, number]>();

function getBounds(path: string): [number, number, number, number] {
  let bounds = boundsCache.get(path);
  if (!bounds) {
    const numbers = path.match(/-?\d+/g)?.map(Number) ?? [];
    const xs = numbers.filter((_, i) => i % 2 === 0);
    const ys = numbers.filter((_, i) => i % 2 === 1);
    bounds = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    boundsCache.set(path, bounds);
  }
  return bounds;
}

/** `tracking` em milesimos do corpo; titulos grandes pedem valor negativo. */
export function setText(
  text: string,
  source: TypoFaceId | TypoFace,
  tracking = 0,
): Setting {
  const face: TypoFace =
    typeof source === "string" ? TYPO_FACES[source] : source;
  const setting: Setting = {
    text,
    glyphs: [],
    cap: face.cap,
    left: Infinity,
    right: -Infinity,
    top: Infinity,
    bottom: -Infinity,
  };
  let x = 0;
  let previous = "";
  for (const char of text) {
    const glyph = face.glyphs[char] ?? face.glyphs[plain(char)];
    if (!glyph) continue;
    const [advance, path] = glyph;
    x += face.pairs[previous + plain(char)] ?? 0;
    if (path) {
      const [x0, y0, x1, y1] = getBounds(path);
      setting.left = Math.min(setting.left, x + x0);
      setting.right = Math.max(setting.right, x + x1);
      setting.top = Math.min(setting.top, y0);
      setting.bottom = Math.max(setting.bottom, y1);
      setting.glyphs.push({ char, path, x });
    }
    x += advance + tracking;
    previous = plain(char);
  }
  if (setting.glyphs.length === 0) {
    return { ...setting, left: 0, right: 1, top: -face.cap, bottom: 0 };
  }
  return setting;
}

export const inkWidth = (setting: Setting) => setting.right - setting.left;

/** Contorno com a tinta comecando em `x` e a linha de base em `baseline`. */
export function drawText(
  { glyphs, left }: Setting,
  x: number,
  baseline: number,
  scaleX: number,
  scaleY = scaleX,
  include: (char: string) => boolean = () => true,
): string {
  let result = "";
  for (const glyph of glyphs) {
    if (!include(glyph.char)) continue;
    let isX = true;
    result += glyph.path.replace(/-?\d+/g, (value) => {
      const number = Number(value);
      const mapped = isX
        ? x + (number + glyph.x - left) * scaleX
        : baseline + number * scaleY;
      isX = !isX;
      return mapped.toFixed(2);
    });
  }
  return result;
}
