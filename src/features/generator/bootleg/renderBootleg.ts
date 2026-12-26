import { collectParts, type StyleArt } from "../art";
import { type Fabric } from "../shirtColors";
import { type Rect, type ToneMap } from "../print/tone";
import {
  getBootPalette,
  type Backdrop,
  type BootDesign,
  type BootLayout,
  type BootPalette,
  type NameFont,
  type NameShape,
} from "./design";
import { mixColors } from "../customColor";
import { createRandom } from "../random";
import { textRatio, warpText, type Envelope } from "../letters/warpText";

/** Foto ja recortada, pronta para entrar na arte. */
export interface CutoutImage {
  href: string;
  width: number;
  height: number;
  /** Lados em que o corpo termina na borda da foto: somem aos poucos. */
  cuts: { left: boolean; right: boolean; bottom: boolean };
  /** Tons do recorte, para imprimir em uma cor so. */
  tone: ToneMap;
}

export interface BootInput {
  design: BootDesign;
  seed: number;
  brand: string;
  photos: CutoutImage[];
  fabric: Fabric;
}

interface Slot {
  photo: number;
  cx: number;
  bottom: number;
  w: number;
  h: number;
  /** Repeticao apagada ao fundo, para encher a cena com poucas fotos. */
  ghost?: boolean;
  mirror?: boolean;
}

const slot = (
  photo: number,
  cx: number,
  bottom: number,
  w: number,
  h: number,
  extra: Partial<Slot> = {},
): Slot => ({ photo, cx, bottom, w, h, ...extra });

/** Posicoes de tras para frente. */
function getSlots(layout: BootLayout, count: number): Slot[] {
  if (layout === "hero") {
    const others = [
      slot(1, 84, 268, 140, 160),
      slot(2, 316, 268, 140, 160),
      slot(3, 62, 392, 120, 150),
      slot(4, 338, 392, 120, 150),
    ].slice(0, Math.max(0, count - 1));
    if (count === 1) {
      others.push(
        slot(0, 88, 300, 190, 210, { ghost: true, mirror: true }),
        slot(0, 312, 300, 190, 210, { ghost: true }),
      );
    }
    if (count === 2) others[0] = slot(1, 312, 300, 190, 210);
    return [...others, slot(0, count === 2 ? 170 : 200, 402, 260, 300)];
  }

  if (layout === "crew") {
    if (count === 1) {
      return [
        slot(0, 104, 392, 200, 236, { ghost: true, mirror: true }),
        slot(0, 296, 392, 200, 236, { ghost: true }),
        slot(0, 200, 402, 230, 280),
      ];
    }
    // As pontas ficam atras e menores; o centro vem na frente.
    const step = count === 2 ? 150 : 250 / (count - 1);
    const middle = (count - 1) / 2;
    return Array.from({ length: count }, (_, i) => {
      const away = Math.abs(i - middle);
      return slot(
        i,
        200 + (i - middle) * step,
        402 - away * 8,
        (count === 2 ? 220 : 200) - away * 16,
        (count === 2 ? 290 : 270) - away * 24,
      );
    }).sort((a, b) => Math.abs(b.cx - 200) - Math.abs(a.cx - 200));
  }

  if (layout === "column") {
    const main = slot(0, 256, 402, 250, 300);
    if (count === 1) {
      return [slot(0, 118, 372, 230, 270, { ghost: true, mirror: true }), main];
    }
    const others = count - 1;
    const top = 150;
    const height = (402 - top) / others;
    return [
      ...Array.from({ length: others }, (_, i) =>
        slot(
          i + 1,
          i % 2 === 0 ? 92 : 112,
          top + height * (i + 1),
          others === 1 ? 190 : 172,
          Math.min(230, height * 1.5),
        ),
      ),
      main,
    ];
  }

  switch (count) {
    case 1:
      return [
        slot(0, 98, 372, 190, 230, { ghost: true, mirror: true }),
        slot(0, 302, 372, 190, 230, { ghost: true }),
        slot(0, 200, 402, 250, 300),
      ];
    case 2:
      return [
        slot(0, 200, 330, 260, 260, { ghost: true }),
        slot(1, 278, 398, 210, 260),
        slot(0, 128, 402, 210, 260),
      ];
    case 3:
      return [
        slot(0, 200, 366, 240, 280),
        slot(1, 104, 402, 176, 196),
        slot(2, 298, 402, 176, 196),
      ];
    case 4:
      return [
        slot(3, 312, 300, 160, 190),
        slot(0, 186, 356, 230, 270),
        slot(1, 98, 402, 170, 190),
        slot(2, 296, 402, 176, 196),
      ];
    default:
      return [
        slot(3, 78, 300, 150, 180),
        slot(4, 324, 300, 150, 180),
        slot(0, 200, 348, 220, 262),
        slot(1, 118, 402, 166, 180),
        slot(2, 284, 402, 166, 184),
      ];
  }
}

