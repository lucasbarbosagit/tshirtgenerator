import { type OutlineFontId } from "../letters/outlineFonts";
import {
  textRatio,
  warpText,
  type Envelope,
} from "../letters/warpText";
import { collectParts, type AddPart } from "../art";
import { screenPrint, type Rect, type ToneMap } from "../print/tone";
import {
  getRetroPalette,
  type RetroDesign,
  type RetroLayout,
  type RetroPalette,
  type SceneId,
} from "./design";
import { type Fabric } from "../shirtColors";
import { coconutPalm } from "../print/palms";
import { createRandom } from "../random";
import { drawVehicle, drawScene } from "./scenes";

export interface RetroInput {
  design: RetroDesign;
  seed: number;
  brand: string;
  photo: ToneMap | null;
  fabric: Fabric;
  draft?: boolean;
}

interface Kit {
  headline: string;
  tagline: string;
  footnote: string;
  tones: RetroPalette["tones"];
  /** Contorno do letreiro. */
  outline: string;
  /** Texto e filete impressos direto no tecido. */
  loose: { text: string; rule: string };
  font: OutlineFontId;
  script: OutlineFontId;
  seed: number;
  /** Foto enviada fica no lugar da paisagem e do carro. */
  scene: SceneId | null;
  /** Paisagem ou foto, recortada na forma indicada. */
  picture: (id: string, box: Rect, clip: string) => string;
  add: AddPart;
}

