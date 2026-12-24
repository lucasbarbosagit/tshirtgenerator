import { type BootDesign } from "./bootleg/design";
import { type BrutalDesign } from "./brutal/design";

export type StyleId = "brutal" | "bootleg";
export type Side = "front" | "back";

/** O que vai impresso em um lado da camiseta. */
export type PrintKind = "art" | "logo" | "none";

export interface Offset {
  x: number;
  y: number;
}

export interface SideDesign {
  kind: PrintKind;
  style: StyleId;
  seed: number;
  brutal: BrutalDesign;
  bootleg: BootDesign;
  /** Tamanho e posicao da estampa na camiseta. */
  scale: number;
  posX: number;
  posY: number;
}

/** O lado em edicao fica na raiz; o outro aguarda em `other`. */
export interface GeneratorState extends SideDesign {
  designId: string;
  side: Side;
  other: SideDesign;
  brand: string;
  noBrand: boolean;
}

export interface GalleryEntry {
  id: string;
  state: GeneratorState;
  favorite: boolean;
}
