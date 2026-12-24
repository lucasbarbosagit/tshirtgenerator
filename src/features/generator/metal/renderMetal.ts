import { ringText, textRatio, warpText } from "../bootleg/warpText";
import { getImage } from "../brutal/imagery";
import {
  wearMask,
  type ArtPart,
  type TextField,
} from "../brutal/renderBrutal";
import {
  screenPrint,
  silhouette,
  type Rect,
  type ToneMap,
} from "../brutal/tone";
import {
  MAX_DATES,
  METAL_PALETTES,
  type MetalDesign,
  type MetalLayout,
  type MetalPalette,
} from "./design";
import { drawLettering } from "./lettering";
import { drawSigil, drawWings, invertedCross } from "./symbols";

export interface MetalInput {
  design: MetalDesign;
  seed: number;
  brand: string;
  photo: ToneMap | null;
  draft?: boolean;
}

interface Kit {
  design: MetalDesign;
  colors: MetalPalette;
  seed: number;
  brand: string;
  photo: ToneMap | null;
  draft: boolean;
  add: (
    id: string,
    label: string,
    box: Rect,
    markup: string,
    fields?: TextField[],
  ) => void;
}

const INK = "#0b0b0b";
const f = (value: number) => value.toFixed(1);

/** Letreiro com contorno preto, para se soltar do que esta atras. */
function addLogo(k: Kit, area: Rect) {
  const text = k.design.band.trim().toUpperCase();
  if (!text) return area;
  const { path, box } = drawLettering(text, area, {
    seed: k.seed,
    thorns: k.design.thorns,
  });
  const { logo } = k.colors;
  const art =
    k.design.fill === "outline"
      ? `<path d="${path}" fill="${logo}" stroke="${logo}" stroke-width="4.4" stroke-linejoin="round"/><path d="${path}" fill="${INK}"/>`
      : `<path d="${path}" fill="${INK}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="${path}" fill="${logo}"/>`;
  k.add("band", "Letreiro", box, art, ["band"]);
  return box;
}

/** Desenho central: recorte com contorno preto e tinta clara. */
function drawSubject(k: Kit, box: Rect) {
  const map = k.photo ?? getImage(k.design.subject);
  const shape = k.photo ? "circle" : "rect";
  const pitch = k.draft ? 4.4 : 2;
  let art =
    silhouette(map, box, INK, undefined, shape, 3) +
    screenPrint(map, box, {
      color: k.colors.bone,
      ink: "light",
      treatment: "pixels",
      pitch: pitch * 1.25,
      shape,
    });
  const { logo, bone } = k.colors;
  if (!k.photo && k.design.subject === "skull" && logo !== bone) {
    // Brasa no fundo das orbitas da gravura.
    const scale = Math.max(box.w / 320, box.h / 384);
    const left = box.x + (box.w - 320 * scale) / 2;
    const top = box.y + (box.h - 384 * scale) / 2;
    art += [107, 213]
      .map((x) => {
        const cx = left + x * scale;
        const cy = top + 184 * scale;
        return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(5.5 * scale)}" fill="${logo}"/>`;
      })
      .join("");
  }
  return art;
}

function line(
  text: string,
  center: number,
  y: number,
  height: number,
  maxWidth: number,
  color: string,
) {
  const ratio = textRatio(text, "gothic", 26);
  const used = Math.min(height, maxWidth / ratio);
  const width = used * ratio;
  const x = center - width / 2;
  return {
    markup: `<path d="${warpText(text, "gothic", { x, width, top: () => y, bottom: () => y + used }, 26)}" fill="${color}"/>`,
    box: { x: x - 4, y: y - 5, w: width + 8, h: used + 11 },
  };
}