const ART_LEFT = 8;
const ART_RIGHT = 392;

/** Iguala a presenca de fotos com formatos diferentes. */
function placeCutout(image: CutoutImage, target: Slot): Rect {
  const byArea = Math.sqrt(
    (target.w * target.h * 0.86) / (image.width * image.height),
  );
  const scale = Math.min(
    (ART_RIGHT - ART_LEFT) / image.width,
    byArea,
    (target.w * 1.18) / image.width,
    (target.h * 1.06) / image.height,
  );
  const w = image.width * scale;
  const h = image.height * scale;
  const x = Math.max(ART_LEFT, Math.min(ART_RIGHT - w, target.cx - w / 2));
  return { x, y: target.bottom - h, w, h };
}

function nameEnvelope(
  shape: NameShape,
  ratio: number,
  hasAccent: boolean,
): Envelope {
  // Acentos passam do topo das letras: o nome desce para caber.
  const NAME_TOP = hasAccent ? 38 : 22;
  // Nomes curtos ficam altos e largos; longos ocupam a largura toda.
  const height = Math.max(
    hasAccent ? 64 : 72,
    Math.min(hasAccent ? 88 : 104, (352 / ratio) * 1.12),
  );
  const width = Math.min(352, height * ratio * 1.55);
  const x = 200 - width / 2;
  const t = (u: number) => u * 2 - 1;
  switch (shape) {
    case "arch":
      return {
        x,
        width,
        top: (u) => NAME_TOP + 12 * t(u) ** 2,
        bottom: (u) => NAME_TOP + height * (0.84 + 0.5 * t(u) ** 2),
      };
    case "bulge":
      return {
        x,
        width,
        top: (u) => NAME_TOP + 26 * t(u) ** 2,
        bottom: (u) => NAME_TOP + height * 1.16 - 22 * t(u) ** 2,
      };
    case "wave":
      return {
        x,
        width,
        top: (u) => NAME_TOP + 12 - 12 * Math.sin(u * Math.PI * 2),
        bottom: (u) =>
          NAME_TOP + 10 + height - 12 * Math.sin(u * Math.PI * 2),
      };
    default:
      return {
        x,
        width,
        top: () => NAME_TOP + 4,
        bottom: () => NAME_TOP + 4 + height,
      };
  }
}

const TRACKING: Record<NameFont, number> = {
  impact: 26,
  heavy: 8,
  // O traco engrossa a letra: precisa de mais respiro.
  college: 110,
};

/** Manchas de tinta gasta, maiores que as do acabamento comum. */
function drawGrunge(box: Rect, seed: number) {
  const random = createRandom(seed + 31);
  let path = "";
  for (let i = 0; i < 150; i += 1) {
    // Quase tudo cai perto de alguns focos, como em tinta que descascou.
    const focus = i % 9;
    const x = box.x + ((focus * 0.37 + 0.09 + (random() - 0.5) * 0.24) % 1) * box.w;
    const y = box.y + ((focus * 0.61 + 0.18 + (random() - 0.5) * 0.44) % 1) * box.h;
    const r = 0.5 + random() ** 3 * 6.5;
    const corners = Array.from({ length: 9 }, (_, k) => {
      const angle = (k / 9) * Math.PI * 2;
      const reach = r * (0.35 + random() * 0.95);
      return `${(x + Math.cos(angle) * reach * 1.5).toFixed(1)} ${(y + Math.sin(angle) * reach).toFixed(1)}`;
    });
    path += `M${corners.join("L")}z`;
  }
  return path;
}

