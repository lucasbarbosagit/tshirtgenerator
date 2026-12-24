import { type BootDesign } from "./bootleg/design";
import { type BrutalDesign } from "./brutal/design";

export type StyleId = "brutal" | "bootleg" | "classic";

export type GeometryType = "merkaba" | "sriy";

export const LAYOUT_NAMES = ["Griffith", "Bebop", "Diagrama", "Drake"] as const;

export type LayoutType = (typeof LAYOUT_NAMES)[number];

export type FontType = "playfair" | "bebas" | "cormorant";
export type PanelBgType = "dark" | "alt" | "light";
export type PresetIntensity = "soft" | "balanced" | "aggressive";
export type LayerId = "bg" | "frame" | "geometry" | "brand" | "meta";

export interface LayerProps {
  backgroundColor?: string;
  backgroundOpacity?: number;
  geometryColor?: string;
  geometryOpacity?: number;
  geometryStrokeScale?: number;
  brandColor?: string;
  brandOpacity?: number;
  brandSize?: number;
  brandTracking?: number;
  strokeColor?: string;
  strokeOpacity?: number;
  frameStrokeScale?: number;
  textColor?: string;
  textOpacity?: number;
  textSize?: number;
  textTracking?: number;
}

export type LayerColorPropKey =
  | "backgroundColor"
  | "geometryColor"
  | "brandColor"
  | "strokeColor"
  | "textColor";

export type LayerNumericPropKey =
  | "backgroundOpacity"
  | "geometryOpacity"
  | "geometryStrokeScale"
  | "brandOpacity"
  | "brandSize"
  | "brandTracking"
  | "strokeOpacity"
  | "frameStrokeScale"
  | "textOpacity"
  | "textSize"
  | "textTracking";

export interface GeneratorLayer {
  id: LayerId;
  label: string;
  visible: boolean;
  locked?: boolean;
  props?: LayerProps;
}

/** Pecas da arte que podem ser arrastadas no modo de edicao. */
export type PartId =
  | "geometry"
  | "brand"
  | "tech"
  | "title"
  | "panels"
  | "bar"
  | "footer"
  | "formula"
  | "infobox"
  | "scene"
  | "labels";

export interface Offset {
  x: number;
  y: number;
}

export interface DesignEdits {
  offsets: Partial<Record<LayoutType, Partial<Record<PartId, Offset>>>>;
  /** Graus somados a rotacao sorteada pela seed. */
  geometryRotation: number;
  /** Multiplicador sobre a escala sorteada pela seed. */
  geometryScale: number;
  /** null = cor sorteada pela seed (Diagrama). */
  accentColor: string | null;
  /** null = paleta sorteada pela seed (Drake). */
  cosmosPalette: number | null;
  drakeTitle: string;
  drakeDesc: string;
}

export interface GeneratorState {
  designId: string;
  style: StyleId;
  brutal: BrutalDesign;
  bootleg: BootDesign;
  seed: number;
  geometry: GeometryType;
  layoutIndex: number;
  brand: string;
  noBrand: boolean;
  titleFont: FontType;
  panelBg: PanelBgType;
  presetIntensity: PresetIntensity;
  scale: number;
  posX: number;
  posY: number;
  detail: number;
  layers: GeneratorLayer[];
  selectedLayerId: LayerId;
  edits: DesignEdits;
}

export interface GalleryEntry {
  id: string;
  state: GeneratorState;
  favorite: boolean;
}
