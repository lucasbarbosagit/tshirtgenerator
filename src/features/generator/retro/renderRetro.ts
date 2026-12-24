import { type OutlineFontId } from "../bootleg/outlineFonts";
import {
  ringText,
  textRatio,
  warpText,
  type Envelope,
} from "../bootleg/warpText";
import {
  wearMask,
  type ArtPart,
  type TextField,
} from "../brutal/renderBrutal";
import { screenPrint, type Rect, type ToneMap } from "../brutal/tone";
import {
  RETRO_PALETTES,
  type RetroDesign,
  type RetroLayout,
  type RetroPalette,
} from "./design";
import { drawScene, stripedSun } from "./scenes";

export interface RetroInput {
  design: RetroDesign;
  seed: number;
  brand: string;
  photo: ToneMap | null;
  draft?: boolean;
}

interface Kit {
  headline: string;
  tagline: string;
  footnote: string;
  tones: RetroPalette["tones"];
  font: OutlineFontId;
  script: OutlineFontId;
  seed: number;
  /** Paisagem ou foto, recortada na forma indicada. */
  picture: (id: string, box: Rect, clip: string) => string;
  add: (
    id: string,
    label: string,
    box: Rect,
    markup: string,
    fields?: TextField[],
  ) => void;
}

const f = (value: number) => value.toFixed(1);
const INK = "#0b0b0b";

/** Letreiro com sombras em degraus nas cores da paleta. */
function headline(
  k: Kit,
  area: Rect,
  bend: number,
  { steps = 3, fill = k.tones[0] } = {},
) {
  if (!k.headline) return { markup: "", box: area };
  const tracking = 14;
  const ratio = textRatio(k.headline, k.font, tracking);
  const height = Math.min(area.h, (area.w / ratio) * 1.5);
  const width = Math.min(area.w, height * ratio * 1.35);
  const x = area.x + (area.w - width) / 2;
  const y = area.y + (area.h - height) / 2;
  const curve = (u: number) => bend * (u * 2 - 1) ** 2;
  const envelope: Envelope = {
    x,
    width,
    top: (u) => y + curve(u),
    bottom: (u) => y + height + curve(u),
  };
  const path = warpText(k.headline, k.font, envelope, tracking);
  const shadows = [k.tones[4], k.tones[3], k.tones[2]].slice(-steps);
  const gap = 4.2;
  const layers = shadows
    .map((color, i) => {
      const shift = (shadows.length - i) * gap;
      return `<path d="${path}" transform="translate(${f(shift * 0.8)},${f(shift)})" fill="${color}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke"/>`;
    })
    .join("");
  return {
    markup: `${layers}<path d="${path}" fill="${fill}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke"/>`,
    box: {
      x,
      y: y + Math.min(0, bend),
      w: width + 10,
      h: height + Math.abs(bend) + 12,
    },
  };
}

function script(k: Kit, baseline: number, maxHeight: number, maxWidth: number) {
  if (!k.tagline) return { markup: "", box: null };
  const ratio = textRatio(k.tagline, k.script);
  const height = Math.min(maxHeight, maxWidth / ratio);
  const width = height * ratio;
  const x = 200 - width / 2;
  const rise = Math.min(12, width * 0.04);
  const path = warpText(k.tagline, k.script, {
    x,
    width,
    top: (u) => baseline - height + rise * (0.5 - u),
    bottom: (u) => baseline + rise * (0.5 - u),
  });
  return {
    markup:
      `<path d="${path}" transform="translate(2,3)" fill="${k.tones[4]}" stroke="${k.tones[4]}" stroke-width="6" stroke-linejoin="round"/>` +
      `<path d="${path}" fill="${k.tones[0]}" stroke="${k.tones[4]}" stroke-width="5" stroke-linejoin="round" paint-order="stroke"/>`,
    box: { x: x - 5, y: baseline - height - 8, w: width + 12, h: height + 20 },
  };
}

function addScript(k: Kit, baseline: number, height: number, width: number) {
  const art = script(k, baseline, height, width);
  if (art.box) k.add("tagline", "Frase", art.box, art.markup, ["tagline"]);
}

