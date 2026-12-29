import { type BlankDesign } from "./blank/design";
import { type BootDesign } from "./bootleg/design";
import { type BrutalDesign } from "./brutal/design";
import { type EightiesDesign } from "./eighties/design";
import { type GlitchDesign } from "./glitch/design";
import { type MetalDesign } from "./metal/design";
import { type Layer } from "./layers/layer";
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
  glitch: GlitchDesign;
  retro: RetroDesign;
  eighties: EightiesDesign;
  bootleg: BootDesign;
  /** Sem arte pronta: so as camadas da pessoa. */
  blank: BlankDesign;
}

export type StyleId = keyof Designs;
export type Side = "front" | "back";

/** O que vai impresso em um lado da camiseta. */
export type PrintKind = "art" | "logo" | "none";

export interface Offset {
  x: number;
  y: number;
}

/** Ajustes da pessoa em uma camada da arte. */
export interface PartEdit extends Offset {
  scale?: number;
  /** Em graus. */
  rotate?: number;
  isHidden?: boolean;
  /** Fora da lista de camadas, mas da para devolver. Vem com `isHidden`. */
  isRemoved?: boolean;
  /** Cor original para a cor escolhida. */
  colors?: Partial<Record<string, string>>;
}

export interface SideDesign extends Designs {
  kind: PrintKind;
  style: StyleId;
  seed: number;
  /** Tamanho e posicao da estampa na camiseta. */
  scale: number;
  posX: number;
  posY: number;
  /** Textos, imagens e icones que a pessoa somou a arte. */
  layers: Layer[];
  /** Ordem das camadas em cada composicao, de tras para frente. */
  orders: Partial<Record<string, string[]>>;
}

/** Tamanho maximo que a estamparia imprime, em cm. */
export interface PrintArea {
  w: number;
  h: number;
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
  /** null: sem limite. */
  printArea: PrintArea | null;
}

export interface GalleryEntry {
  id: string;
  state: GeneratorState;
  favorite: boolean;
}