/** Letra de time: chapada, contorno duplo, reticula embaixo e tinta gasta. */
function drawWornName(path: string, box: Rect, palette: BootPalette, seed: number) {
  const [, light, main, deep] = palette.face;
  let dots = "";
  const step = 4.4;
  for (let row = 0; row * step < box.h * 0.62; row += 1) {
    const y = box.y + box.h - row * step;
    const r = 1.75 * (1 - (row * step) / (box.h * 0.62)) + 0.25;
    for (let x = box.x + (row % 2) * step * 0.5 - 4; x < box.x + box.w + 4; x += step) {
      dots += `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(r * 2).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-r * 2).toFixed(1)} 0z`;
    }
  }
  const area = `x="${(box.x - 10).toFixed(1)}" y="${(box.y - 10).toFixed(1)}" width="${(box.w + 20).toFixed(1)}" height="${(box.h + 20).toFixed(1)}"`;
  const thick = (width: number, color: string) =>
    `<use href="#bootName" fill="${color}" stroke="${color}" stroke-width="${width}"/>`;
  return (
    `<defs><path id="bootName" d="${path}" stroke-linejoin="miter" stroke-miterlimit="3"/>` +
    `<mask id="bootNameIn" maskUnits="userSpaceOnUse" ${area}>${thick(3.6, "#fff")}</mask></defs>` +
    thick(12.5, "#0b0b0b") +
    thick(9.6, mixColors(light, "#e9e9ec", 0.72)) +
    thick(6.4, "#0b0b0b") +
    `<g mask="url(#bootNameIn)"><rect ${area} fill="${main}"/><path d="${dots}" fill="${deep}"/><path d="${drawGrunge(box, seed)}" fill="${mixColors(deep, "#000000", 0.55)}"/></g>`
  );
}

function drawName(design: BootDesign, palette: BootPalette, seed: number) {
  const text = design.name.trim().toUpperCase();
  if (!text) return null;
  const tracking = TRACKING[design.font];
  const envelope = nameEnvelope(
    design.shape,
    textRatio(text, design.font, tracking),
    /[\u0300-\u0304\u0308]/.test(text.normalize("NFD")),
  );
  const path = warpText(text, design.font, envelope, tracking);
  const bottom = Math.max(envelope.bottom(0), envelope.bottom(0.5));
  const box = { x: envelope.x, y: 12, w: envelope.width, h: bottom - 12 };
  if (design.finish === "worn") {
    return { box, markup: drawWornName(path, box, palette, seed) };
  }
  const weight = design.font === "college" ? 4.2 : 0;
  const depth = 9;
  const layers = Array.from({ length: depth }, (_, i) => {
    const step = depth - i;
    return `<use href="#bootName" x="${(step * 0.75).toFixed(2)}" y="${(step * 1.05).toFixed(2)}" fill="${i < depth / 2 ? palette.side[1] : palette.side[0]}" stroke="${i < depth / 2 ? palette.side[1] : palette.side[0]}" stroke-width="${3 + weight}"/>`;
  }).join("");
  const stops = palette.face
    .map(
      (color, i) =>
        `<stop offset="${[0, 0.46, 0.54, 1][i]}" stop-color="${color}"/>`,
    )
    .join("");
  // A colegial e fina: o traco da o corpo que ela tem nas camisas de time.
  return {
    markup:
      `<defs><path id="bootName" d="${path}" stroke-linejoin="round"/><linearGradient id="bootFace" x1="0" y1="0" x2="0" y2="1">${stops}</linearGradient></defs>` +
      `<use href="#bootName" x="5" y="8" fill="${palette.glow}" stroke="${palette.glow}" stroke-width="8" filter="url(#bootSoft)" opacity=".45"/>` +
      layers +
      `<use href="#bootName" fill="#0b0b0b" stroke="#0b0b0b" stroke-width="${3.4 + weight}"/>` +
      (weight > 0
        ? `<use href="#bootName" fill="url(#bootFace)" stroke="url(#bootFace)" stroke-width="${weight}"/>`
        : `<use href="#bootName" fill="url(#bootFace)" stroke="#fff" stroke-width=".9"/>`),
    box,
  };
}

