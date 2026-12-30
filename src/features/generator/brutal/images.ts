import { FIGURE_FILES } from "../print/figures";
import {
  getImage,
  getLooseImage,
  IMAGE_IDS,
  type ImageId,
} from "../print/imagery";
import { type ToneMap } from "../print/tone";

// Figuras do neo-brutalism. Fotos e modelos 3D vem de scripts/make-brutal.py;
// caveira, olho e flor o gerador desenha.

interface BrutalFigure {
  id: string;
  label: string;
  file?: string;
  /** Onde fica o interesse, de -1 (topo) a 1 (base), quando o quadro corta. */
  focus?: number;
}

export const BRUTAL_IMAGES = [
  { id: "verus", label: "Estátua", file: "/figures/brutal-verus.webp", focus: 0 },
  { id: "goddess", label: "Deusa", file: "/figures/brutal-goddess.webp", focus: 0 },
  { id: "heart", label: "Coração", file: "/figures/brutal-heart.webp", focus: 0.3 },
  { id: "hands", label: "Mãos", file: FIGURE_FILES.hands, focus: -0.5 },
  { id: "chain", label: "Corrente", file: "/figures/brutal-chain.webp" },
  { id: "tower", label: "Prédio", file: "/figures/brutal-tower.webp", focus: -0.7 },
  { id: "skull", label: "Caveira" },
  { id: "eye", label: "Olho" },
  { id: "flower", label: "Flor" },
] as const satisfies readonly BrutalFigure[];
export type BrutalImage = (typeof BRUTAL_IMAGES)[number]["id"];

/**
 * O que o sorteio usa. O Lucas nao gostou do coracao, da estatua romana nem do
 * predio, e a flor e fraca: so saem para quem pedir. Sete itens, para a figura
 * nao andar junto com as seis cores.
 */
export const IMAGE_ROTATION: readonly BrutalImage[] = [
  "eye",
  "skull",
  "goddess",
  "chain",
  "eye",
  "skull",
  "hands",
];

const getFigure = (id: BrutalImage): BrutalFigure | undefined =>
  BRUTAL_IMAGES.find((figure) => figure.id === id);

export const getImageFile = (id: BrutalImage) => getFigure(id)?.file ?? null;
export const getFocus = (id: BrutalImage) => getFigure(id)?.focus ?? 0;

/** Cortadas por um quadro, as maos viram mancha: so aparecem inteiras. */
export const isWholeOnly = (id: BrutalImage) => id === "hands";

const isDrawn = (id: BrutalImage): id is ImageId =>
  (IMAGE_IDS as readonly string[]).includes(id);

const EMPTY: ToneMap = {
  width: 2,
  height: 2,
  tone: new Float32Array(4),
  alpha: new Float32Array(4),
};

const inked = new WeakMap<ToneMap, ToneMap>();
const fitted = new WeakMap<ToneMap, ToneMap>();

/** Sempre o mesmo objeto por imagem, para a reticula pronta valer de novo. */
function remember(
  cache: WeakMap<ToneMap, ToneMap>,
  map: ToneMap,
  change: Partial<ToneMap>,
) {
  let next = cache.get(map);
  if (!next) {
    next = { ...map, ...change };
    cache.set(map, next);
  }
  return next;
}

/** A imagem que preenche um quadro. O arquivo em cinza sempre vira tinta. */
export const getFramed = (id: BrutalImage, file: ToneMap | null) =>
  isDrawn(id)
    ? getImage(id)
    : file
      ? remember(inked, file, { source: undefined })
      : EMPTY;

/** A figura inteira, solta sobre a arte. */
export const getLoose = (id: BrutalImage, file: ToneMap | null) =>
  remember(fitted, isDrawn(id) ? getLooseImage(id) : getFramed(id, file), {
    fit: "center",
  });

/** Foto da pessoa sem fundo; quem foi cortado embaixo fica apoiado. */
export const fitCutout = (tone: ToneMap, isCutBelow: boolean) =>
  remember(fitted, tone, { fit: isCutBelow ? "bottom" : "center" });
