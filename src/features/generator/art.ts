/** Peca da arte que pode ser arrastada ou ter o texto editado. */
export interface ArtPart {
  id: string;
  label: string;
  /** Textos editados com um clique na peca; os nomes estao em `fields` do estilo. */
  fields?: string[];
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface StyleArt {
  markup: string;
  parts: ArtPart[];
}