/** Metal da frase romana: ouro, ou prata nas paletas frias. */
const SILVER = ["#ffffff", "#c3c9d2", "#eef1f5", "#5d646f"];
const CHISEL: Partial<Record<string, string[]>> & { gold: string[] } = {
  gold: ["#fff3c4", "#d9b04a", "#f3d98b", "#7c5a16"],
  chrome: SILVER,
  ice: SILVER,
  violet: SILVER,
};

/** Capitais romanas em relevo, com a luz vindo de cima. */
function drawChiseled(text: string, palette: BootPalette) {
  const ratio = textRatio(text, "roman", 20);
  // Letra alta e estreita, como em cartaz de filme.
  const height = Math.min(40, (344 / ratio) * 1.9);
  const width = Math.min(344, height * ratio);
  const x = 200 - width / 2;
  const baseline = 440;
  const lift = (u: number) => 7 * (u * 2 - 1) ** 2;
  const path = warpText(
    text,
    "roman",
    {
      x,
      width,
      top: (u) => baseline - height + 5 - lift(u),
      bottom: (u) => baseline + 4 - lift(u) * 0.4,
    },
    20,
  );
  const [pale, light, bright, deep] = CHISEL[palette.id] ?? CHISEL.gold;
  const box = { x: x - 5, y: baseline - height - 6, w: width + 10, h: height + 18 };
  return {
    markup:
      `<defs><path id="bootRoman" d="${path}" stroke-linejoin="round"/>` +
      `<linearGradient id="bootGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${pale}"/><stop offset=".38" stop-color="${light}"/><stop offset=".5" stop-color="${deep}"/><stop offset=".62" stop-color="${bright}"/><stop offset="1" stop-color="${light}"/></linearGradient>` +
      `<filter id="bootBevel" x="-5%" y="-20%" width="110%" height="140%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation=".9" result="soft"/><feSpecularLighting in="soft" surfaceScale="3.2" specularConstant="1.15" specularExponent="16" lighting-color="${pale}" result="shine"><feDistantLight azimuth="235" elevation="38"/></feSpecularLighting><feComposite in="shine" in2="SourceAlpha" operator="in" result="shine"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="shine"/></feMerge></filter></defs>` +
      `<use href="#bootRoman" x="1.2" y="2" fill="#0b0b0b" stroke="#0b0b0b" stroke-width="5.4"/>` +
      `<use href="#bootRoman" fill="${deep}" stroke="${deep}" stroke-width="2.4"/>` +
      `<use href="#bootRoman" fill="url(#bootGold)" stroke="url(#bootGold)" stroke-width=".7" filter="url(#bootBevel)"/>`,
    box,
  };
}

function drawTribute(design: BootDesign, palette: BootPalette) {
  const text = design.tribute.trim();
  if (!text) return null;
  if (design.script === "roman") return drawChiseled(text.toUpperCase(), palette);
  const ratio = textRatio(text, design.script);
  const height = Math.min(34, 336 / ratio);
  const width = height * ratio;
  const x = 200 - width / 2;
  const baseline = 438;
  const rise = Math.min(10, width * 0.03);
  const path = warpText(text, design.script, {
    x,
    width,
    top: (u) => baseline - height + rise * (0.5 - u),
    bottom: (u) => baseline + rise * (0.5 - u),
  });
  return {
    markup:
      `<defs><path id="bootScript" d="${path}" stroke-linejoin="round"/></defs>` +
      `<use href="#bootScript" x="2.4" y="3.2" fill="${palette.side[1]}" stroke="${palette.side[1]}" stroke-width="7"/>` +
      `<use href="#bootScript" fill="${palette.side[0]}" stroke="${palette.side[0]}" stroke-width="5.4"/>` +
      `<use href="#bootScript" fill="${palette.script}"/>`,
    box: { x: x - 4, y: baseline - height - 8, w: width + 8, h: height + 20 },
  };
}