/** Frase em ate duas linhas, no tipo gotico. */
function addVerse(k: Kit, y: number, height: number, maxWidth = 330) {
  const text = k.design.verse.trim();
  if (!text) return y;
  const words = text.split(/\s+/);
  let rows = [text];
  if (textRatio(text, "gothic", 26) * height > maxWidth && words.length > 1) {
    let best = 1;
    let shortest = Infinity;
    for (let i = 1; i < words.length; i += 1) {
      const longest = Math.max(
        words.slice(0, i).join(" ").length,
        words.slice(i).join(" ").length,
      );
      if (longest < shortest) {
        shortest = longest;
        best = i;
      }
    }
    rows = [words.slice(0, best).join(" "), words.slice(best).join(" ")];
  }
  let markup = "";
  let cursor = y;
  let widest = 0;
  for (const row of rows) {
    const art = line(row, 200, cursor, height, maxWidth, k.colors.bone);
    markup += art.markup;
    widest = Math.max(widest, art.box.w);
    cursor += height * 1.62;
  }
  k.add(
    "verse",
    "Frase",
    { x: 200 - widest / 2, y: y - 5, w: widest, h: cursor - y + 2 },
    markup,
    ["verse"],
  );
  return cursor;
}

function addSignature(k: Kit, y: number) {
  const text = `${k.brand ? `${k.brand} ` : ""}${String(k.seed).padStart(5, "0")}`;
  const ratio = textRatio(text, "impact", 130);
  const width = ratio * 7;
  k.add(
    "brand",
    "Assinatura",
    { x: 200 - width / 2 - 4, y: y - 4, w: width + 8, h: 15 },
    `<path d="${warpText(text, "impact", { x: 200 - width / 2, width, top: () => y, bottom: () => y + 7 }, 130)}" fill="${k.colors.logo}"/>`,
    ["brand"],
  );
}

function ritual(k: Kit) {
  const cy = 290;
  const r = 118;
  const sigil = drawSigil(k.design.sigil, 200, cy, r, k.colors.logo);
  if (sigil) {
    k.add("sigil", "Símbolo", { x: 200 - r, y: cy - r, w: r * 2, h: r * 2 }, sigil);
  }
  if (k.design.wings) {
    k.add(
      "wings",
      "Asas",
      { x: 42, y: cy - 88, w: 316, h: 150 },
      drawWings(200, cy - 8, 158, INK, k.colors.bone),
    );
  }
  const box = { x: 200 - 78, y: cy - 94, w: 156, h: 188 };
  k.add("subject", "Desenho", box, drawSubject(k, box));
  addLogo(k, { x: 14, y: 8, w: 372, h: 172 });
  const end = addVerse(k, 424, 12.5);
  addSignature(k, Math.min(466, end + 1));
}

function logoOnly(k: Kit) {
  const box = addLogo(k, { x: 6, y: 70, w: 388, h: 250 });
  const y = box.y + box.h + 18;
  const crosses =
    k.design.sigil === "none"
      ? ""
      : [-1, 1]
          .map((side) =>
            invertedCross(200 + side * 176, y + 8, 26, k.colors.logo),
          )
          .join("");
  k.add("crosses", "Cruzes", { x: 14, y: y - 8, w: 372, h: 32 }, crosses);
  const end = addVerse(k, y, 14, 300);
  addSignature(k, end + 6);
}

function altar(k: Kit) {
  const sigil = drawSigil(k.design.sigil, 200, 176, 142, k.colors.logo);
  if (sigil) {
    k.add("sigil", "Símbolo", { x: 58, y: 34, w: 284, h: 284 }, sigil);
  }
  if (k.design.wings) {
    k.add(
      "wings",
      "Asas",
      { x: 6, y: 62, w: 388, h: 190 },
      drawWings(200, 170, 194, INK, k.colors.bone),
    );
  }
  const box = { x: 86, y: 34, w: 228, h: 274 };
  k.add("subject", "Desenho", box, drawSubject(k, box));
  addLogo(k, { x: 6, y: 246, w: 388, h: 176 });
  const end = addVerse(k, 430, 11.5);
  addSignature(k, Math.min(468, end + 1));
}