/** Linha pequena entre dois filetes. */
function addFootnote(k: Kit, y: number, maxWidth = 230) {
  if (!k.footnote) return;
  const ratio = textRatio(k.footnote, "impact", 130);
  const height = Math.min(9.5, maxWidth / ratio);
  const width = height * ratio;
  const x = 200 - width / 2;
  const side = Math.min(54, 178 - width / 2);
  const middle = f(y + height / 2);
  const rules =
    side > 12
      ? `<path d="M${f(x - 10 - side)} ${middle}h${f(side)}M${f(x + width + 10)} ${middle}h${f(side)}" stroke="${k.tones[1]}" stroke-width="2.4"/>`
      : "";
  k.add(
    "footnote",
    "Linha pequena",
    { x: x - 6, y: y - 5, w: width + 12, h: height + 10 },
    `${rules}<path d="${warpText(k.footnote, "impact", { x, width, top: () => y, bottom: () => y + height }, 130)}" fill="${k.tones[0]}"/>`,
    ["footnote", "brand"],
  );
}

function star(cx: number, cy: number, r: number, fill: string) {
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const radius = i % 2 === 0 ? r : r * 0.45;
    return `${f(cx + Math.cos(angle) * radius)} ${f(cy + Math.sin(angle) * radius)}`;
  });
  return `<path d="M${points.join("L")}z" fill="${fill}"/>`;
}

function sunset(k: Kit) {
  const cy = 262;
  const r = 132;
  const box = { x: 200 - r, y: cy - r, w: r * 2, h: r * 2 };
  const rings = [k.tones[3], k.tones[2], k.tones[1]]
    .map(
      (color, i) =>
        `<circle cx="200" cy="${cy}" r="${r + 21 - i * 7}" fill="${color}"/>`,
    )
    .join("");
  k.add(
    "scene",
    "Paisagem",
    box,
    rings + k.picture("s", box, `<circle cx="200" cy="${cy}" r="${r}"/>`),
  );
  const title = headline(k, { x: 18, y: 20, w: 358, h: 92 }, 26);
  k.add("headline", "Título", title.box, title.markup, ["headline"]);
  addScript(k, 420, 42, 330);
  addFootnote(k, 450);
}

function badge(k: Kit) {
  const cx = 200;
  const cy = 240;
  const inner = 116;
  const box = { x: cx - inner, y: cy - inner, w: inner * 2, h: inner * 2 };
  k.add(
    "scene",
    "Emblema",
    { x: 14, y: 54, w: 372, h: 372 },
    `<circle cx="${cx}" cy="${cy}" r="186" fill="${k.tones[0]}"/><circle cx="${cx}" cy="${cy}" r="180" fill="${k.tones[4]}"/><circle cx="${cx}" cy="${cy}" r="${inner + 9}" fill="${k.tones[2]}"/><circle cx="${cx}" cy="${cy}" r="${inner + 5}" fill="${k.tones[0]}"/>` +
      k.picture("b", box, `<circle cx="${cx}" cy="${cy}" r="${inner}"/>`),
  );
  if (k.headline) {
    k.add(
      "headline",
      "Título",
      { x: 60, y: 60, w: 280, h: 62 },
      `<path d="${ringText(k.headline, k.font, { cx, cy, radius: 132, height: 36, maxAngle: 2.75 }, 30)}" fill="${k.tones[0]}"/>`,
      ["headline"],
    );
  }
  const lower = k.tagline || k.footnote;
  if (lower) {
    k.add(
      "tagline",
      "Frase",
      { x: 90, y: 366, w: 220, h: 54 },
      `<path d="${ringText(lower.toUpperCase(), "impact", { cx, cy, radius: 163, height: 18, maxAngle: 2.1, isBottom: true }, 90)}" fill="${k.tones[1]}"/>`,
      ["tagline"],
    );
  }
  const side = (sign: number) =>
    [-0.16, 0, 0.16]
      .map((turn, i) => {
        const angle = turn + 0.16;
        return star(
          cx + sign * Math.cos(angle) * 152,
          cy + Math.sin(angle) * 152,
          i === 1 ? 9 : 5.5,
          k.tones[2],
        );
      })
      .join("");
  k.add(
    "stars",
    "Estrelas",
    { x: 28, y: 224, w: 344, h: 84 },
    side(-1) + side(1),
  );
}

function rainbow(k: Kit) {
  const cx = 200;
  const cy = 196;
  const thickness = 17;
  const outer = 178;
  const foot = 306;
  const arch = (r: number) =>
    `M${f(cx - r)} ${foot}V${cy}A${f(r)} ${f(r)} 0 0 1 ${f(cx + r)} ${cy}V${foot}z`;
  const inner = outer - thickness * 4;
  const bands = [k.tones[4], k.tones[3], k.tones[2], k.tones[1]]
    .map((color, i) => `<path d="${arch(outer - i * thickness)}" fill="${color}"/>`)
    .join("");
  const box = {
    x: cx - inner,
    y: cy - inner,
    w: inner * 2,
    h: foot - cy + inner,
  };
  k.add(
    "scene",
    "Faixas",
    { x: cx - outer, y: cy - outer, w: outer * 2, h: foot - cy + outer },
    bands + k.picture("r", box, `<path d="${arch(inner)}"/>`),
  );
  const title = headline(k, { x: 14, y: 300, w: 364, h: 92 }, 0);
  k.add("headline", "Título", title.box, title.markup, ["headline"]);
  addScript(k, 440, 30, 320);
  addFootnote(k, 458);
}

