import { createRandom } from "../random";
import { findPalette } from "../customColor";
import { type PartEdit } from "../types";
import { IMAGE_IDS, type ImageId } from "../print/imagery";
import { type IconId } from "../print/icons";
import { SCREENS, type Treatment } from "../print/tone";
import { type BootPhoto } from "../bootleg/design";
import { BRUTAL_FONTS, type BrutalFont } from "./type";

export const COMPOSITIONS = [
  { id: "monolito", label: "Monólito" },
  { id: "poster", label: "Pôster" },
  { id: "grade", label: "Grade" },
  { id: "tela", label: "Computador" },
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

export const getPalette = (id: string) =>
  findPalette(PALETTES, id, (accent) => ({
    ...PALETTES[0],
    id: accent,
    label: "Outra cor",
    accent,
  }));

/** Fundo da foto enviada: "auto" tira so onde a composicao pede. */
export const BACKDROPS = ["auto", "remove", "keep"] as const;
export type Backdrop = (typeof BACKDROPS)[number];

// Nestas, a imagem fica solta por cima de outras pecas ou direto no tecido.
const LOOSE: CompositionId[] = ["eco", "torre", "alerta"];

export const needsCutout = ({ photoId, backdrop, composition }: BrutalDesign) =>
  photoId !== null &&
  (backdrop === "remove" ||
    (backdrop === "auto" && LOOSE.includes(composition)));

/** A foto do design, com o recorte escolhido ou corrigido a mao. */
export const getCutPhoto = ({
  photoId,
  subject,
  photoEdit,
}: BrutalDesign): BootPhoto | null =>
  photoId === null
    ? null
    : { id: photoId, mode: subject, ...(photoEdit ? { edit: photoEdit } : {}) };

export const PIN_KEYS = [
  "text",
  "composition",
  "image",
  "palette",
  "font",
  "treatment",
] as const;
export type PinKey = (typeof PIN_KEYS)[number];

export const SUBJECTS = ["auto", "person", "object"] as const;
export type Subject = (typeof SUBJECTS)[number];

export interface BrutalDesign {
  title: string;
  phrase: string;
  /** Texto corrido pequeno. */
  note: string;
  /** Selo curto, usado perto do numero da peca. */
  seal: string;
  /** Legendas dos tres icones da composicao Alerta. */
  labels: string[];
  /** Icones da arte, na ordem em que aparecem. */
  icons: (IconId | "none")[];
  composition: CompositionId;
  image: ImageId;
  /** Foto enviada; quando existe, substitui a imagem do gerador. */
  photoId: string | null;
  backdrop: Backdrop;
  /** O que procurar na foto ao tirar o fundo. */
  subject: Subject;
  /** Recorte corrigido com o pincel. */
  photoEdit: string | null;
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
  offsets: Partial<Record<CompositionId, Partial<Record<string, PartEdit>>>>;
}

interface Copy {
  title: string;
  phrase: string;
}

// Textos presos ao que a imagem mostra: fatos, avisos e expressoes que existem.
// O titulo e lido sozinho: nome de lugar que parece outra coisa fica de fora
// ("Dedo de Deus" soava gospel). Evitar frase de efeito: "o caminho aparece andando" nao diz nada a ninguem.
const COPY: Record<ImageId, Copy[]> = {
  skull: [
    { title: "Memento mori", phrase: "Lembra que vai morrer" },
    { title: "206 ossos", phrase: "Conferidos um por um" },
    { title: "Finados", phrase: "2 de novembro, feriado nacional" },
    { title: "Osso", phrase: "Cálcio, fósforo e teimosia" },
  ],
  tower: [
    { title: "Concreto", phrase: "Cimento, areia, brita e água" },
    { title: "13º andar", phrase: "Elevador em manutenção" },
    { title: "Centro", phrase: "Evite o horário de pico" },
    { title: "Condomínio", phrase: "Silêncio após as 22 horas" },
  ],
  eye: [
    { title: "Insônia", phrase: "3h47 da manhã" },
    { title: "Olho gordo", phrase: "Arruda, figa e sal grosso" },
    { title: "Plantão", phrase: "Aberto 24 horas" },
    { title: "Sorria", phrase: "Você está sendo filmado" },
  ],
  flower: [
    { title: "Dália", phrase: "Flor nacional do México" },
    { title: "Primavera", phrase: "Setembro a dezembro" },
    { title: "Jardim", phrase: "Não pise na grama" },
  ],
  chain: [
    { title: "Corrente", phrase: "Aço galvanizado, 8 mm" },
    { title: "Carga máxima", phrase: "Não ultrapasse 750 kg" },
    { title: "Cadeado", phrase: "Perdi a chave em 2009" },
  ],
  peaks: [
    { title: "Serra", phrase: "Neblina e curva nos próximos 8 km" },
    { title: "Pico da Neblina", phrase: "Amazonas, 2.995 m" },
    { title: "Lua cheia", phrase: "A cada 29 dias e meio" },
  ],
};

/** Texto que combina com a imagem; a mesma seed da sempre o mesmo. */
export function pickCopy(image: ImageId, seed: number): Copy {
  const options = COPY[image];
  return options[seed % options.length];
}

/** Troca so os textos que ainda sao sugestao; o que a pessoa escreveu fica. */
export function followImage(
  current: Copy,
  image: ImageId,
  seed: number,
): Copy {
  const next = pickCopy(image, seed);
  const all = Object.values(COPY).flat();
  return {
    title: all.some((copy) => copy.title === current.title)
      ? next.title
      : current.title,
    phrase: all.some((copy) => copy.phrase === current.phrase)
      ? next.phrase
      : current.phrase,
  };
}

export const DEFAULT_TEXTS = {
  note: "Lavar do avesso. Secar à sombra. Não passar ferro sobre a estampa.",
  seal: "Arte numerada",
  labels: ["Cuidado", "Brasil", "Saída"],
};

export const DEFAULT_ICONS: BrutalDesign["icons"] = ["burst", "globe", "arrow"];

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
  const composition = pick(COMPOSITIONS).id;
  const randomImage = pick(IMAGE_IDS);
  const palette = pick(PALETTES).id;
  const anyFont = pick(BRUTAL_FONTS);
  const treatment = pick([...SCREENS, "dots"] as const);

  const image = keep("image") && current ? current.image : randomImage;
  const copy = pickCopy(image, seed);
  const title = keep("text") && current ? current.title : copy.title;
  // Fontes largas esmagam titulos longos: ai vale a condensada.
  const font = title.length > LONG_TITLE && random() < 0.7 ? "anton" : anyFont;

  return {
    title,
    phrase: keep("text") && current ? current.phrase : copy.phrase,
    note: current?.note ?? DEFAULT_TEXTS.note,
    seal: current?.seal ?? DEFAULT_TEXTS.seal,
    labels: current?.labels ?? DEFAULT_TEXTS.labels,
    icons: current?.icons ?? DEFAULT_ICONS,
    composition: keep("composition") && current ? current.composition : composition,
    image,
    photoId: current?.photoId ?? null,
    photoEdit: current?.photoEdit ?? null,
    backdrop: current?.backdrop ?? "auto",
    subject: current?.subject ?? "auto",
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