function lightning(random: () => number, side: -1 | 1) {
  const paths: string[] = [];
  const strike = (
    from: [number, number],
    to: [number, number],
    spread: number,
    level: number,
  ) => {
    let points: [number, number][] = [from, to];
    let reach = spread;
    for (let i = 0; i < 5; i += 1) {
      points = points.flatMap((point, index): [number, number][] => {
        const next = points[index + 1];
        if (!next) return [point];
        return [
          point,
          [
            (point[0] + next[0]) / 2 + (random() - 0.5) * reach,
            (point[1] + next[1]) / 2 + (random() - 0.5) * reach * 0.5,
          ],
        ];
      });
      reach *= 0.55;
    }
    paths.push(
      `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`,
    );
    if (level === 0) return;
    for (let i = 0; i < 3; i += 1) {
      const start = points[6 + Math.floor(random() * (points.length - 12))];
      strike(
        start,
        [start[0] + side * (20 + random() * 52), start[1] + 36 + random() * 60],
        spread * 0.5,
        level - 1,
      );
    }
  };
  const x = 200 + side * 96;
  strike([x, 92], [200 + side * (128 + random() * 36), 396], 86, 1);
  return paths;
}

function drawBackdrop(
  kind: Backdrop,
  palette: BootPalette,
  random: () => number,
) {
  const haze = `<ellipse cx="200" cy="262" rx="196" ry="190" fill="url(#bootHaze)"/>`;
  if (kind === "panel") {
    const arch = "M34 414V196Q34 104 200 104T366 196V414";
    return `<path d="${arch}z" fill="url(#bootPanel)"/><path d="${arch}" fill="none" stroke="url(#bootPanel)" stroke-width="2.4"/>`;
  }
  if (kind === "burst") {
    let rays = "";
    const count = 26;
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + random() * 0.05;
      const half = (0.035 + random() * 0.05) * 1.1;
      const reach = 185 + random() * 60;
      const point = (a: number) =>
        `${(200 + Math.cos(a) * reach).toFixed(1)} ${(262 + Math.sin(a) * reach).toFixed(1)}`;
      rays += `M200 262L${point(angle - half)}L${point(angle + half)}z`;
    }
    return `${haze}<path d="${rays}" fill="url(#bootRays)"/>`;
  }
  if (kind === "smoke") {
    return `${haze}<g mask="url(#bootCloudMask)"><rect x="0" y="70" width="400" height="350" filter="url(#bootCloud)"/></g>`;
  }
  const bolts = [...lightning(random, -1), ...lightning(random, 1)].join("");
  return (
    `${haze}<path d="${bolts}" fill="none" stroke="${palette.glow}" stroke-width="7" filter="url(#bootSoft)" opacity=".8"/>` +
    `<path d="${bolts}" fill="none" stroke="${palette.glow}" stroke-width="2.6" stroke-linejoin="round"/>` +
    `<path d="${bolts}" fill="none" stroke="#fff" stroke-width="1.1" stroke-linejoin="round"/>`
  );
}

function sparkle(x: number, y: number, size: number, color: string) {
  const s = size;
  const k = size * 0.07;
  const cross = `M${x} ${y - s}Q${x + k} ${y - k} ${x + s} ${y}Q${x + k} ${y + k} ${x} ${y + s}Q${x - k} ${y + k} ${x - s} ${y}Q${x - k} ${y - k} ${x} ${y - s}z`;
  return `<circle cx="${x}" cy="${y}" r="${(s * 0.42).toFixed(1)}" fill="${color}" opacity=".55" filter="url(#bootSoft)"/><path d="${cross}" fill="${color}"/>`;
}

const TONE_MATRICES = {
  color:
    "1.18 -.06 -.02 0 -.04 -.04 1.14 -.02 0 -.04 -.04 -.06 1.18 0 -.04 0 0 0 1 0",
  mono: ".4 .78 .14 0 -.12 .4 .78 .14 0 -.12 .4 .78 .14 0 -.12 0 0 0 1 0",
};

