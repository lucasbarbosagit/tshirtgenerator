import {
  type GeneratorState,
  type LayerId,
  type LayoutType,
  type PartId,
} from "./types";

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function mkRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function drawMerkaba(
  cx: number,
  cy: number,
  radius: number,
  detail: number,
  sw: number,
  col = "#fff",
) {
  const r = radius * 0.9;
  let o = "";

  const t1 = [
    { x: cx, y: cy - r },
    { x: cx - r * 0.866, y: cy + r * 0.5 },
    { x: cx + r * 0.866, y: cy + r * 0.5 },
    { x: cx, y: cy + r * 0.18 },
  ];
  const t2 = [
    { x: cx, y: cy + r },
    { x: cx - r * 0.866, y: cy - r * 0.5 },
    { x: cx + r * 0.866, y: cy - r * 0.5 },
    { x: cx, y: cy - r * 0.18 },
  ];

  const drawTet = (
    tetra: { x: number; y: number }[],
    swOuter: string,
    swInner: string,
    opOuter: string,
    opInner: string,
  ) => {
    [
      [0, 1],
      [1, 2],
      [2, 0],
    ].forEach(([a, b]) => {
      o += `<line x1="${tetra[a].x.toFixed(2)}" y1="${tetra[a].y.toFixed(2)}" x2="${tetra[b].x.toFixed(2)}" y2="${tetra[b].y.toFixed(2)}" stroke="${col}" stroke-width="${swOuter}" opacity="${opOuter}"/>`;
    });
    [0, 1, 2].forEach((i) => {
      o += `<line x1="${tetra[i].x.toFixed(2)}" y1="${tetra[i].y.toFixed(2)}" x2="${tetra[3].x.toFixed(2)}" y2="${tetra[3].y.toFixed(2)}" stroke="${col}" stroke-width="${swInner}" opacity="${opInner}"/>`;
    });
  };

  drawTet(t1, sw.toFixed(2), (sw * 0.55).toFixed(2), ".9", ".4");
  drawTet(t2, sw.toFixed(2), (sw * 0.55).toFixed(2), ".9", ".4");

  if (detail >= 2) {
    const hexPts: string[] = [];
    for (let i = 0; i < 6; i += 1) {
      const a = (i * Math.PI) / 3 - Math.PI / 6;
      hexPts.push(
        `${(cx + r * 0.5 * Math.cos(a)).toFixed(2)},${(cy + r * 0.5 * Math.sin(a)).toFixed(2)}`,
      );
    }
    o += `<polygon points="${hexPts.join(" ")}" fill="none" stroke="${col}" stroke-width="${(sw * 0.6).toFixed(2)}" opacity=".65"/>`;
  }

  if (detail >= 3) {
    o += `<circle cx="${cx}" cy="${cy}" r="${(r * 0.5).toFixed(2)}" fill="none" stroke="${col}" stroke-width="${(sw * 0.35).toFixed(2)}" opacity=".4"/>`;
    o += `<circle cx="${cx}" cy="${cy}" r="${r.toFixed(2)}" fill="none" stroke="${col}" stroke-width="${(sw * 0.25).toFixed(2)}" opacity=".18" stroke-dasharray="3 5"/>`;
    o += `<circle cx="${cx}" cy="${cy}" r="2.8" fill="${col}" opacity=".9"/>`;
  }

  if (detail >= 4) {
    const r2 = r * 1.42;
    const t3 = [
      { x: cx, y: cy - r2 },
      { x: cx - r2 * 0.866, y: cy + r2 * 0.5 },
      { x: cx + r2 * 0.866, y: cy + r2 * 0.5 },
      { x: cx, y: cy + r2 * 0.18 },
    ];
    const t4 = [
      { x: cx, y: cy + r2 },
      { x: cx - r2 * 0.866, y: cy - r2 * 0.5 },
      { x: cx + r2 * 0.866, y: cy - r2 * 0.5 },
      { x: cx, y: cy - r2 * 0.18 },
    ];
    drawTet(t3, (sw * 0.45).toFixed(2), (sw * 0.22).toFixed(2), ".22", ".12");
    drawTet(t4, (sw * 0.45).toFixed(2), (sw * 0.22).toFixed(2), ".22", ".12");
  }

  if (detail >= 5) {
    o += `<circle cx="${cx}" cy="${cy}" r="${(r * 1.55).toFixed(2)}" fill="none" stroke="${col}" stroke-width="${(sw * 0.2).toFixed(2)}" opacity=".12" stroke-dasharray="2 6"/>`;
  }

  return o;
}

function drawSriya(
  cx: number,
  cy: number,
  radius: number,
  detail: number,
  sw: number,
  col = "#fff",
) {
  let o = "";
  const r = radius;

  o += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${col}" stroke-width="${(sw * 0.35).toFixed(2)}" opacity=".3" stroke-dasharray="3 6"/>`;
  o += `<circle cx="${cx}" cy="${cy}" r="${(r * 0.92).toFixed(2)}" fill="none" stroke="${col}" stroke-width="${(sw * 0.5).toFixed(2)}" opacity=".45"/>`;

  if (detail >= 2) {
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const px = cx + r * 0.7 * Math.cos(a);
      const py = cy + r * 0.7 * Math.sin(a);
      o += `<ellipse cx="${px.toFixed(2)}" cy="${py.toFixed(2)}" rx="${(r * 0.11).toFixed(2)}" ry="${(r * 0.048).toFixed(2)}" transform="rotate(${((a * 180) / Math.PI + 90).toFixed(1)},${px.toFixed(2)},${py.toFixed(2)})" fill="none" stroke="${col}" stroke-width="${(sw * 0.38).toFixed(2)}" opacity=".5"/>`;
    }
  }

  if (detail >= 3) {
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2;
      const px = cx + r * 0.88 * Math.cos(a);
      const py = cy + r * 0.88 * Math.sin(a);
      o += `<ellipse cx="${px.toFixed(2)}" cy="${py.toFixed(2)}" rx="${(r * 0.12).toFixed(2)}" ry="${(r * 0.05).toFixed(2)}" transform="rotate(${((a * 180) / Math.PI + 90).toFixed(1)},${px.toFixed(2)},${py.toFixed(2)})" fill="none" stroke="${col}" stroke-width="${(sw * 0.3).toFixed(2)}" opacity=".35"/>`;
    }
  }

  o += `<circle cx="${cx}" cy="${cy}" r="${(r * 0.58).toFixed(2)}" fill="none" stroke="${col}" stroke-width="${(sw * 0.5).toFixed(2)}" opacity=".55"/>`;

  const upTris = [0.54, 0.4, 0.27, 0.16];
  const downTris = [0.6, 0.46, 0.34, 0.22, 0.11];

  const triPts = (isUp: boolean, tr: number) =>
    [0, 1, 2]
      .map((j) => {
        const a = (j * Math.PI * 2) / 3 + (isUp ? -Math.PI / 2 : Math.PI / 2);
        return `${(cx + r * tr * Math.cos(a)).toFixed(2)},${(cy + r * tr * Math.sin(a)).toFixed(2)}`;
      })
      .join(" ");

  const nUp = Math.min(upTris.length, Math.ceil((detail * upTris.length) / 5));
  const nDown = Math.min(
    downTris.length,
    Math.ceil((detail * downTris.length) / 5),
  );

  upTris.slice(0, nUp).forEach((tr, i) => {
    o += `<polygon points="${triPts(true, tr)}" fill="none" stroke="${col}" stroke-width="${(sw * (1 - i * 0.05)).toFixed(2)}" opacity="${(1 - i * 0.06).toFixed(2)}"/>`;
  });
  downTris.slice(0, nDown).forEach((tr, i) => {
    o += `<polygon points="${triPts(false, tr)}" fill="none" stroke="${col}" stroke-width="${(sw * (1 - i * 0.05)).toFixed(2)}" opacity="${(1 - i * 0.06).toFixed(2)}"/>`;
  });

  o += `<circle cx="${cx}" cy="${cy}" r="${(r * 0.07).toFixed(2)}" fill="none" stroke="${col}" stroke-width="${(sw * 0.5).toFixed(2)}" opacity=".7"/>`;
  o += `<circle cx="${cx}" cy="${cy}" r="${(r * 0.025).toFixed(2)}" fill="${col}" opacity="1"/>`;

  return o;
}

