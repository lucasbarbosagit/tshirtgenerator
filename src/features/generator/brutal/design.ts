import { type Offset } from "../types";
import { IMAGE_IDS, type ImageId } from "./imagery";
import { TREATMENTS, type Treatment } from "./tone";
import { BRUTAL_FONTS, type BrutalFont } from "./type";

export const COMPOSITIONS = [
  { id: "monolito", label: "Monólito" },
  { id: "poster", label: "Pôster" },
  { id: "grade", label: "Grade" },
  { id: "eco", label: "Eco" },
  { id: "torre", label: "Vertical" },
  { id: "alerta", label: "Alerta" },
] as const;
export type CompositionId = (typeof COMPOSITIONS)[number]["id"];

export interface Palette {
  id: string;
  label: string;
  /** Tinta clara principal. */
  light: string;
  /** Cor de destaque. */
  accent: string;
  /** Tinta escura usada sobre os blocos de cor. */
  dark: string;
}

export const PALETTES: Palette[] = [
  { id: "laranja", label: "Laranja", light: "#f2eee3", accent: "#ff5a1f", dark: "#0b0b0b" },
  { id: "acido", label: "Ácido", light: "#f1f1ea", accent: "#d7ff1e", dark: "#0b0b0b" },
  { id: "vermelho", label: "Vermelho", light: "#f3ede2", accent: "#f0281e", dark: "#0b0b0b" },
  { id: "violeta", label: "Violeta", light: "#efedf7", accent: "#9a6bff", dark: "#0b0b0b" },
  { id: "ciano", label: "Ciano", light: "#eef4f3", accent: "#25d6e8", dark: "#0b0b0b" },
  { id: "mono", label: "Osso", light: "#f2eee3", accent: "#f2eee3", dark: "#0b0b0b" },
];

export const PIN_KEYS = [
  "text",
  "composition",
  "image",
  "palette",
  "font",
  "treatment",
] as const;
export type PinKey = (typeof PIN_KEYS)[number];

export interface BrutalDesign {
  title: string;
  phrase: string;
  /** Texto corrido pequeno. */
  note: string;
  /** Selo curto, usado perto do numero da peca. */
  seal: string;
  /** Legendas dos tres icones da composicao Alerta. */
  labels: string[];
  composition: CompositionId;
  image: ImageId;
  /** Foto enviada; quando existe, substitui a imagem do gerador. */
  photoId: string | null;
  imageZoom: number;
  imageX: number;
  imageY: number;
  treatment: Treatment;
  palette: string;
  font: BrutalFont;
  /** Desgaste da estampa, de 0 a 3. */
  wear: number;
  /** Escolhas que "Gerar novo" nao pode trocar. */
  pinned: PinKey[];
  offsets: Partial<Record<CompositionId, Partial<Record<string, Offset>>>>;
}

// Frases curtas para a arte ja nascer com sentido antes de a pessoa escrever.
const COPY: { title: string; phrase: string; images: ImageId[] }[] = [
  { title: "Concreto", phrase: "Forma bruta, ideia firme", images: ["tower"] },
  { title: "Caos urbano", phrase: "A cidade nunca pede licença", images: ["tower", "eye"] },
  { title: "Sem freio", phrase: "Quem para, fica", images: ["skull", "chain"] },
  { title: "Último andar", phrase: "Suba até faltar o ar", images: ["tower", "peaks"] },
  { title: "Olho vivo", phrase: "Veja o que ninguém mostra", images: ["eye"] },
  { title: "Nada escapa", phrase: "Atenção é resistência", images: ["eye"] },
  { title: "Osso duro", phrase: "Difícil de quebrar desde sempre", images: ["skull"] },
  { title: "Vida longa", phrase: "O resto é barulho", images: ["skull", "flower"] },
  { title: "Flor de aço", phrase: "Delicada só na aparência", images: ["flower"] },
  { title: "Raiz forte", phrase: "Cresce onde ninguém plantou", images: ["flower"] },
  { title: "Elo", phrase: "Juntos ninguém rompe", images: ["chain"] },
  { title: "Quebra tudo", phrase: "Corrente nenhuma segura", images: ["chain", "skull"] },
  { title: "Noite alta", phrase: "O topo é silencioso", images: ["peaks"] },
  { title: "Vai sozinho", phrase: "O caminho aparece andando", images: ["peaks"] },
  { title: "Ruído", phrase: "Aumente até incomodar", images: ["eye", "skull"] },
];

function createRandom(seed: number) {
  let state = (seed * 2654435761) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DEFAULT_TEXTS = {
  note: "Estrutura exposta. Sem acabamento, sem desculpa. O que sustenta também aparece.",
  seal: "Arte numerada",
  labels: ["Atenção", "Mundo", "Adiante"],
};

export const TEXT_LIMITS = {
  title: 28,
  phrase: 60,
  note: 90,
  seal: 16,
  label: 14,
  brand: 14,
};

const LONG_TITLE = 11;

/** Escolhe uma combinacao coerente; a mesma seed da sempre o mesmo resultado. */
export function pickDesign(seed: number, current?: BrutalDesign): BrutalDesign {
  const random = createRandom(seed);
  const pick = <T>(items: readonly T[]) =>
    items[Math.floor(random() * items.length)];
  const pinned = current?.pinned ?? [];
  const keep = (key: PinKey) => current !== undefined && pinned.includes(key);

  // Todos os sorteios acontecem sempre, para fixar um item nao mudar os outros.
  const copy = pick(COPY);
  const composition = pick(COMPOSITIONS).id;
  const matchingImage = pick(copy.images);
  const anyImage = pick(IMAGE_IDS);
  const palette = pick(PALETTES).id;
  const anyFont = pick(BRUTAL_FONTS);
  const treatment = pick([...TREATMENTS, "dots"] as const);

  const title = keep("text") && current ? current.title : copy.title;
  // Fontes largas esmagam titulos longos: ai vale a condensada.
  const font = title.length > LONG_TITLE && random() < 0.7 ? "anton" : anyFont;

  return {
    title,
    phrase: keep("text") && current ? current.phrase : copy.phrase,
    note: current?.note ?? DEFAULT_TEXTS.note,
    seal: current?.seal ?? DEFAULT_TEXTS.seal,
    labels: current?.labels ?? DEFAULT_TEXTS.labels,
    composition: keep("composition") && current ? current.composition : composition,
    image:
      keep("image") && current
        ? current.image
        : keep("text")
          ? anyImage
          : matchingImage,
    photoId: current?.photoId ?? null,
    imageZoom: current?.photoId || keep("image") ? (current?.imageZoom ?? 1) : 1,
    imageX: current?.photoId || keep("image") ? (current?.imageX ?? 0) : 0,
    imageY: current?.photoId || keep("image") ? (current?.imageY ?? 0) : 0,
    treatment: keep("treatment") && current ? current.treatment : treatment,
    palette: keep("palette") && current ? current.palette : palette,
    font: keep("font") && current ? current.font : font,
    wear: current?.wear ?? 1,
    pinned,
    offsets: {},
  };
}
