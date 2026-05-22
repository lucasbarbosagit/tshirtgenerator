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

export interface GeneratorState {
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
}
