import { type BootDesign } from "./bootleg/design";
import { type BrutalDesign } from "./brutal/design";
import { type EightiesDesign } from "./eighties/design";
import { type MetalDesign } from "./metal/design";
import { type RetroDesign } from "./retro/design";
import { type ShirtColorId, type ShirtFit } from "./shirtColors";
import { type StreetDesign } from "./street/design";
import { type TypoDesign } from "./typo/design";

/** O desenho de cada estilo; trocar de estilo nao perde os outros. */
export interface Designs {
  brutal: BrutalDesign;
  street: StreetDesign;
  typo: TypoDesign;
  metal: MetalDesign;
  retro: RetroDesign;
  eighties: EightiesDesign;
  bootleg: BootDesign;
}

export type StyleId = keyof Designs;
export type Side = "front" | "back";

/** O que vai impresso em um lado da camiseta. */
export type PrintKind = "art" | "logo" | "none";

export interface Offset {
  x: number;
  y: number;
}

export interface SideDesign extends Designs {
  kind: PrintKind;
  style: StyleId;
  seed: number;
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
  shirtColor: ShirtColorId;
  fit: ShirtFit;
}

export interface GalleryEntry {
  id: string;
  state: GeneratorState;
  favorite: boolean;
}
