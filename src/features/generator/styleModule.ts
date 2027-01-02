import { type StyleArt } from "./art";
import { type CutoutImage } from "./bootleg/renderBootleg";
import { type BootPhoto } from "./bootleg/design";
import { type Theme, type TitleFont } from "./letters/titleFonts";
import { type ToneMap } from "./print/tone";
import { type BrutalImage } from "./brutal/images";
import { type Raw } from "./revive";
import { type Fabric, type ShirtColorId, type ShirtFit } from "./shirtColors";
import { type PartEdit } from "./types";
import { type Vocabulary } from "./vocabulary";

/** O que todo desenho salvo tem, seja qual for o estilo. */
export interface StyleDesign {
  palette: string;
  /** Escolhas que "Gerar novo" nao pode trocar. */
  pinned: string[];
  /** Pecas arrastadas, em cada composicao. */
  offsets: Partial<Record<string, Partial<Record<string, PartEdit>>>>;
}

/** O que a arte mostra: a figura, a cena ou, sem desenho, a composicao. */
export interface Subject {
  name: "Figura" | "Cena" | "Composição";
  id: string;
  label: string;
}

interface Choice {
  id: string;
  label: string;
}

/** Campo de texto que a pessoa pode editar. */
export interface FieldSpec {
  label: string;
  limit: number;
  /** Escolha de um icone, em vez de texto. */
  isIcon?: boolean;
  /** Texto corrido, com essa altura. */
  rows?: number;
  /** Aparece como foi digitado, sem virar maiuscula. */
  isSentence?: boolean;
  /** Depois de escrito, "Gerar novo" nao troca mais o texto. */
  pinsText?: boolean;
}

export interface RenderInput {
  seed: number;
  /** Assinatura; vazia quando a pessoa escolhe "sem marca". */
  brand: string;
  photo: ToneMap | null;
  cutouts: CutoutImage[];
  fabric: Fabric;
  /** Versao leve para miniaturas. */
  draft?: boolean;
}

/** O que o estilo entendeu do pedido escrito. */
export interface Reading<D> {
  choices: Partial<D>;
  pins: string[];
  /** Nomes do que foi entendido, para mostrar a pessoa. */
  labels: (string | false | null | undefined)[];
  notes?: string[];
  /** false: vale avisar se o pedido cita um desenho que nao existe. */
  isSubjectKnown: boolean;
}

export interface Wish<D> {
  title: string | null;
  phrase: string | null;
  color: string | null;
  choices: Partial<D>;
  pins: string[];
}

export interface ComposeTools {
  seed: number;
  /** Posicao no rodizio, para as opcoes nao se repetirem. */
  turn: number;
  at: <T>(items: readonly T[]) => T;
  /** Tira as cores que somem no tecido pedido. */
  standOut: <T extends { id: string }>(items: readonly T[]) => T[];
}

export const asSubject = (
  name: Subject["name"],
  items: readonly Choice[],
  id: string,
): Subject => ({
  name,
  id,
  label: items.find((item) => item.id === id)?.label ?? "",
});

/**
 * Tudo que o gerador precisa saber de um estilo. Para criar um novo: uma pasta
 * com `style.ts` neste formato, uma linha em STYLES e em STYLE_GROUPS, o tipo em `types.ts`
 * e o painel em `EditorPanel.tsx`. O compilador aponta o que faltar.
 */
export interface StyleModule<D extends StyleDesign> {
  /** Nome nos botoes. */
  label: string;
  /** Nome na resposta ao pedido escrito. */
  fullName: string;
  /** Vem antes da composicao no nome da arte. */
  artPrefix: string;
  layouts: readonly Choice[];
  getLayout: (design: D) => string;
  getSubject: (design: D) => Subject;
  palettes: readonly Choice[];
  pinKeys: readonly string[];
  fields: Record<string, FieldSpec>;

  /** Brilhos translucidos, que a impressao precisa em pontos solidos. */
  hasGlow?: boolean;

  /** Sorteia o visual; o que esta fixado e o que a pessoa escreveu ficam. */
  pick: (seed: number, current?: D) => D;
  /** Ajustes que voltam ao padrao em "Voltar ao visual da seed". */
  defaults: Partial<D>;
  revive: (raw: Raw, base: D) => D;
  /** Texto digitado, quando mexe em mais de um campo. */
  write?: (design: D, field: string, value: string) => Partial<D> | null;

  /** Letra do titulo e assunto da arte, para avisar quando nao combinam. */
  getTitle?: (design: D) => { font: TitleFont; theme: Theme };

  getPhotoId: (design: D) => string | null;
  /** Peca com o titulo da arte; o campo do texto tem o mesmo nome. */
  titlePart?: string;
  /** Poe a foto da pessoa no lugar da figura; null se a composicao nao tem figura. */
  withPhoto?: (design: D, photoId: string | null) => Partial<D> | null;
  /** Fotos sem fundo; null quando a arte nao usa nenhuma. */
  getCutouts?: (design: D) => BootPhoto[] | null;
  render: (design: D, input: RenderInput) => StyleArt;
  /** Cores do logo pequeno do peito. */
  getLogoInks: (design: D, fabric: Fabric) => { text: string; accent: string };

  prompt: {
    colors: Vocabulary;
    /** Palavras que o estilo conhece. */
    words: readonly Vocabulary[];
    /** Campos que recebem o primeiro e o segundo texto do pedido. */
    titleField: string;
    phraseField: string;
    read: (
      text: string,
      context: { image: BrutalImage | null; title: string | null; phrase: string | null },
    ) => Reading<D>;
    compose: (base: D, wish: Wish<D>, tools: ComposeTools) => D;
    /** Camisetas que se revezam quando o pedido nao cita uma. */
    shirts?: readonly (readonly [ShirtFit, ShirtColorId])[];
    placement?: "back";
  };
}