const f = (value: number) => value.toFixed(1);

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
      return `<path d="${path}" transform="translate(${f(shift * 0.8)},${f(shift)})" fill="${color}" stroke="${k.outline}" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke"/>`;
    })
    .join("");
  return {
    markup: `${layers}<path d="${path}" fill="${fill}" stroke="${k.outline}" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke"/>`,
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
function addFootnote(k: Kit, y: number, maxWidth = 230, loose = true) {
  if (!k.footnote) return;
  const ratio = textRatio(k.footnote, "impact", 130);
  const height = Math.min(9.5, maxWidth / ratio);
  const width = height * ratio;
  const x = 200 - width / 2;
  const side = Math.min(54, 178 - width / 2);
  const middle = f(y + height / 2);
  const rules =
    side > 12
      ? `<path d="M${f(x - 10 - side)} ${middle}h${f(side)}M${f(x + width + 10)} ${middle}h${f(side)}" stroke="${loose ? k.loose.rule : k.tones[1]}" stroke-width="2.4"/>`
      : "";
  k.add(
    "footnote",
    "Linha pequena",
    { x: x - 6, y: y - 5, w: width + 12, h: height + 10 },
    `${rules}<path d="${warpText(k.footnote, "impact", { x, width, top: () => y, bottom: () => y + height }, 130)}" fill="${loose ? k.loose.text : k.tones[0]}"/>`,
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

/**
 * A estampa de loja de carro antigo: titulo em arco, sol em faixas com
 * coqueiros, o carro saindo dele e a frase manuscrita embaixo.
 */
function cruise(k: Kit) {
  const cx = 200;
  const cy = 232;
  const r = 138;
  const horizon = cy + 74;
  const [cream, warm, sun, relief] = k.tones;
  const isCar = k.scene === "muscle" || k.scene === "beetle";
  const half = Math.sqrt(r ** 2 - (horizon - cy) ** 2);
  const dome = `M${f(cx - half)} ${horizon}A${r} ${r} 0 1 1 ${f(cx + half)} ${horizon}z`;
  const box = { x: cx - r, y: cy - r, w: r * 2, h: horizon - cy + r };
  let scenery: string;
  if (isCar) {
    // Ceu em faixas chapadas, do quente ao frio, com frestas que crescem.
    const bands = [sun, sun, warm, warm, cream, relief, relief];
    const step = box.h / bands.length;
    const stripes = bands
      .map((color, i) => {
        const gap = 1.2 + i * 0.7;
        return `<rect x="${f(box.x)}" y="${f(box.y + i * step)}" width="${f(box.w)}" height="${f(step - gap)}" fill="${color}"/>`;
      })
      .join("");
    const shade = k.outline;
    const random = createRandom(k.seed + 70);
    scenery =
      `<defs><clipPath id="cruiseClip"><path d="${dome}"/></clipPath></defs><g clip-path="url(#cruiseClip)">${stripes}` +
      [
        [-98, 128, -10],
        [-66, 84, 12],
        [96, 138, 6],
        [66, 80, -12],
      ]
        .map(([dx, h, lean]) =>
          coconutPalm(cx + dx, horizon + 4, h, lean, { leaf: shade, dark: shade, trunk: shade, edge: shade }, random),
        )
        .join("") +
      "</g>";
  } else {
    scenery = k.picture("cruise", box, `<path d="${dome}"/>`);
  }
  k.add("scene", "Pôr do sol", box, scenery);

  // Riscos de velocidade no lugar do chao.
  const streaks = [
    [-164, 0, 112],
    [70, 0, 100],
    [-182, 9, 70],
    [96, 9, 82],
    [-128, 18, 256],
    [-86, 26, 150],
  ]
    .map(
      ([dx, dy, w], i) =>
        `<rect x="${cx + dx}" y="${horizon + 8 + dy}" width="${w}" height="${i === 4 ? 4 : 3}" rx="2" fill="${i % 2 === 0 ? relief : sun}"/>`,
    )
    .join("");
  k.add("streaks", "Riscos", { x: cx - 182, y: horizon + 8, w: 364, h: 30 }, streaks);

  const car = k.scene
    ? drawVehicle(k.scene, cx, horizon + 40, k.scene === "beetle" ? 316 : 300, k.tones, "cruise-car")
    : null;
  if (car) k.add("car", "Carro", car.rect, car.markup);

  const title = headline(k, { x: 26, y: 12, w: 340, h: 74 }, 24, { steps: 1 });
  k.add("headline", "Título", title.box, title.markup, ["headline"]);
  addScript(k, 400, 40, 320);
  addFootnote(k, 430);
  k.add(
    "stars",
    "Estrelas",
    { x: cx - 40, y: 450, w: 80, h: 20 },
    star(cx, 460, 8, sun) + star(cx - 24, 460, 5.5, warm) + star(cx + 24, 460, 5.5, warm),
  );
}

/** Carro grande solto; sem carro, a cena ou a foto em um quadro. */
function addSubject(k: Kit, cx: number, floor: number, width: number) {
  const car = k.scene
    ? drawVehicle(k.scene, cx, floor, width, k.tones, "retro-car")
    : null;
  if (car) {
    k.add("car", "Carro", car.rect, car.markup);
    return;
  }
  const box = { x: cx - width / 2, y: floor - width * 0.62, w: width, h: width * 0.62 };
  k.add(
    "scene",
    "Paisagem",
    box,
    k.picture("quadro", box, `<rect x="${f(box.x)}" y="${f(box.y)}" width="${f(box.w)}" height="${f(box.h)}" rx="12"/>`),
  );
}

/** Em duas linhas quando ha mais de uma palavra: cada uma enche a largura. */
function splitHeadline(text: string) {
  const words = text.split(/\s+/);
  if (words.length < 2 || text.length < 9) return [text];
  const cuts = words.slice(1).map((_, i) => [
    words.slice(0, i + 1).join(" "),
    words.slice(i + 1).join(" "),
  ]);
  const widest = (lines: string[]) => Math.max(...lines.map((line) => line.length));
  return cuts.reduce((best, cut) => (widest(cut) < widest(best) ? cut : best));
}

/**
 * Faixas de carro de corrida: descem a lateral, fazem a curva e passam por
 * baixo das rodas. O titulo mora no canto que elas abracam.
 */
function drive(k: Kit) {
  const [, warm, sun, relief] = k.tones;
  const band = 19;
  const gap = 5;
  const floor = 372;
  const corner = 74;
  const lines = splitHeadline(k.headline);
  const rowH = lines.length > 1 ? 58 : 84;
  // Titulo de uma linha comeca mais baixo, para nao abrir um vao em cima do carro.
  const top = lines.length > 1 ? 16 : 62;
  const stripes = [relief, sun, warm]
    .map((color, i) => {
      const x = 28 + i * (band + gap);
      const y = floor + 6 - i * (band + gap);
      const r = corner + 48 - i * (band + gap);
      return `<path d="M${x} ${top + i * 16}V${y - r}A${r} ${r} 0 0 0 ${x + r} ${y}H${386 - i * 16}" fill="none" stroke="${color}" stroke-width="${band}"/>`;
    })
    .join("");
  k.add("stripes", "Faixas", { x: 18, y: top, w: 368, h: floor + 16 - top }, stripes);

  let y = top;
  const rows = lines.map((line) => {
    const row = headline({ ...k, headline: line }, { x: 112, y, w: 268, h: rowH }, 0, { steps: 2 });
    y = row.box.y + row.box.h + 2;
    return row;
  });
  k.add("headline", "Título", { x: 112, y: top, w: 276, h: y - top }, rows.map((row) => row.markup).join(""), ["headline"]);
  const isLow = k.scene === "beetle";
  const tagline = script(k, y + 36, 32, 256);
  if (tagline.box) {
    k.add(
      "tagline",
      "Frase",
      { ...tagline.box, x: tagline.box.x + 48 },
      `<g transform="translate(48,0)">${tagline.markup}</g>`,
      ["tagline"],
    );
  }
  addSubject(k, k.scene && !isLow ? 224 : 216, floor + 12, isLow ? 338 : 318);
  addFootnote(k, 420);
  k.add(
    "stars",
    "Estrelas",
    { x: 160, y: 440, w: 80, h: 20 },
    star(200, 450, 8, sun) + star(176, 450, 5.5, warm) + star(224, 450, 5.5, warm),
  );
}

/** Raios de sol abrindo atras do carro e o titulo grande embaixo. */
function burst(k: Kit) {
  const [cream, warm, sun, relief] = k.tones;
  const [cx, cy, r] = [200, 236, 184];
  const count = 15;
  let rays = "";
  for (let i = 0; i < count; i += 1) {
    const from = Math.PI + (i / count) * Math.PI;
    const to = Math.PI + ((i + 1) / count) * Math.PI;
    const color = [sun, warm, relief][i % 3];
    rays += `<path d="M${cx} ${cy}L${f(cx + Math.cos(from) * r)} ${f(cy + Math.sin(from) * r)}A${r} ${r} 0 0 1 ${f(cx + Math.cos(to) * r)} ${f(cy + Math.sin(to) * r)}z" fill="${color}" stroke="${k.outline}" stroke-width="3" stroke-linejoin="round"/>`;
  }
  k.add(
    "scene",
    "Raios",
    { x: cx - r, y: cy - r - 8, w: r * 2, h: r + 10 },
    rays +
      `<circle cx="${cx}" cy="${cy - 22}" r="94" fill="${k.outline}"/><circle cx="${cx}" cy="${cy - 22}" r="90" fill="${cream}"/><circle cx="${cx}" cy="${cy - 22}" r="80" fill="${sun}"/>`,
  );
  const isLow = k.scene === "beetle";
  addSubject(k, cx, isLow ? 284 : 292, isLow ? 366 : 332);
  const title = headline(k, { x: 16, y: 300, w: 362, h: 92 }, 0);
  k.add("headline", "Título", title.box, title.markup, ["headline"]);
  addScript(k, 434, 32, 320);
  addFootnote(k, 455);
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
  addScript(k, 423, 22, 240);
  addFootnote(k, 436, 120, false);
}

const COMPOSERS: Record<RetroLayout, (kit: Kit) => void> = {
  cruise,
  drive,
  burst,
  sunset,
  rainbow,
  card,
};

export function renderRetro({
  design,
  seed,
  brand,
  photo,
  fabric,
  draft = false,
}: RetroInput) {
  const { tones } = getRetroPalette(design.palette);
  const { parts, add } = collectParts();

  COMPOSERS[design.layout]({
    headline: design.headline.trim().toUpperCase(),
    tagline: design.tagline.trim(),
    footnote: [design.footnote.trim(), brand.trim()]
      .filter(Boolean)
      .join("  •  ")
      .toUpperCase(),
    tones,
    outline: fabric === "light" ? tones[4] : "#0b0b0b",
    loose:
      fabric === "light"
        ? { text: tones[4], rule: tones[3] }
        : { text: tones[0], rule: tones[1] },
    font: design.font,
    script: design.script,
    seed,
    scene: photo ? null : design.scene,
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
    add,
  });

  return { parts, wear: draft ? 0 : design.wear };
}