function card(k: Kit) {
  const box = { x: 52, y: 14, w: 296, h: 452 };
  const picture = { x: 64, y: 26, w: 272, h: 332 };
  k.add(
    "scene",
    "Cartão",
    box,
    `<rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx="16" fill="${k.tones[0]}"/>` +
      `<rect x="${picture.x}" y="${picture.y}" width="${picture.w}" height="${box.h - 24}" rx="8" fill="${k.tones[4]}"/>` +
      k.picture(
        "c",
        picture,
        `<rect x="${picture.x}" y="${picture.y}" width="${picture.w}" height="${picture.h}" rx="8"/>`,
      ),
  );
  const title = headline(k, { x: 70, y: 332, w: 254, h: 64 }, 0, { steps: 2 });
  k.add("headline", "Título", title.box, title.markup, ["headline"]);
  addScript(k, 428, 22, 240);
  addFootnote(k, 443, 150);
}

function stack(k: Kit) {
  const r = 118;
  const cy = 144;
  k.add(
    "scene",
    "Sol",
    { x: 200 - r, y: cy - r, w: r * 2, h: r + 40 },
    stripedSun(200, cy, r, k.tones[2], "retroStackSun"),
  );
  if (k.headline) {
    const ratio = textRatio(k.headline, k.font, 14);
    const height = Math.min(74, Math.max(40, (364 / ratio) * 1.35));
    const width = Math.min(364, height * ratio * 1.35);
    const x = 200 - width / 2;
    const step = height * 0.42;
    const top = 402 - height - step * 4;
    const path = warpText(
      k.headline,
      k.font,
      { x, width, top: () => 0, bottom: () => height },
      14,
    );
    const rows = [k.tones[4], k.tones[3], k.tones[2], k.tones[1], k.tones[0]]
      .map(
        (color, i) =>
          `<path d="${path}" transform="translate(0,${f(top + i * step)})" fill="${color}" stroke="${INK}" stroke-width="5" stroke-linejoin="round" paint-order="stroke"/>`,
      )
      .join("");
    k.add(
      "headline",
      "Título",
      { x, y: top, w: width, h: height + step * 4 },
      rows,
      ["headline"],
    );
  }
  addScript(k, 440, 26, 320);
  addFootnote(k, 458);
}

const COMPOSERS: Record<RetroLayout, (kit: Kit) => void> = {
  sunset,
  badge,
  rainbow,
  card,
  stack,
};

export function renderRetro({
  design,
  seed,
  brand,
  photo,
  draft = false,
}: RetroInput) {
  const { tones } =
    RETRO_PALETTES.find((item) => item.id === design.palette) ??
    RETRO_PALETTES[0];
  const offsets = design.offsets[design.layout] ?? {};
  const parts: ArtPart[] = [];
  let markup = "";

  COMPOSERS[design.layout]({
    headline: design.headline.trim().toUpperCase(),
    tagline: design.tagline.trim(),
    footnote: [design.footnote.trim(), brand.trim()]
      .filter(Boolean)
      .join("  •  ")
      .toUpperCase(),
    tones,
    font: design.font,
    script: design.script,
    seed,
    picture: (id, box, clip) => {
      const clipId = `retroClip${id}`;
      const content = photo
        ? `<rect x="${f(box.x)}" y="${f(box.y)}" width="${f(box.w)}" height="${f(box.h)}" fill="${tones[1]}"/>` +
          screenPrint(photo, box, {
            color: tones[4],
            ink: "dark",
            treatment: "dots",
            pitch: draft ? 4.4 : 2.4,
          })
        : drawScene(
            design.scene,
            box,
            tones,
            seed,
            `retro${id}`,
            draft ? 6 : 3.4,
          );
      return `<defs><clipPath id="${clipId}">${clip}</clipPath></defs><g clip-path="url(#${clipId})">${content}</g>`;
    },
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
    markup = `<defs>${wearMask("retroWear", design.wear, seed)}</defs><g mask="url(#retroWear)">${markup}</g>`;
  }
  return { markup, parts };
}
