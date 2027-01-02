import { type ArtPart } from "../art";
import { type CutoutImage } from "../bootleg/renderBootleg";
import { fitCase, LETTERS } from "../letters";
import { drawText, inkWidth, setText } from "../letters/setText";
import { renderLettering } from "../letterings/renderLettering";
import { fitInSlot, type TitleSlot } from "../letterings/titleSlot";
import { drawIcon, ICONS } from "../print/icons";
import { screenPrint } from "../print/tone";
import { type Fabric } from "../shirtColors";
import {
  type IconLayer,
  type ImageLayer,
  type Layer,
  type LetteringLayer,
  type TextLayer,
} from "./layer";
import { AUTO_INK } from "./inks";

const CENTER = { x: 200, y: 200 };
const f = (value: number) => value.toFixed(1);

const centered = (w: number, h: number) => ({
  x: CENTER.x - w / 2,
  y: CENTER.y - h / 2,
  w,
  h,
});

const TEXT_WIDTH = 330;
const TEXT_CAP = 54;

function renderText(layer: TextLayer, ink: string) {
  const face = LETTERS[layer.font];
  const glyphs: Partial<Record<string, readonly [number, string]>> = face.glyphs;
  const lines = fitCase(layer.text, layer.font)
    .split("\n")
    .map((line) => setText(line.trim(), face, 0));
  const widest = Math.max(...lines.map(inkWidth));
  const scale = Math.min(TEXT_CAP / face.cap, TEXT_WIDTH / widest);
  const cap = face.cap * scale;
  const leading = cap * 1.32;
  const outline = layer.outline
    ? ` stroke="${layer.outline}" stroke-width="${f(cap * 0.16)}" stroke-linejoin="round" paint-order="stroke"`
    : "";
  const paint = `fill="${ink}"${outline}`;

  if (Math.abs(layer.arc) < 4) {
    const box = centered(widest * scale, cap + leading * (lines.length - 1));
    const path = lines
      .map((line, i) =>
        line.glyphs.length === 0
          ? ""
          : drawText(
              line,
              CENTER.x - (inkWidth(line) * scale) / 2,
              box.y + cap + i * leading,
              scale,
            ),
      )
      .join("");
    return { box, markup: `<path d="${path}" ${paint}/>` };
  }

  // Cada letra gira no seu ponto do arco, sem se deformar.
  const angle = (layer.arc / 100) * Math.PI * 1.1;
  const radius = (widest * scale) / angle;
  const half = Math.abs(angle) / 2;
  const sag = Math.abs(radius) * (1 - Math.cos(half));
  const height = sag + cap + leading * (lines.length - 1);
  const span = Math.min(
    Math.abs(radius) * 2 + cap * 2,
    2 * (Math.abs(radius) + cap) * (half > Math.PI / 2 ? 1 : Math.sin(half)),
  );
  const box = centered(span, height);
  const start = box.y + cap + (angle > 0 ? 0 : sag);
  const markup = lines
    .map((line, i) => {
      const baseline = start + i * leading;
      const middle = (line.left + line.right) / 2;
      return line.glyphs
        .map(({ char, path, x }) => {
          const advance = glyphs[char]?.[0] ?? 500;
          const turn = ((x + advance / 2 - middle) * scale) / radius;
          const px = CENTER.x + Math.sin(turn) * radius;
          const py = baseline + radius - Math.cos(turn) * radius;
          return `<path transform="translate(${f(px)},${f(py)}) rotate(${f((turn * 180) / Math.PI)}) scale(${scale.toFixed(4)}) translate(${f(-advance / 2)},0)" d="${path}"/>`;
        })
        .join("");
    })
    .join("");
  const thick = layer.outline
    ? ` stroke="${layer.outline}" stroke-width="${f((cap * 0.16) / scale)}" stroke-linejoin="round" paint-order="stroke"`
    : "";
  return { box, markup: `<g fill="${ink}"${thick}>${markup}</g>` };
}

function renderImage(
  { treatment }: ImageLayer,
  ink: string,
  { image, fabric, draft }: LayerInput,
) {
  if (!image) return { box: centered(200, 200), markup: "" };
  const scale = Math.min(280 / image.width, 280 / image.height);
  const box = centered(image.width * scale, image.height * scale);
  if (treatment === "none") {
    return {
      box,
      markup: `<image href="${image.href}" x="${f(box.x)}" y="${f(box.y)}" width="${f(box.w)}" height="${f(box.h)}"/>`,
    };
  }
  return {
    box,
    markup: screenPrint(image.tone, box, {
      color: ink,
      ink: fabric === "light" ? "dark" : "light",
      treatment,
      pitch: draft ? 4 : 2.4,
    }),
  };
}

const renderIcon = ({ icon }: IconLayer, ink: string) => ({
  box: centered(100, 100),
  markup: drawIcon(icon, CENTER.x, CENTER.y, 50, ink),
});

function renderLetteringLayer(
  { id, preset, lines, accent }: LetteringLayer,
  ink: string,
  slot?: TitleSlot,
) {
  const { w, h, rise = 0, markup } = renderLettering(preset, {
    id,
    lines,
    main: ink,
    accent,
  });
  const full = h + rise;
  const { scale, isUpright, x, y } = slot
    ? fitInSlot(slot, w, full)
    : { scale: 1, isUpright: false, ...centered(w, full) };
  const [wide, high] = [w * scale, full * scale];
  const box = isUpright ? { x, y, w: high, h: wide } : { x, y, w: wide, h: high };
  // De pe, le-se de baixo para cima.
  const turn = isUpright ? `translate(0,${f(wide)}) rotate(-90) ` : "";
  return {
    box,
    markup: `<g transform="translate(${f(x)},${f(y)}) ${turn}scale(${scale.toFixed(4)}) translate(0,${f(rise)})">${markup}</g>`,
  };
}

export function nameLayer(layer: Layer) {
  if (layer.kind === "image") return "Sua imagem";
  if (layer.kind === "icon") return ICONS[layer.icon].label;
  if (layer.kind === "lettering") {
    return layer.lines.filter((line) => line.trim()).join(" ") || "Letreiro vazio";
  }
  return layer.text.trim().split("\n")[0].slice(0, 22) || "Texto vazio";
}

export interface LayerInput {
  image: CutoutImage | undefined;
  fabric: Fabric;
  draft: boolean;
  /** Lugar do titulo do estilo, para o letreiro que entra nele. */
  slot?: TitleSlot;
}

/** Camada da pessoa no mesmo formato das pecas dos estilos. */
export function renderLayer(layer: Layer, input: LayerInput): ArtPart {
  const ink = layer.color ?? AUTO_INK[input.slot?.fabric ?? input.fabric];
  const { box, markup } =
    layer.kind === "text"
      ? renderText(layer, ink)
      : layer.kind === "image"
        ? renderImage(layer, ink, input)
        : layer.kind === "lettering"
          ? renderLetteringLayer(layer, ink, input.slot)
          : renderIcon(layer, ink);
  return { id: layer.id, label: nameLayer(layer), ...box, markup };
}
