import { createRandom } from "../random";
import { findPalette } from "../customColor";
import { type PartEdit } from "../types";
import { IMAGE_ROTATION, isWholeOnly, type BrutalImage } from "./images";
import { type IconId } from "../print/icons";
import { SCREENS as DOT_SCREENS, type Treatment } from "../print/tone";
import { type BootPhoto } from "../bootleg/design";
import { SCREENS, type FaceId, type ScreenId } from "./computer";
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

/**
 * O que o sorteio usa. O Lucas prefere Grade, Monolito e Poster, que saem mais;
 * Vertical e Alerta deixam a figura pequena e so saem para quem pedir.
 */
export const COMPOSITION_ROTATION: readonly CompositionId[] = [
  "monolito",
  "grade",
  "poster",
  "tela",
  "monolito",
  "poster",
  "grade",
  "eco",
  "tela",
];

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
  image: BrutalImage;
  /** Cara do computador, ou a imagem dentro da tela dele. */
  screen: ScreenId;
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
const COPY: Record<BrutalImage, Copy[]> = {
  verus: [
    { title: "Persona", phrase: "Máscara, em latim" },
    { title: "Império", phrase: "Caiu no ano 476" },
    { title: "Roma", phrase: "Não foi feita em um dia" },
    { title: "Museu", phrase: "Fechado às segundas" },
  ],
  goddess: [
    { title: "Mármore", phrase: "Favor não tocar na obra" },
    { title: "Musa", phrase: "Eram nove irmãs" },
    { title: "Clássica", phrase: "Acervo permanente" },
  ],
  heart: [
    { title: "Coração", phrase: "Do tamanho de um punho fechado" },
    { title: "Arritmia", phrase: "Fora do compasso" },
    { title: "Taquicardia", phrase: "Acima de 100 por minuto" },
  ],
  hands: [
    { title: "Amém", phrase: "Assim seja" },
    { title: "Vigília", phrase: "Até o sol nascer" },
  ],
  skull: [
    { title: "Memento mori", phrase: "Lembra que vai morrer" },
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
};

// Texto pequeno: um fato sobre a figura.
const NOTES: Record<BrutalImage, string> = {
  verus: "Os romanos pintavam suas estátuas. O branco veio com o tempo.",
  goddess: "Em estátua antiga, o nariz costuma ser o primeiro a quebrar.",
  heart: "Bate cerca de cem mil vezes por dia.",
  hands: "Albrecht Dürer, 1508. Pincel sobre papel azul.",
  chain: "Uma corrente é tão forte quanto o elo mais fraco.",
  tower: "Concreto aparente, em francês béton brut. Daí vem brutalismo.",
  skull: "O crânio adulto tem 22 ossos. Só a mandíbula se mexe.",
  eye: "Uma pessoa pisca umas quinze vezes por minuto.",
  flower: "A dália é um buquê: cada pétala de fora é uma flor inteira.",
};

// O computador reclama: a ultima palavra de cada frase sai em letra pesada, e
// uma virgula escolhe outro ponto de quebra (ver `splitVoice`).
const FACE_COPY: Record<FaceId, Copy[]> = {
  tired: [
    { title: "Cansado e desatualizado", phrase: "Não vou responder, nem tente" },
    { title: "Hoje só amanhã", phrase: "Volto depois do café" },
  ],
  crashed: [
    { title: "O sistema travou", phrase: "Já tentou, desligar e ligar?" },
    { title: "Não era pra clicar", phrase: "Agora chama o suporte" },
  ],
  asleep: [
    { title: "Em modo de espera", phrase: "Não mexa no mouse" },
    { title: "Só mais cinco minutos", phrase: "Desligando em breve" },
  ],
  sad: [
    { title: "Ficou sem internet", phrase: "Vai ler um livro" },
    { title: "Você não salvou", phrase: "Era a versão final" },
  ],
  loading: [
    { title: "Faltam dois minutos", phrase: "Desde as nove da manhã" },
    { title: "Aguarde na linha", phrase: "Sua paciência é importante" },
  ],
  error: [
    { title: "Erro inesperado", phrase: "Tente de novo na segunda" },
    { title: "Isso nunca aconteceu", phrase: "Aconteceu ontem também" },
  ],
};
const FACE_IDS = SCREENS.flatMap(({ id }) => (id === "image" ? [] : [id]));

export const pickFace = (seed: number): FaceId =>
  FACE_IDS[Math.floor(seed / 7) % FACE_IDS.length];

/** O computador fala por si, a nao ser que mostre uma imagem. */
export const hasFace = ({
  composition,
  screen,
  photoId,
}: Pick<BrutalDesign, "composition" | "screen" | "photoId">) =>
  composition === "tela" && screen !== "image" && photoId === null;

type Subjects = Pick<BrutalDesign, "composition" | "screen" | "photoId" | "image">;

/** Texto que combina com a arte; a mesma seed da sempre o mesmo. */
export function pickCopy(
  subject: Subjects,
  seed: number,
): Copy & { note: string } {
  const options =
    subject.screen !== "image" && hasFace(subject)
      ? FACE_COPY[subject.screen]
      : COPY[subject.image];
  return {
    ...options[seed % options.length],
    note: hasFace(subject) ? DEFAULT_TEXTS.note : NOTES[subject.image],
  };
}

const NOTE_LIST = Object.values(NOTES);
const isSuggestedNote = (note: string) =>
  note === DEFAULT_TEXTS.note || NOTE_LIST.includes(note);

/** Parte da frase em letra cursiva e parte em letra pesada. */
export function splitVoice(text: string): [string, string] {
  const comma = text.indexOf(",");
  if (comma > 0 && comma < text.length - 1) {
    return [text.slice(0, comma).trim(), text.slice(comma + 1).trim()];
  }
  const words = text.trim().split(/\s+/);
  // Palavra curta demais nao segura a linha sozinha.
  const count = words.length > 2 && words[words.length - 1].length < 4 ? 2 : 1;
  return [words.slice(0, -count).join(" "), words.slice(-count).join(" ")];
}

/** Troca so os textos que ainda sao sugestao; o que a pessoa escreveu fica. */
export function followArt(
  current: BrutalDesign,
  change: Partial<Subjects>,
  seed: number,
): Partial<BrutalDesign> {
  const subject = { ...current, ...change };
  const isSame =
    hasFace(subject) === hasFace(current) &&
    subject.image === current.image &&
    subject.screen === current.screen;
  if (isSame) return change;
  const next = pickCopy(subject, seed);
  const all = [...Object.values(COPY), ...Object.values(FACE_COPY)].flat();
  return {
    ...change,
    title: all.some((copy) => copy.title === current.title)
      ? next.title
      : current.title,
    phrase: all.some((copy) => copy.phrase === current.phrase)
      ? next.phrase
      : current.phrase,
    note: isSuggestedNote(current.note) ? next.note : current.note,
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
/** Letra larga da a forca que o computador pede. */
const COMPUTER_FONT: BrutalFont = "archivo";

/** A Grade corta a figura em quadros. */
export const isWeakPair = (composition: CompositionId, image: BrutalImage) =>
  composition === "grade" && isWholeOnly(image);

/** Escolhe uma combinacao coerente; a mesma seed da sempre o mesmo resultado. */
export function pickDesign(seed: number, current?: BrutalDesign): BrutalDesign {
  const random = createRandom(seed);
  const pick = <T>(items: readonly T[]) =>
    items[Math.floor(random() * items.length)];
  const pinned = current?.pinned ?? [];
  const keep = (key: PinKey) => current !== undefined && pinned.includes(key);

  // Todos os sorteios acontecem sempre, para fixar um item nao mudar os outros.
  const randomComposition = pick(COMPOSITION_ROTATION);
  const randomImage = pick(IMAGE_ROTATION);
  const palette = pick(PALETTES).id;
  const anyFont = pick(BRUTAL_FONTS);
  const treatment = pick([...DOT_SCREENS, "dots"] as const);

  const wished = keep("image") && current ? current.image : randomImage;
  const drawn =
    keep("composition") && current ? current.composition : randomComposition;
  const photoId = current?.photoId ?? null;
  const isWeak = photoId === null && isWeakPair(drawn, wished);
  // Muda o que a pessoa nao fixou; se fixou os dois, vale a escolha dela.
  const image = isWeak && !keep("image") ? "goddess" : wished;
  const composition =
    isWeak && keep("image") && !keep("composition") ? "eco" : drawn;
  // Quem fixou a imagem quer ve-la na tela tambem.
  const screen = keep("image") && current ? current.screen : pickFace(seed);
  const copy = pickCopy({ composition, screen, photoId, image }, seed);
  const title = keep("text") && current ? current.title : copy.title;
  // Fontes largas esmagam titulos longos: ai vale a condensada.
  const fitting = title.length > LONG_TITLE && random() < 0.7 ? "anton" : anyFont;
  const font = composition === "tela" ? COMPUTER_FONT : fitting;

  return {
    title,
    phrase: keep("text") && current ? current.phrase : copy.phrase,
    note: current && !isSuggestedNote(current.note) ? current.note : copy.note,
    seal: current?.seal ?? DEFAULT_TEXTS.seal,
    labels: current?.labels ?? DEFAULT_TEXTS.labels,
    icons: current?.icons ?? DEFAULT_ICONS,
    composition,
    image,
    screen,
    photoId,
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