function toneFilter(design: BootDesign, palette: BootPalette) {
  if (design.tone !== "tint") {
    return `<feColorMatrix in="SourceGraphic" type="matrix" values="${TONE_MATRICES[design.tone]}" result="photo"/>`;
  }
  // Sombras na cor escura do relevo, luzes na cor clara do nome.
  const channel = (hex: string, index: number) =>
    parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16) / 255;
  const table = (index: number) =>
    [palette.side[1], palette.glow, palette.face[0]]
      .map((color) => channel(color, index).toFixed(3))
      .join(" ");
  return (
    `<feColorMatrix in="SourceGraphic" type="matrix" values="${TONE_MATRICES.mono}" result="gray"/>` +
    `<feComponentTransfer in="gray" result="photo"><feFuncR type="table" tableValues="${table(0)}"/><feFuncG type="table" tableValues="${table(1)}"/><feFuncB type="table" tableValues="${table(2)}"/></feComponentTransfer>`
  );
}

function sharedDefs(
  design: BootDesign,
  palette: BootPalette,
  seed: number,
) {
  const region = 'x="-25%" y="-25%" width="150%" height="150%"';
  return (
    `<defs>` +
    `<filter id="bootSoft" ${region} color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="5"/></filter>` +
    `<filter id="bootCut" ${region} color-interpolation-filters="sRGB">${toneFilter(design, palette)}` +
    `<feMorphology in="SourceAlpha" operator="dilate" radius="1.1" result="grown"/><feGaussianBlur in="grown" stdDeviation=".5" result="edge"/><feFlood flood-color="#fff"/><feComposite in2="edge" operator="in" result="rim"/>` +
    `<feGaussianBlur in="grown" stdDeviation="8" result="far"/><feFlood flood-color="${palette.glow}" flood-opacity=".85"/><feComposite in2="far" operator="in" result="aura"/>` +
    `<feMerge><feMergeNode in="aura"/><feMergeNode in="rim"/><feMergeNode in="photo"/></feMerge></filter>` +
    `<filter id="bootGhost" ${region} color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${TONE_MATRICES.mono}"/></filter>` +
    `<filter id="bootCloud" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".011 .016" numOctaves="4" seed="${seed % 997}"/><feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2.6 0 0 0 -.95" result="shape"/><feFlood flood-color="${palette.glow}"/><feComposite in2="shape" operator="in"/></filter>` +
    `<radialGradient id="bootHaze"><stop offset="0" stop-color="${palette.glow}" stop-opacity=".62"/><stop offset=".55" stop-color="${palette.glow}" stop-opacity=".2"/><stop offset="1" stop-color="${palette.glow}" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="bootRays" gradientUnits="userSpaceOnUse" cx="200" cy="262" r="235"><stop offset="0" stop-color="${palette.face[0]}" stop-opacity=".95"/><stop offset=".6" stop-color="${palette.glow}" stop-opacity=".7"/><stop offset="1" stop-color="${palette.glow}" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="bootPanel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${palette.glow}" stop-opacity=".75"/><stop offset=".6" stop-color="${palette.side[0]}" stop-opacity=".85"/><stop offset="1" stop-color="${palette.side[1]}" stop-opacity="0"/></linearGradient>` +
    `<radialGradient id="bootCloudFade"><stop offset=".35" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>` +
    `<mask id="bootCloudMask"><ellipse cx="200" cy="250" rx="205" ry="180" fill="url(#bootCloudFade)"/></mask>` +
    `</defs>`
  );
}

/** Suaviza os lados em que o corpo foi cortado pela propria foto. */
function edgeMask(id: string, box: Rect, axis: "x" | "y", stops: string) {
  const pad = 60;
  const area = `x="${(box.x - pad).toFixed(1)}" y="${(box.y - pad).toFixed(1)}" width="${(box.w + pad * 2).toFixed(1)}" height="${(box.h + pad * 2).toFixed(1)}"`;
  const line =
    axis === "x"
      ? `x1="${box.x.toFixed(1)}" x2="${(box.x + box.w).toFixed(1)}" y1="0" y2="0"`
      : `x1="0" x2="0" y1="${box.y.toFixed(1)}" y2="${(box.y + box.h).toFixed(1)}"`;
  return `<defs><linearGradient id="${id}g" gradientUnits="userSpaceOnUse" ${line}>${stops}</linearGradient><mask id="${id}" maskUnits="userSpaceOnUse" ${area}><rect ${area} fill="url(#${id}g)"/></mask></defs>`;
}