function tour(k: Kit) {
  const verse = k.design.verse.trim();
  const r = 74;
  const cy = 210;
  const sigil = drawSigil(k.design.sigil, 200, cy, r, k.colors.logo);
  if (sigil) {
    k.add("sigil", "Símbolo", { x: 200 - r, y: cy - r, w: r * 2, h: r * 2 }, sigil);
  }
  const box = { x: 200 - 48, y: cy - 58, w: 96, h: 115 };
  k.add("subject", "Desenho", box, drawSubject(k, box));
  addLogo(k, { x: 14, y: 6, w: 372, h: 150 });
  if (verse && textRatio(verse, "gothic", 40) < 34) {
    k.add(
      "verse",
      "Frase",
      { x: 110, y: 276, w: 180, h: 32 },
      `<path d="${ringText(verse, "gothic", { cx: 200, cy, radius: r * 1.36, height: 9, maxAngle: 2.2, isBottom: true }, 40)}" fill="${k.colors.bone}"/>`,
      ["verse"],
    );
  }
  const rows = k.design.dates
    .split("\n")
    .map((row) => row.trim())
    .filter(Boolean)
    .slice(0, MAX_DATES);
  const step = Math.min(19, 138 / Math.max(1, rows.length));
  const height = Math.min(10.5, step * 0.58);
  const art = rows
    .map((row, i) => {
      const y = 322 + i * step;
      const [date, ...city] = row.split(/\s+/);
      const place = city.join(" ");
      if (!/\d/.test(date) || !place) {
        return line(row, 200, y, height, 300, k.colors.bone).markup;
      }
      // Data a esquerda, cidade a direita, pontilhado entre as duas.
      const text = (value: string, side: 1 | -1, color: string) => {
        const ratio = textRatio(value, "gothic", 20);
        const width = Math.min(170, ratio * height);
        const x = side < 0 ? 66 : 334 - width;
        return {
          width,
          markup: `<path d="${warpText(value, "gothic", { x, width, top: () => y, bottom: () => y + height }, 20)}" fill="${color}"/>`,
        };
      };
      const left = text(date, -1, k.colors.logo);
      const right = text(place, 1, k.colors.bone);
      const from = 66 + left.width + 8;
      const to = 334 - right.width - 8;
      return `${left.markup}${right.markup}<path d="M${f(from)} ${f(y + height - 1)}H${f(to)}" stroke="${k.colors.logo}" stroke-width="1.6" stroke-dasharray="0 5" stroke-linecap="round"/>`;
    })
    .join("");
  k.add(
    "dates",
    "Datas",
    { x: 60, y: 316, w: 280, h: Math.max(20, rows.length * step) },
    art,
    ["dates"],
  );
  addSignature(k, 466);
}

const COMPOSERS: Record<MetalLayout, (kit: Kit) => void> = {
  ritual,
  logo: logoOnly,
  altar,
  tour,
};

export function renderMetal({
  design,
  seed,
  brand,
  photo,
  draft = false,
}: MetalInput) {
  const colors =
    METAL_PALETTES.find((item) => item.id === design.palette) ??
    METAL_PALETTES[0];
  const offsets = design.offsets[design.layout] ?? {};
  const parts: ArtPart[] = [];
  let markup = "";

  COMPOSERS[design.layout]({
    design,
    colors,
    seed,
    brand: brand.trim().toUpperCase(),
    photo,
    draft,
    add: (id, label, box, content, fields) => {
      if (!content) return;
      parts.push({ id, label, ...box, fields });
      const offset = offsets[id];
      markup +=
        offset && (offset.x !== 0 || offset.y !== 0)
          ? `<g transform="translate(${offset.x},${offset.y})">${content}</g>`
          : content;
    },
  });

  if (design.wear > 0 && !draft) {
    markup = `<defs>${wearMask("metalWear", design.wear, seed)}</defs><g mask="url(#metalWear)">${markup}</g>`;
  }
  return { markup, parts };
}