const DRAKE_DATA = {
  merkaba: {
    title: "MERKABA",
    subtitle: "FIELD OF LIGHT",
    desc: "The Merkaba is a counter-rotating field of light. Two interlocked tetrahedra form a star that activates the human energy body, enabling interdimensional travel and expanded consciousness.",
    vars: [
      { sym: "⬡", name: "TETRAHEDRA", sub: "two interlocked forms" },
      { sym: "φ", name: "GOLDEN RATIO", sub: "proportional resonance" },
      { sym: "60°", name: "ROTATION", sub: "angular symmetry axis" },
      { sym: "∞", name: "FIELD", sub: "torus energy flow" },
      { sym: "3D", name: "DIMENSION", sub: "spatial projection" },
      { sym: "✦", name: "LIGHT", sub: "photonic activation" },
      { sym: "⊕", name: "SPIN", sub: "counter-rotation force" },
      { sym: "Ω", name: "UNITY", sub: "unified field theory" },
    ],
  },
  sriy: {
    title: "SRI YANTRA",
    subtitle: "MATRIX OF CREATION",
    desc: "Sri Yantra encodes the geometry of the universe through nine interlocking triangles. Four point upward (Shiva/masculine) and five downward (Shakti/feminine), generating 43 sub-triangles.",
    vars: [
      { sym: "9", name: "TRIANGLES", sub: "interlocking forms" },
      { sym: "43", name: "SUB-FORMS", sub: "emergent triangles" },
      { sym: "△", name: "SHIVA", sub: "4 upward triangles" },
      { sym: "▽", name: "SHAKTI", sub: "5 downward triangles" },
      { sym: "◉", name: "BINDU", sub: "central point of unity" },
      { sym: "⬡", name: "LOTUS", sub: "16-petal outer ring" },
      { sym: "□", name: "BHUPURA", sub: "earth gate enclosure" },
      { sym: "OM", name: "RESONANCE", sub: "vibrational frequency" },
    ],
  },
};