function drawPhoto(
  image: CutoutImage,
  box: Rect,
  target: Slot,
  index: number,
) {
  const { left, right, bottom } = image.cuts;
  const filter = target.ghost ? "bootGhost" : "bootCut";
  let content = `<image href="${image.href}" x="${box.x.toFixed(1)}" y="${box.y.toFixed(1)}" width="${box.w.toFixed(1)}" height="${box.h.toFixed(1)}" filter="url(#${filter})"/>`;
  const stop = (offset: number, visible: boolean) =>
    `<stop offset="${offset}" stop-color="${visible ? "#fff" : "#000"}"/>`;
  if (left || right) {
    const id = `bootSide${index}`;
    const stops =
      stop(0, !left) + stop(0.14, true) + stop(0.86, true) + stop(1, !right);
    content = `${edgeMask(id, box, "x", stops)}<g mask="url(#${id})">${content}</g>`;
  }
  if (bottom) {
    const id = `bootFade${index}`;
    content = `${edgeMask(id, box, "y", stop(0.76, true) + stop(0.99, false))}<g mask="url(#${id})">${content}</g>`;
  }
  if (target.mirror) {
    const axis = box.x * 2 + box.w;
    content = `<g transform="translate(${axis.toFixed(1)},0) scale(-1,1)">${content}</g>`;
  }
  return target.ghost ? `<g opacity=".5">${content}</g>` : content;
}

const WHOLE = { x: 4, y: 12, w: 392, h: 460 };

export function renderBootleg({
  design,
  seed,
  brand,
  photos,
  fabric,
}: BootInput): StyleArt {
  const palette = getBootPalette(design.palette);
  // No tecido claro a tinta clara sumiria: entra a cor escura do relevo.
  const small = fabric === "light" ? palette.side[1] : palette.script;
  const random = createRandom(seed);
  const { parts, add } = collectParts();

  add(
    "backdrop",
    "Fundo",
    WHOLE,
    drawBackdrop(design.backdrop, palette, random),
    undefined,
    { isBackdrop: true },
  );

  getSlots(design.layout, photos.length).forEach((target, index) => {
    const image = photos[target.photo];
    if (!image) return;
    const box = placeCutout(image, target);
    const picture = drawPhoto(image, box, target, index);
    add(
      target.ghost ? `ghost-${index}` : `photo-${target.photo}`,
      target.ghost ? `Sombra ${index + 1}` : `Foto ${target.photo + 1}`,
      box,
      picture,
      undefined,
      { isBackdrop: target.ghost },
    );
  });

  const name = drawName(design, palette, seed);
  if (name) add("name", "Nome", name.box, name.markup, ["name"]);
  const tribute = drawTribute(design, palette);
  if (tribute) {
    add("tribute", "Frase", tribute.box, tribute.markup, ["tribute"]);
  }

  const line = [design.detail.trim(), brand.trim()]
    .filter(Boolean)
    .join("  •  ")
    .toUpperCase();
  if (line) {
    const ratio = textRatio(line, "impact", 120);
    const height = Math.min(9, 330 / ratio);
    const width = height * ratio;
    add(
      "detail",
      "Linha pequena",
      { x: 200 - width / 2 - 4, y: 456, w: width + 8, h: 14 },
      `<path d="${warpText(line, "impact", { x: 200 - width / 2, width, top: () => 459, bottom: () => 459 + height }, 120)}" fill="${small}"/>`,
      ["detail", "brand"],
    );
  }

  if (design.sparkles) {
    const anchors: [number, number][] = [
      [58, 118],
      [338, 96],
      [196, 34],
      [30, 226],
      [372, 214],
      [24, 326],
      [374, 318],
      [56, 394],
      [342, 398],
    ];
    const stars = anchors
      .filter(() => random() > 0.25)
      .map(([x, y]) =>
        sparkle(
          Math.round(x + (random() - 0.5) * 16),
          Math.round(y + (random() - 0.5) * 30),
          Math.round(8 + random() * 13),
          fabric === "light" ? palette.face[1] : "#fff",
        ),
      )
      .join("");
    add("sparkles", "Brilhos", WHOLE, stars, undefined, { isBackdrop: true });
  }

  return { parts, defs: sharedDefs(design, palette, seed) };
}