function buildCosmosScene(
  r: () => number,
  x: number,
  y: number,
  w: number,
  h: number,
  uid: string,
  forcedPalette: number | null,
): string {
  let o = "";

  const pals = [
    ["#06071a", "#0d1235"],
    ["#050d0a", "#0a1f14"],
    ["#120505", "#200808"],
    ["#08060f", "#120a20"],
    ["#0a0c04", "#161a06"],
  ];
  // Sempre consome o sorteio: trocar a paleta nao muda o resto da cena.
  const seededPalette = Math.floor(r() * pals.length);
  const pal = pals[forcedPalette ?? seededPalette] ?? pals[seededPalette];

  const nebCols = ["#1a3a6a", "#2a1a6a", "#0a3a2a", "#4a1a0a", "#1a1a5a"];
  const nebCol = nebCols[Math.floor(r() * nebCols.length)];

  const cx2 = x + w * (0.25 + r() * 0.5);
  const cy2 = y + h * (0.2 + r() * 0.4);
  const cxPct = (((cx2 - x) / w) * 100) | 0;
  const cyPct = (((cy2 - y) / h) * 100) | 0;

  o += `<defs>
    <radialGradient id="bg${uid}" cx="${cxPct}%" cy="${cyPct}%" r="80%">
      <stop offset="0%" stop-color="${pal[1]}"/>
      <stop offset="100%" stop-color="#000"/>
    </radialGradient>
    <radialGradient id="neb${uid}" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${nebCol}" stop-opacity=".55"/>
      <stop offset="100%" stop-color="${nebCol}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="pl${uid}" cx="32%" cy="28%" r="70%">
      <stop offset="0%" stop-color="#c8d8e8"/>
      <stop offset="45%" stop-color="#7090b8"/>
      <stop offset="100%" stop-color="#182848"/>
    </radialGradient>
    <radialGradient id="shd${uid}" cx="68%" cy="55%" r="55%">
      <stop offset="0%" stop-color="#000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#000" stop-opacity=".72"/>
    </radialGradient>
    <linearGradient id="fade${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%"   stop-color="#000" stop-opacity=".7"/>
      <stop offset="18%"  stop-color="#000" stop-opacity="0"/>
      <stop offset="78%"  stop-color="#000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#000" stop-opacity=".88"/>
    </linearGradient>
    <clipPath id="clip${uid}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath>
    <filter id="glow${uid}"><feGaussianBlur stdDeviation="1.8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>`;

  const g = `clip-path="url(#clip${uid})"`;

  o += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#bg${uid})" ${g}/>`;

  const nx = x + w * (0.15 + r() * 0.55);
  const ny = y + h * (0.1 + r() * 0.55);
  const nr = 50 + r() * 90;
  const nr2 = nr * (0.45 + r() * 0.35);
  o += `<ellipse cx="${nx | 0}" cy="${ny | 0}" rx="${nr | 0}" ry="${nr2 | 0}" fill="url(#neb${uid})" opacity="${(0.25 + r() * 0.35).toFixed(2)}" ${g}/>`;

  const nx2 = x + w * (0.3 + r() * 0.4);
  const ny2 = y + h * (0.3 + r() * 0.4);
  const nr3 = 30 + r() * 60;
  o += `<ellipse cx="${nx2 | 0}" cy="${ny2 | 0}" rx="${nr3 | 0}" ry="${(nr3 * 0.5) | 0}" fill="${nebCol}" opacity="${(0.08 + r() * 0.12).toFixed(2)}" ${g}/>`;

  for (let i = 0; i < 130; i += 1) {
    const sx = x + r() * w;
    const sy = y + r() * h;
    const sr = r() * 0.55 + 0.08;
    o += `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${sr.toFixed(2)}" fill="#fff" opacity="${(0.1 + r() * 0.5).toFixed(2)}" ${g}/>`;
  }

  for (let i = 0; i < 35; i += 1) {
    const sx = x + r() * w;
    const sy = y + r() * h;
    const sr = r() * 1.1 + 0.4;
    o += `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${sr.toFixed(2)}" fill="#cce4ff" opacity="${(0.15 + r() * 0.4).toFixed(2)}" ${g}/>`;
  }

  for (let i = 0; i < 7; i += 1) {
    const sx = x + r() * w;
    const sy = y + r() * h;
    const sr = r() * 1.4 + 0.8;
    const len = sr * 5 + r() * 7;
    o += `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${sr.toFixed(2)}" fill="#fff" opacity=".95" filter="url(#glow${uid})" ${g}/>`;
    o += `<line x1="${sx.toFixed(1)}" y1="${(sy - len).toFixed(1)}" x2="${sx.toFixed(1)}" y2="${(sy + len).toFixed(1)}" stroke="#fff" stroke-width=".25" opacity=".3" ${g}/>`;
    o += `<line x1="${(sx - len).toFixed(1)}" y1="${sy.toFixed(1)}" x2="${(sx + len).toFixed(1)}" y2="${sy.toFixed(1)}" stroke="#fff" stroke-width=".25" opacity=".3" ${g}/>`;
  }

  if (r() > 0.15) {
    const pr = 22 + r() * 38;
    const px = x + w * (0.3 + r() * 0.4);
    const py = y + h * (0.28 + r() * 0.35);
    const hasRing = r() > 0.45;
    const ringRx = pr * 1.85;
    const ringRy = pr * 0.32;
    o += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(pr + 5).toFixed(0)}" fill="#000" opacity=".35" ${g}/>`;
    if (hasRing) {
      o += `<ellipse cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" rx="${ringRx.toFixed(1)}" ry="${ringRy.toFixed(1)}" fill="none" stroke="#9988aa" stroke-width="${(pr * 0.16).toFixed(1)}" opacity=".3" ${g}/>`;
    }
    o += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${pr.toFixed(0)}" fill="url(#pl${uid})" ${g}/>`;
    o += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${pr.toFixed(0)}" fill="url(#shd${uid})" ${g}/>`;
    if (hasRing) {
      o += `<path d="M ${(px - ringRx).toFixed(1)},${py.toFixed(1)} A ${ringRx.toFixed(1)},${ringRy.toFixed(1)} 0 0,0 ${(px + ringRx).toFixed(1)},${py.toFixed(1)}" fill="none" stroke="#bbaacc" stroke-width="${(pr * 0.16).toFixed(1)}" opacity=".38" ${g}/>`;
    }
  }

  o += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#fade${uid})" ${g}/>`;
  return o;
}

function styleCode(layoutName: LayoutType) {
  switch (layoutName) {
    case "Griffith":
      return "GRF";
    case "Bebop":
      return "BBP";
    case "Diagrama":
      return "DGR";
    default:
      return "DRK";
  }
}

function footerId(layoutName: LayoutType, seed: number) {
  const code = styleCode(layoutName);
  const seedText = String(seed).padStart(5, "0");
  const now = new Date();
  const year = String(now.getUTCFullYear()).slice(-2);
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `EST-${code}-${seedText}-${year}${month}`;
}

export function renderGeneratorArt(
  state: GeneratorState,
  layoutName: LayoutType,
) {
  const seedText = String(state.seed).padStart(5, "0");
  const geoLabel = state.geometry === "merkaba" ? "MERKABA" : "SRI YANTRA";
  const style = layoutName.toLowerCase();
  const layerVisible = (id: LayerId) =>
    state.layers.find((layer) => layer.id === id)?.visible ?? true;
  const layerProps = (id: LayerId) =>
    state.layers.find((layer) => layer.id === id)?.props;

  const frameStroke = layerProps("frame")?.strokeColor || "#ffffff";
  const frameOpacity = layerProps("frame")?.strokeOpacity ?? 0.7;
  const bgColor = layerProps("bg")?.backgroundColor || "#000000";
  const bgOpacity = layerProps("bg")?.backgroundOpacity ?? 1;
  const geometryColor = layerProps("geometry")?.geometryColor || "#ffffff";
  const geometryOpacity = layerProps("geometry")?.geometryOpacity ?? 1;
  const geometryStrokeScale = layerProps("geometry")?.geometryStrokeScale ?? 1;
  const brandColor = layerProps("brand")?.brandColor || "#ffffff";
  const brandOpacity = layerProps("brand")?.brandOpacity ?? 0.9;
  const brandSize = layerProps("brand")?.brandSize ?? 11;
  const brandTracking = layerProps("brand")?.brandTracking ?? 5;
  const frameStrokeScale = layerProps("frame")?.frameStrokeScale ?? 1;
  const metaColor = layerProps("meta")?.textColor || "#ffffff";
  const metaOpacity = layerProps("meta")?.textOpacity ?? 0.35;
  const metaSize = layerProps("meta")?.textSize ?? 6;
  const metaTracking = layerProps("meta")?.textTracking ?? 0;
  const footerText = footerId(layoutName, state.seed);

  const FONT_MAP: Record<
    string,
    { family: string; weight: string; style: string; ls: string }
  > = {
    bebas: {
      family: "'Bebas Neue',sans-serif",
      weight: "400",
      style: "normal",
      ls: "2",
    },
    playfair: {
      family: "'Playfair Display',serif",
      weight: "900",
      style: "italic",
      ls: "-1",
    },
    cormorant: {
      family: "'Cormorant Garamond',serif",
      weight: "300",
      style: "italic",
      ls: "3",
    },
  };
  const F = FONT_MAP[state.titleFont] || FONT_MAP.bebas;

  const bg = `<rect width="400" height="480" fill="${bgColor}" opacity="${bgOpacity.toFixed(2)}"/>`;
  let frame = "";
  let geometry = "";
  let brand = "";
  const meta = `<text x="24" y="466" font-family="'Share Tech Mono',monospace" font-size="${metaSize.toFixed(2)}" letter-spacing="${metaTracking.toFixed(2)}" fill="${metaColor}" opacity="${metaOpacity.toFixed(2)}">${footerText}</text>`;
  const brandRaw = state.noBrand ? "" : state.brand.trim();
  const brandText = escapeXml(brandRaw);
  const { edits } = state;
  const offsets = edits.offsets[layoutName] ?? {};
  const part = (id: PartId, markup: string) => {
    const offset = offsets[id];
    if (!offset || (offset.x === 0 && offset.y === 0)) return markup;
    return `<g transform="translate(${offset.x},${offset.y})">${markup}</g>`;
  };

  if (style === "griffith") {
    const BX = 52,
      BY = 22,
      BW = 326,
      BH = 420;
    const sepY = BY + BH - 70; // 372
    const maxDrift = Math.min(BW, BH) * 0.1;
    const scaleMult = state.scale / 100 / 0.45;
    const grng = mkRng(state.seed);
    const GR = () => grng();
    const GRi = (a: number, b: number) => Math.floor(a + GR() * (b - a));
    const sym = [6, 8, 12, 24][GRi(0, 4)]; // R1
    const baseScale = 0.38 + GR() * 0.24; // R2
    const rawCX = BX + BW * 0.52 + (GR() - 0.5) * 2 * maxDrift + state.posX; // R3
    const rawCY =
      BY + BH * 0.46 + (GR() - 0.5) * 2 * maxDrift * 0.7 + state.posY; // R4
    const baseRot = Math.floor(GR() * 72) * 5 + edits.geometryRotation; // R5
    const baseSw = 0.6 + GR() * 1.2; // R6
    const geoR_raw = Math.min(BW, BH) * baseScale * scaleMult * edits.geometryScale;
    const safeX1 = BX + 8,
      safeX2 = BX + BW - 8;
    const safeY1 = BY + 8,
      safeY2 = sepY - 8;
    const geoR = Math.max(
      30,
      Math.min(
        geoR_raw,
        rawCX - safeX1,
        safeX2 - rawCX,
        rawCY - safeY1,
        safeY2 - rawCY,
      ),
    );
    const geoCX = Math.max(safeX1 + geoR, Math.min(safeX2 - geoR, rawCX));
    const geoCY = Math.max(safeY1 + geoR, Math.min(safeY2 - geoR, rawCY));
    const finalSw = baseSw * (state.detail * 0.18 + 0.1) * geometryStrokeScale;
    const geoContent =
      state.geometry === "merkaba"
        ? drawMerkaba(geoCX, geoCY, geoR, state.detail, finalSw, geometryColor)
        : drawSriya(geoCX, geoCY, geoR, state.detail, finalSw, geometryColor);
    geometry = part(
      "geometry",
      `<g transform="rotate(${baseRot},${geoCX.toFixed(1)},${geoCY.toFixed(1)})" opacity="${geometryOpacity.toFixed(2)}">${geoContent}</g>`,
    );

    frame += `<rect x="${BX}" y="${BY}" width="${BW}" height="${BH}" fill="none" stroke="${frameStroke}" stroke-width="${(1 * frameStrokeScale).toFixed(2)}" opacity="${frameOpacity.toFixed(2)}"/>`;
    frame += `<rect x="${BX + 5}" y="${BY + 5}" width="${BW - 10}" height="${BH - 10}" fill="none" stroke="${frameStroke}" stroke-width="${(0.2 * frameStrokeScale).toFixed(2)}" opacity="${(frameOpacity * 0.2).toFixed(2)}"/>`;
    const techLines = [
      `SACRED GEOMETRY // ${geoLabel}`,
      `\u03C6 = 1.6180339887  \u03C0 = 3.14159`,
      ``,
      `PATTERN: RADIAL SYMMETRY`,
      `SYM: ${sym}   DIM: \u221E   REF: ${seedText}`,
    ];
    let tech = "";
    techLines.forEach((line, i) => {
      if (!line) return;
      tech += `<text x="${BX + 10}" y="${BY + 16 + i * 11}" font-family="'Share Tech Mono',monospace" font-size="6" fill="${frameStroke}" opacity="${(i === 0 ? frameOpacity * 0.65 : frameOpacity * 0.35).toFixed(2)}">${line}</text>`;
    });
    frame += part("tech", tech);
    frame += `<line x1="${BX}" y1="${sepY}" x2="${BX + BW}" y2="${sepY}" stroke="${frameStroke}" stroke-width="${(0.6 * frameStrokeScale).toFixed(2)}" opacity="${(frameOpacity * 0.3).toFixed(2)}"/>`;
    frame += `<text x="${BX + BW - 10}" y="${BY + BH - 10}" font-family="'Bebas Neue',sans-serif" font-size="52" fill="${frameStroke}" opacity="${(frameOpacity * 0.08).toFixed(2)}" text-anchor="end" letter-spacing="-1">${seedText}</text>`;
    const sideLabel =
      state.geometry === "merkaba"
        ? "MERKABA SACRED SERIES"
        : "SRI YANTRA SACRED SERIES";
    frame += `<text x="${BX + BW - 8}" y="${BY + BH / 2}" font-family="'Share Tech Mono',monospace" font-size="6" fill="${frameStroke}" opacity="${(frameOpacity * 0.2).toFixed(2)}" text-anchor="middle" transform="rotate(90,${BX + BW - 8},${BY + BH / 2})" letter-spacing="3">${sideLabel}</text>`;
    frame += `<text x="${BX + 10}" y="${sepY + 18}" font-family="'Share Tech Mono',monospace" font-size="5.8" fill="${frameStroke}" opacity="${(frameOpacity * 0.45).toFixed(2)}" letter-spacing="1">HANDMADE IN BRAZIL</text>`;
    frame += `<text x="${BX + 10}" y="${sepY + 30}" font-family="'Share Tech Mono',monospace" font-size="5.5" fill="${frameStroke}" opacity="${(frameOpacity * 0.28).toFixed(2)}">${geoLabel} \u2014 S\u00C9RIE ${seedText}</text>`;
    frame += `<text x="${BX}" y="462" font-family="'Share Tech Mono',monospace" font-size="5" fill="${frameStroke}" opacity="${(frameOpacity * 0.18).toFixed(2)}" letter-spacing="1.5">ARTE NUMERADA</text>`;
    frame += `<text x="${BX + BW}" y="462" font-family="'Share Tech Mono',monospace" font-size="5" fill="${frameStroke}" opacity="${(frameOpacity * 0.18).toFixed(2)}" text-anchor="end">NO.${seedText}</text>`;
  }

  if (style === "bebop") {
    const titleText = brandRaw || geoLabel;
    const tlen = titleText.length;
    const tfs = tlen <= 5 ? 64 : tlen <= 8 ? 52 : tlen <= 11 ? 42 : 34;
    const titleY = Math.round(22 + tfs * 0.85);
    const title = `<text x="22" y="${titleY}" font-family="${F.family}" font-size="${tfs}" font-weight="${F.weight}" font-style="${F.style}" fill="${brandColor}" opacity="${Math.min(1, brandOpacity / 0.9).toFixed(2)}" letter-spacing="${F.ls}">${escapeXml(titleText)}</text>`;
    const subtitle = `<text x="24" y="${titleY + 16}" font-family="'Share Tech Mono',monospace" font-size="7.5" fill="${frameStroke}" opacity="${(frameOpacity * 0.55).toFixed(2)}" letter-spacing="2">${geoLabel}</text>`;
    brand = part("title", title);
    frame += part("title", subtitle);

    const rBlock = [
      `NO. ${seedText}`,
      `DESIGNED BY`,
      `ESTAMPAÍ`,
      `${geoLabel}`,
      `SACRED SERIES`,
    ];
    rBlock.forEach((l, i) => {
      frame += `<text x="378" y="${18 + i * 10}" font-family="'Share Tech Mono',monospace" font-size="5.6" fill="${frameStroke}" opacity="${(i === 2 ? frameOpacity * 0.55 : frameOpacity * 0.3).toFixed(2)}" text-anchor="end">${l}</text>`;
    });

    const headerH = Math.round(22 + tfs * 0.85 + 24);
    frame += `<line x1="22" y1="${headerH}" x2="378" y2="${headerH}" stroke="${frameStroke}" stroke-width=".4" opacity="${(frameOpacity * 0.2).toFixed(2)}"/>`;

    const panelTop = headerH + 8;
    const totalH = 420 - panelTop;
    const panelH = (totalH - 6) / 2;
    const colL_x = 22,
      colL_w = 210;
    const colR_x = 238,
      colR_w = 140;
    const panelLabels = [geoLabel, "DETAIL VIEW", "OUTLINE", "INVERTED"];
    const allPanels = [
      { x: colL_x, y: panelTop, w: colL_w, h: panelH },
      { x: colR_x, y: panelTop, w: colR_w, h: panelH },
      { x: colL_x, y: panelTop + panelH + 6, w: colL_w, h: panelH },
      { x: colR_x, y: panelTop + panelH + 6, w: colR_w, h: panelH },
    ];

    let panels = "";
    allPanels.forEach((p, i) => {
      const prng = mkRng(state.seed + i * 4999 + 1);
      const P = () => prng();
      const pcx = p.x + p.w / 2;
      const pcy = p.y + p.h / 2;
      const scaleBase = i < 2 ? 0.6 + P() * 0.28 : 0.5 + P() * 0.25;
      const maxR = (Math.min(p.w, p.h) / 2) * scaleBase * edits.geometryScale;
      const rotDeg = Math.floor(P() * 24) * 15 + edits.geometryRotation;
      const pSw = (0.45 + P() * 0.95) * geometryStrokeScale;
      const pDet = [
        state.detail,
        Math.max(1, state.detail - 1),
        1,
        Math.min(5, state.detail + 1),
      ][i];
      const whiteBg =
        state.panelBg === "light"
          ? true
          : state.panelBg === "dark"
            ? false
            : i % 2 === 1;
      const geoCo = whiteBg ? "#000" : geometryColor;
      const bgFill = whiteBg ? "#fff" : "#000";
      const labelCo = whiteBg ? "#000" : frameStroke;
      const clipId = `bbc${state.seed}i${i}`;
      panels += `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h.toFixed(1)}" fill="${bgFill}"/>`;
      panels += `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h.toFixed(1)}" fill="none" stroke="${frameStroke}" stroke-width=".8"/>`;
      panels += `<defs><clipPath id="${clipId}"><rect x="${p.x + 1}" y="${p.y + 1}" width="${p.w - 2}" height="${(p.h - 2).toFixed(1)}"/></clipPath></defs>`;
      const rotAttr = rotDeg
        ? ` transform="rotate(${rotDeg},${pcx.toFixed(1)},${pcy.toFixed(1)})"`
        : "";
      panels += `<g clip-path="url(#${clipId})"${rotAttr}>`;
      panels +=
        state.geometry === "merkaba"
          ? drawMerkaba(pcx, pcy, maxR, pDet, pSw, geoCo)
          : drawSriya(pcx, pcy, maxR, pDet, pSw, geoCo);
      panels += `</g>`;
      panels += `<text x="${p.x + 5}" y="${(p.y + p.h - 5).toFixed(1)}" font-family="'Share Tech Mono',monospace" font-size="5.2" fill="${labelCo}" opacity=".4">${panelLabels[i]}</text>`;
    });
    geometry = part(
      "panels",
      `<g opacity="${geometryOpacity.toFixed(2)}">${panels}</g>`,
    );

    const vtx = colR_x + colR_w + 14;
    const vty_mid = panelTop + totalH / 2;
    const vtLabel =
      state.geometry === "merkaba"
        ? "MERKABA // SACRED GEOMETRY"
        : "SRI YANTRA // SACRED GEO";
    frame += `<text x="${vtx}" y="${vty_mid.toFixed(1)}" font-family="'Bebas Neue',sans-serif" font-size="11" fill="${frameStroke}" opacity="${(frameOpacity * 0.18).toFixed(2)}" text-anchor="middle" transform="rotate(90,${vtx},${vty_mid.toFixed(1)})" letter-spacing="4">${vtLabel}</text>`;

    const footY = 440;
    frame += `<line x1="22" y1="${footY}" x2="378" y2="${footY}" stroke="${frameStroke}" stroke-width=".4" opacity="${(frameOpacity * 0.18).toFixed(2)}"/>`;
    frame += `<text x="22" y="${footY + 14}" font-family="'Share Tech Mono',monospace" font-size="5.5" fill="${frameStroke}" opacity="${(frameOpacity * 0.22).toFixed(2)}" letter-spacing="1.5">HANDMADE IN BRAZIL</text>`;
    frame += `<text x="378" y="${footY + 14}" font-family="'Share Tech Mono',monospace" font-size="5.5" fill="${frameStroke}" opacity="${(frameOpacity * 0.22).toFixed(2)}" text-anchor="end">ARTE NUMERADA // NO.${seedText}</text>`;

  }

  if (style === "diagrama") {
    const ACCENTS = ["#39ff6e", "#00cfff", "#ff6b00", "#ff3c6e", "#c8ff00"];
    const diagRng = mkRng(state.seed);
    const DRi = (a: number, b: number) => Math.floor(a + diagRng() * (b - a));
    const seededAccent = ACCENTS[DRi(0, ACCENTS.length)];
    const ac = edits.accentColor ?? seededAccent;
    const subjectId = `${String.fromCharCode(65 + DRi(0, 26))}${String.fromCharCode(65 + DRi(0, 26))}${DRi(10, 99)}${String.fromCharCode(65 + DRi(0, 26))}${DRi(100, 999)}`;
    const altCode = `ALT_${DRi(10, 99)}${String.fromCharCode(65 + DRi(0, 26))}${DRi(1000, 9999)}.${String.fromCharCode(65 + DRi(0, 26))}${DRi(10, 99)}`;
    const errCount = DRi(0, 5);
    const progress = DRi(45, 99);
    const scanPct = DRi(20, 85);
    const freq = `${DRi(100, 999)}.${DRi(10, 99)}`;

    const tfs = geoLabel.length <= 8 ? 34 : geoLabel.length <= 14 ? 28 : 22;
    const title = `<text x="20" y="${14 + tfs * 0.78}" font-family="'Bebas Neue',sans-serif" font-size="${tfs}" fill="${frameStroke}" letter-spacing="6">${geoLabel}</text>`;
    frame += part("title", title);

    const bar1Y = 14 + tfs * 0.78 + 5;
    let bar = "";
    bar += `<rect x="20" y="${bar1Y}" width="360" height="13" fill="${ac}"/>`;
    const nBlocks = 18;
    const nFilled = Math.round((progress / 100) * nBlocks);
    let barStr = "";
    for (let i = 0; i < nBlocks; i++)
      barStr += i < nFilled ? "\u2588" : "\u2591";
    bar += `<text x="26" y="${bar1Y + 9.5}" font-family="'Share Tech Mono',monospace" font-size="6.5" fill="#000">/STATUS&gt;</text>`;
    bar += `<text x="112" y="${bar1Y + 9.5}" font-family="'Share Tech Mono',monospace" font-size="6" fill="#000">${barStr}</text>`;
    bar += `<text x="287" y="${bar1Y + 9.5}" font-family="'Share Tech Mono',monospace" font-size="6.5" fill="#000">/TEST PROGRESS&gt;</text>`;
    bar += `<text x="378" y="${bar1Y + 9.5}" font-family="'Share Tech Mono',monospace" font-size="6.5" fill="#000" text-anchor="end">${progress}%</text>`;

    const idY = bar1Y + 20;
    bar += `<rect x="20" y="${idY - 9}" width="178" height="12" fill="${ac}" opacity=".12"/>`;
    bar += `<rect x="20" y="${idY - 9}" width="178" height="12" fill="none" stroke="${ac}" stroke-width=".5"/>`;
    bar += `<text x="26" y="${idY}" font-family="'Share Tech Mono',monospace" font-size="5.8" fill="${ac}">/SUBJECT ID&gt; ${subjectId}</text>`;
    bar += `<rect x="202" y="${idY - 9}" width="178" height="12" fill="${ac}" opacity=".12"/>`;
    bar += `<rect x="202" y="${idY - 9}" width="178" height="12" fill="none" stroke="${ac}" stroke-width=".5"/>`;
    bar += `<text x="208" y="${idY}" font-family="'Share Tech Mono',monospace" font-size="5.8" fill="${ac}">${altCode}</text>`;
    frame += part("bar", bar);

    const areaX = 20,
      areaY = idY + 6,
      areaW = 360,
      areaH = 248;
    frame += `<rect x="${areaX}" y="${areaY}" width="${areaW}" height="${areaH}" fill="none" stroke="${ac}" stroke-width=".9"/>`;
    const gs = 16;
    for (let gx = areaX + gs; gx < areaX + areaW; gx += gs)
      frame += `<line x1="${gx}" y1="${areaY}" x2="${gx}" y2="${areaY + areaH}" stroke="${ac}" stroke-width=".28" opacity=".42"/>`;
    for (let gy = areaY + gs; gy < areaY + areaH; gy += gs)
      frame += `<line x1="${areaX}" y1="${gy}" x2="${areaX + areaW}" y2="${gy}" stroke="${ac}" stroke-width=".28" opacity=".42"/>`;

    const gcx = areaX + areaW / 2,
      gcy = areaY + areaH / 2;
    const cappedDetail =
      state.geometry === "sriy" ? Math.min(state.detail, 3) : state.detail;
    const diagGeoR = Math.min(areaW, areaH) * 0.42 * edits.geometryScale;
    const diagSw = (0.8 + cappedDetail * 0.14) * geometryStrokeScale;
    const diagContent =
      state.geometry === "merkaba"
        ? drawMerkaba(gcx, gcy, diagGeoR, cappedDetail, diagSw, ac)
        : drawSriya(gcx, gcy, diagGeoR, cappedDetail, diagSw, ac);
    const clipId = `dc${state.seed}`;
    geometry = `<defs><clipPath id="${clipId}"><rect x="${areaX + 1}" y="${areaY + 1}" width="${areaW - 2}" height="${areaH - 2}"/></clipPath></defs><g clip-path="url(#${clipId})" opacity="${geometryOpacity.toFixed(2)}">${part("geometry", `<g transform="rotate(${edits.geometryRotation},${gcx},${gcy})">${diagContent}</g>`)}</g>`;

    const mkLabs = [
      {
        lx: areaX + 14,
        ly: areaY + 42,
        name: "APEX VERTEX",
        sub: `SCANNING.. ${scanPct}%`,
        dir: 1,
      },
      {
        lx: areaX + areaW - 14,
        ly: areaY + 42,
        name: "AXIS FIELD",
        sub: "OK",
        dir: -1,
      },
      {
        lx: areaX + 14,
        ly: areaY + areaH - 42,
        name: "BASE PLANE",
        sub: `${errCount} ERRORS`,
        dir: 1,
      },
      {
        lx: areaX + areaW - 14,
        ly: areaY + areaH - 42,
        name: "TORSION PT",
        sub: "NOMINAL",
        dir: -1,
      },
    ];
    const syLabs = [
      {
        lx: areaX + 14,
        ly: areaY + 42,
        name: "OUTER LOTUS",
        sub: `SCANNING.. ${scanPct}%`,
        dir: 1,
      },
      {
        lx: areaX + areaW - 14,
        ly: areaY + 42,
        name: "BINDU",
        sub: "ACTIVE",
        dir: -1,
      },
      {
        lx: areaX + 14,
        ly: areaY + areaH - 42,
        name: "SHIVA TRI",
        sub: `${errCount} ERRORS`,
        dir: 1,
      },
      {
        lx: areaX + areaW - 14,
        ly: areaY + areaH - 42,
        name: "SHAKTI TRI",
        sub: "NOMINAL",
        dir: -1,
      },
    ];
    (state.geometry === "merkaba" ? mkLabs : syLabs).forEach((lb) => {
      const anchor = lb.dir > 0 ? "start" : "end";
      const lx2 = lb.lx + lb.dir * 36;
      frame += `<line x1="${lb.lx}" y1="${lb.ly}" x2="${lx2}" y2="${lb.ly}" stroke="${ac}" stroke-width=".7" opacity=".8"/>`;
      frame += `<circle cx="${lb.lx}" cy="${lb.ly}" r="2.2" fill="${ac}" opacity=".9"/>`;
      frame += `<text x="${lb.lx + lb.dir * 6}" y="${lb.ly - 5}" font-family="'Share Tech Mono',monospace" font-size="6.5" fill="${frameStroke}" text-anchor="${anchor}">${lb.name}</text>`;
      frame += `<text x="${lb.lx + lb.dir * 6}" y="${lb.ly + 9}" font-family="'Share Tech Mono',monospace" font-size="5.5" fill="${ac}" text-anchor="${anchor}" opacity=".85">${lb.sub}</text>`;
    });

    let footer = "";
    // ── 6. BARRA INFERIOR DE STATUS ───────────────────────────────────
    const bb=areaY+areaH+7;
    footer += `<rect x="20" y="${bb}" width="360" height="13" fill="none" stroke="${ac}" stroke-width=".6"/>`;
    footer += `<text x="26"  y="${bb+9}" font-family="'Share Tech Mono',monospace" font-size="5.8" fill="${ac}">FREQ: ${freq} MHz</text>`;
    footer += `<text x="136" y="${bb+9}" font-family="'Share Tech Mono',monospace" font-size="5.5" fill="${ac}">//ERRORS FOUND: ${errCount} // &lt;STARTING PROTOCOL...</text>`;
    footer += `<rect x="314" y="${bb+1}" width="64" height="11" fill="${ac}" opacity=".18"/>`;
    footer += `<rect x="314" y="${bb+1}" width="64" height="11" fill="none" stroke="${ac}" stroke-width=".6"/>`;
    footer += `<text x="346"  y="${bb+9}" font-family="'Share Tech Mono',monospace" font-size="5.5" fill="${ac}" text-anchor="middle">▲ CHECK LOGS ⊙</text>`;
  
    // ── 7. RODAPÉ — 3 elementos lado a lado ──────────────────────────
    // Tudo junto, calculado a partir da barra inferior
    const footTop = bb + 20;
  
    // Linha separadora
    footer += `<line x1="20" y1="${footTop}" x2="380" y2="${footTop}" stroke="${ac}" stroke-width=".5" opacity=".3"/>`;
  
    // Elemento 1 (esquerda) — hexágono ícone
    const hcx=62, hcy=footTop+26, hr=20;
    for(let i=0;i<6;i++){
      const a1=i/6*Math.PI*2-Math.PI/6, a2=(i+1)/6*Math.PI*2-Math.PI/6;
      footer += `<line x1="${(hcx+hr*Math.cos(a1)).toFixed(1)}" y1="${(hcy+hr*Math.sin(a1)).toFixed(1)}" x2="${(hcx+hr*Math.cos(a2)).toFixed(1)}" y2="${(hcy+hr*Math.sin(a2)).toFixed(1)}" stroke="${ac}" stroke-width="1.3"/>`;
      footer += `<line x1="${hcx}" y1="${hcy}" x2="${(hcx+hr*Math.cos(a1)).toFixed(1)}" y2="${(hcy+hr*Math.sin(a1)).toFixed(1)}" stroke="${ac}" stroke-width=".5" opacity=".3"/>`;
    }
    footer += `<circle cx="${hcx}" cy="${hcy}" r="3" fill="${ac}"/>`;
    const ico1 = state.geometry === "merkaba" ? ['TETRAHEDRON','SYMMETRY'] : ['YANTRA','CORE'];
    footer += `<text x="${hcx}" y="${hcy+30}" font-family="'Share Tech Mono',monospace" font-size="5.5" fill="${ac}" text-anchor="middle">${ico1[0]}</text>`;
    footer += `<text x="${hcx}" y="${hcy+39}" font-family="'Share Tech Mono',monospace" font-size="5.5" fill="${ac}" text-anchor="middle">${ico1[1]}</text>`;
  
    // Elemento 2 (centro) — crosshair
    const scx=196, scy=footTop+26, sr=17;
    footer += `<circle cx="${scx}" cy="${scy}" r="${sr}"    fill="none" stroke="${ac}" stroke-width="1.3"/>`;
    footer += `<circle cx="${scx}" cy="${scy}" r="${sr*.5}"  fill="none" stroke="${ac}" stroke-width=".6" opacity=".55"/>`;
    footer += `<circle cx="${scx}" cy="${scy}" r="2.8"       fill="${ac}"/>`;
    footer += `<line x1="${scx-sr-5}" y1="${scy}" x2="${scx+sr+5}" y2="${scy}" stroke="${ac}" stroke-width=".5" opacity=".35"/>`;
    footer += `<line x1="${scx}" y1="${scy-sr-5}" x2="${scx}" y2="${scy+sr+5}" stroke="${ac}" stroke-width=".5" opacity=".35"/>`;
    const ico2 = state.geometry === "merkaba" ? ['MERKABA','ORIGIN'] : ['SRI YANTRA','BINDU'];
    footer += `<text x="${scx}" y="${scy+27}" font-family="'Share Tech Mono',monospace" font-size="5.5" fill="${ac}" text-anchor="middle">${ico2[0]}</text>`;
    footer += `<text x="${scx}" y="${scy+36}" font-family="'Share Tech Mono',monospace" font-size="5.5" fill="${ac}" text-anchor="middle">${ico2[1]}</text>`;
  
    // Elemento 3 (direita) — bloco de texto descritivo
    // Calcula largura e altura do box para o texto SEMPRE caber dentro
    const descLines = state.geometry === "merkaba"
      ? ['MERKABA IS A DIVINE LIGHT','VEHICLE USED BY ASCENDED','MASTERS TO CONNECT WITH','THE HIGHER REALMS. THE WORD','MER-KA-BA MEANS:','LIGHT — SPIRIT — BODY']
      : ['SRI YANTRA IS A SACRED','GEOMETRY IN THE TANTRIC','TRADITION. NINE INTERLOCKING','TRIANGLES SURROUND A CENTRAL','POINT KNOWN AS BINDU —','THE POINT OF CREATION.'];
    const lineH=8.5, descPad=5;
    const boxW=116, boxH=descLines.length*lineH+descPad*2;
    const dx=263, dy=footTop+8;
    footer += `<rect x="${dx}" y="${dy}" width="${boxW}" height="${boxH}" fill="${ac}" opacity=".07"/>`;
    footer += `<rect x="${dx}" y="${dy}" width="${boxW}" height="${boxH}" fill="none" stroke="${ac}" stroke-width=".5" opacity=".4"/>`;
    // ClipPath para texto nunca sair da caixa
    footer += `<defs><clipPath id="dctxt${state.seed}"><rect x="${dx+1}" y="${dy+1}" width="${boxW-2}" height="${boxH-2}"/></clipPath></defs>`;
    footer += `<g clip-path="url(#dctxt${state.seed})">`;
    descLines.forEach((l,i)=>{
      footer += `<text x="${dx+descPad}" y="${dy+descPad+7+i*lineH}" font-family="'Share Tech Mono',monospace" font-size="4.9" fill="${frameStroke}" opacity=".7">${l}</text>`;
    });
    footer += `</g>`;
    frame += part("footer", footer);

    frame += `<line x1="20" y1="466" x2="380" y2="466" stroke="${frameStroke}" stroke-width=".3" opacity="${(frameOpacity * 0.42).toFixed(2)}"/>`;
    frame += `<text x="24" y="474" font-family="'Share Tech Mono',monospace" font-size="4.8" fill="${frameStroke}" opacity="${(frameOpacity * 0.45).toFixed(2)}">SACRED GEOMETRY SERIES // ${geoLabel} // NO.${seedText}</text>`;
  }

  if (style === "drake") {
    const drakeData = DRAKE_DATA[state.geometry];
    const ac = frameStroke;
    const drakeRng = mkRng(state.seed);
    const dr = () => drakeRng();
    const uid = `dk${state.seed.toString(36)}`;

    const fY = 62;
    const ibY = 87,
      ibH = 76;
    const imY = ibY + ibH + 3,
      imH = 208;
    const lbY = imY + imH + 3,
      lbH = 30,
      lbW = 89;
    const ftY = lbY + lbH + 4;

    // Title
    const titleText = edits.drakeTitle.trim() || drakeData.title;
    const titleSize = Math.min(38, (38 * 11) / titleText.length);
    let title = `<line x1="15" y1="8" x2="385" y2="8" stroke="${ac}" stroke-width=".7"/>`;
    title += `<text x="200" y="22" font-family="'Bebas Neue',sans-serif" font-size="10" fill="${ac}" text-anchor="middle" letter-spacing="8" opacity=".9">THE</text>`;
    title += `<text x="200" y="52" font-family="'Bebas Neue',sans-serif" font-size="${titleSize.toFixed(1)}" fill="${ac}" text-anchor="middle" letter-spacing="6">${escapeXml(titleText)}</text>`;
    title += `<line x1="15" y1="57" x2="385" y2="57" stroke="${ac}" stroke-width=".7"/>`;
    title += `<line x1="15" y1="59" x2="385" y2="59" stroke="${ac}" stroke-width=".25" opacity=".4"/>`;
    frame += part("title", title);

    // Formula
    let formulaArt = "";
    const syms = drakeData.vars.map((v) => v.sym);
    const formula = `N = ${syms[0]} × ${syms[1]} × ${syms[2]} × ${syms[3]} × ${syms[4]} × ${syms[5]} × ${syms[6]} × L`;
    formulaArt += `<rect x="15" y="${fY}" width="370" height="22" fill="#0d2a45"/>`;
    formulaArt += `<rect x="15" y="${fY}" width="370" height="22" fill="none" stroke="#3a7bbf" stroke-width=".7"/>`;
    formulaArt += `<text x="200" y="${fY + 15}" font-family="'Share Tech Mono',monospace" font-size="8.5" fill="#d8eeff" text-anchor="middle" letter-spacing="1.5">${formula}</text>`;
    frame += part("formula", formulaArt);

    // Infobox
    let infobox = "";
    infobox += `<rect x="15" y="${ibY}" width="370" height="${ibH}" fill="#040404" stroke="#1a1a1a" stroke-width=".5"/>`;
    infobox += `<line x1="165" y1="${ibY + 4}" x2="165" y2="${ibY + ibH - 4}" stroke="#1e1e1e" stroke-width=".5"/>`;

    // Description text (left column, wrap at 19 chars, lh=7)
    const descWords = (edits.drakeDesc.trim() || drakeData.desc).split(/\s+/);
    const descLines: string[] = [];
    let descCur = "";
    descWords.forEach((w) => {
      const t = descCur ? descCur + " " + w : w;
      if (t.length > 19 && descCur) {
        descLines.push(descCur);
        descCur = w;
      } else descCur = t;
    });
    if (descCur) descLines.push(descCur);
    descLines.slice(0, 10).forEach((ln, i) => {
      infobox += `<text x="22" y="${ibY + 10 + i * 7}" font-family="'Share Tech Mono',monospace" font-size="5.6" fill="#ccc">${escapeXml(ln)}</text>`;
    });

    // Var grid (right column: 4 cols × 2 rows, gx0=170, cellW=49, cellH=36)
    const gx0 = 170,
      cellW = 49,
      cellH = 36;
    drakeData.vars.forEach((v, i) => {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const cx = gx0 + col * cellW;
      const cy = ibY + 2 + row * cellH;
      infobox += `<rect x="${cx}" y="${cy}" width="${cellW - 2}" height="${cellH - 2}" fill="#070707" stroke="#181818" stroke-width=".4"/>`;
      infobox += `<text x="${cx + (cellW - 2) / 2}" y="${cy + 14}" font-family="'Bebas Neue',sans-serif" font-size="14" fill="${ac}" text-anchor="middle" letter-spacing="1">${v.sym}</text>`;
      infobox += `<text x="${cx + (cellW - 2) / 2}" y="${cy + 23}" font-family="'Share Tech Mono',monospace" font-size="4" fill="#aaa" text-anchor="middle" letter-spacing=".3">${v.name}</text>`;
      infobox += `<text x="${cx + (cellW - 2) / 2}" y="${cy + 30}" font-family="'Share Tech Mono',monospace" font-size="3.4" fill="#555" text-anchor="middle">${v.sub}</text>`;
    });
    frame += part("infobox", infobox);

    // Cosmos scene
    let scene = "";
    scene += `<rect x="15" y="${imY}" width="370" height="${imH}" fill="#000" stroke="#1a2a3a" stroke-width=".8"/>`;
    scene += buildCosmosScene(
      dr,
      15,
      imY,
      370,
      imH,
      uid,
      edits.cosmosPalette,
    );
    scene += `<text x="200" y="${imY + 16}" font-family="'Bebas Neue',sans-serif" font-size="11" fill="#fff" text-anchor="middle" letter-spacing="6" opacity=".8">${drakeData.subtitle}</text>`;
    geometry = part("scene", `<g opacity="${geometryOpacity.toFixed(2)}">${scene}</g>`);

    // Labels (first 4 vars)
    let labels = "";
    drakeData.vars.slice(0, 4).forEach((v, i) => {
      const lx = 15 + i * (lbW + 2);
      labels += `<rect x="${lx}" y="${lbY}" width="${lbW}" height="${lbH}" fill="#050505" stroke="${ac}" stroke-width=".5" stroke-opacity=".2"/>`;
      labels += `<text x="${lx + lbW / 2}" y="${lbY + 12}" font-family="'Bebas Neue',sans-serif" font-size="12" fill="${ac}" text-anchor="middle" letter-spacing="1">${v.sym}</text>`;
      labels += `<text x="${lx + lbW / 2}" y="${lbY + 20}" font-family="'Share Tech Mono',monospace" font-size="4.5" fill="#aaa" text-anchor="middle" letter-spacing=".4">${v.name}</text>`;
      labels += `<text x="${lx + lbW / 2}" y="${lbY + 27}" font-family="'Share Tech Mono',monospace" font-size="3.6" fill="#555" text-anchor="middle">${v.sub}</text>`;
    });
    frame += part("labels", labels);

    // Footer
    frame += `<line x1="15" y1="${ftY}" x2="385" y2="${ftY}" stroke="${ac}" stroke-width=".3" opacity=".35"/>`;
    frame += `<text x="15" y="${ftY + 7}" font-family="'Share Tech Mono',monospace" font-size="4.2" fill="${ac}" opacity=".45">SACRED GEOMETRY SERIES // ${drakeData.title} // NO.${seedText}</text>`;
    frame += `<line x1="15" y1="478" x2="385" y2="478" stroke="${ac}" stroke-width=".6"/>`;
  }

  if (brandRaw) {
    const sizeFactor = brandSize / 11;
    const trackingFactor = brandTracking / 5;
    if (style === "griffith") {
      const sepY2 = 372;
      const availH = sepY2 - 22 - 10; // 340
      const charCount = brandRaw.length;
      let fs = Math.min(88, Math.floor(availH / Math.max(1, charCount * 0.8)));
      fs = Math.max(28, fs);
      const tx = 52 + 16; // 68
      const ty_mid = 22 + (sepY2 - 22) / 2; // 197
      const vertical = `<text x="${tx}" y="${ty_mid}" font-family="${F.family}" font-size="${(fs * sizeFactor).toFixed(1)}" font-weight="${F.weight}" font-style="${F.style}" fill="${brandColor}" text-anchor="middle" dominant-baseline="middle" transform="rotate(-90,${tx},${ty_mid})" letter-spacing="${(Number(F.ls) * trackingFactor).toFixed(2)}" opacity="${brandOpacity.toFixed(2)}">${brandText}</text>`;
      brand = part("brand", vertical);
    } else if (style === "diagrama") {
      brand = `<text x="380" y="474" font-family="'Bebas Neue',sans-serif" font-size="${(9 * sizeFactor).toFixed(2)}" fill="${brandColor}" opacity="${(brandOpacity * 0.33).toFixed(2)}" text-anchor="end" letter-spacing="${(4 * trackingFactor).toFixed(2)}">${brandText}</text>`;
    } else if (style === "drake") {
      brand = `<text x="385" y="418" font-family="'Bebas Neue',sans-serif" font-size="${(9 * sizeFactor).toFixed(2)}" fill="${brandColor}" opacity="${(brandOpacity * 0.3).toFixed(2)}" text-anchor="end" letter-spacing="${(3 * trackingFactor).toFixed(2)}">${brandText}</text>`;
    }
  }

  const fragments: Record<string, string> = {
    bg: layerVisible("bg") ? bg : "",
    frame: layerVisible("frame") ? frame : "",
    geometry: layerVisible("geometry") ? geometry : "",
    brand: layerVisible("brand") ? brand : "",
    meta: layerVisible("meta") ? meta : "",
  };

  return state.layers.map((layer) => fragments[layer.id] || "").join("");
}
