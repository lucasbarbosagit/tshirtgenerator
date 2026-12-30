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
 * O que o sorteio usa. Vertical e Alerta deixam a figura pequena: so saem
 * para quem pedir. Onze itens, para a
 * composicao nao andar junto com as seis cores nem com as sete figuras.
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
  "monolito",
  "poster",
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
  /** Texto em ingles pede o texto pequeno em ingles tambem. */
  isEnglish?: boolean;
}
const english = (title: string, phrase: string): Copy => ({
  title,
  phrase,
  isEnglish: true,
});

// Textos presos ao que a imagem mostra: fatos, avisos e expressoes que existem.
// Cada figura mistura serio, ingles e um de humor, com o serio na frente.
// O titulo e lido sozinho: nome de lugar que parece outra coisa fica de fora
// ("Dedo de Deus" soava gospel). Evitar frase de efeito: "o caminho aparece andando" nao diz nada a ninguem.
const COPY: Record<BrutalImage, Copy[]> = {
  verus: [
    { title: "Persona", phrase: "Máscara, em latim" },
    { title: "Veni vidi vici", phrase: "Vim, vi e venci" },
    english("Decline and fall", "Rome, 27 BC to 476 AD"),
    { title: "Império", phrase: "Caiu no ano 476" },
    { title: "Museu", phrase: "Fechado às segundas" },
  ],
  goddess: [
    { title: "Ars longa", phrase: "A arte é longa, a vida é breve" },
    english("Masterpiece", "Do not touch the artwork"),
    { title: "Musa", phrase: "Eram nove irmãs" },
    { title: "Mármore", phrase: "Favor não tocar na obra" },
    english("Set in stone", "Carved by hand"),
  ],
  heart: [
    { title: "Coração", phrase: "Do tamanho de um punho fechado" },
    english("Heartbeat", "One hundred thousand a day"),
    { title: "Arritmia", phrase: "Fora do compasso" },
    { title: "Taquicardia", phrase: "Foi só o terceiro café" },
  ],
  hands: [
    { title: "Kyrie eleison", phrase: "Senhor, tende piedade" },
    english("Keep the faith", "2 Timothy 4:7"),
    { title: "Vigília", phrase: "Até o sol nascer" },
    { title: "Amém", phrase: "Assim seja" },
    { title: "Segunda-feira", phrase: "Dai-me paciência" },
  ],
  skull: [
    { title: "Memento mori", phrase: "Lembra que vai morrer" },
    english("Dust to dust", "Ashes to ashes"),
    { title: "Vanitas", phrase: "Tudo é vaidade" },
    { title: "Finados", phrase: "2 de novembro, feriado nacional" },
    english("Dead tired", "Back on Monday"),
  ],
  tower: [
    { title: "Concreto", phrase: "Cimento, areia, brita e água" },
    english("Concrete", "Cement, sand, gravel and water"),
    { title: "13º andar", phrase: "Elevador em manutenção" },
    { title: "Condomínio", phrase: "Silêncio após as 22 horas" },
  ],
  eye: [
    { title: "Plantão", phrase: "Aberto 24 horas" },
    english("Wide awake", "3:47 in the morning"),
    { title: "Vigilância", phrase: "Quem vigia os vigias?" },
    { title: "Insônia", phrase: "3h47 da manhã" },
    english("Open late", "Until the sun comes up"),
    { title: "Sorria", phrase: "Você está sendo filmado" },
  ],
  flower: [
    { title: "Dália", phrase: "Flor nacional do México" },
    english("In bloom", "Late summer to first frost"),
    { title: "Primavera", phrase: "Setembro a dezembro" },
    { title: "Jardim", phrase: "Não pise na grama" },
  ],
  chain: [
    { title: "Corrente", phrase: "Aço de 8 mm" },
    english("Heavy duty", "Hardened steel, 8 mm"),
    { title: "Carga máxima", phrase: "Não ultrapasse 750 kg" },
    english("Unchained", "No lock, no key"),
    { title: "Cadeado", phrase: "A chave ficou do lado de dentro" },
  ],
};

interface Note {
  portuguese: string;
  english: string;
}

// Texto pequeno: um fato sobre a figura, na lingua do titulo.
const NOTES: Record<BrutalImage, Note> = {
  verus: {
    portuguese: "Os romanos pintavam suas estátuas. O branco veio com o tempo.",
    english: "Romans painted their statues. The white came with time.",
  },
  goddess: {
    portuguese: "Em estátua antiga, o nariz costuma ser o primeiro a quebrar.",
    english: "On ancient statues, the nose is usually the first to break.",
  },
  heart: {
    portuguese: "Bate cerca de cem mil vezes por dia.",
    english: "About the size of a closed fist.",
  },
  hands: {
    portuguese: "Albrecht Dürer, 1508. Pincel sobre papel azul.",
    english: "Albrecht Dürer, 1508. Brush on blue paper.",
  },
  chain: {
    portuguese: "Uma corrente é tão forte quanto o elo mais fraco.",
    english: "A chain is only as strong as its weakest link.",
  },
  tower: {
    portuguese: "Concreto aparente, em francês béton brut. Daí vem brutalismo.",
    english: "Raw concrete, béton brut in French. Hence brutalism.",
  },
  skull: {
    portuguese: "O crânio adulto tem 22 ossos. Só a mandíbula se mexe.",
    english: "The adult skull has 22 bones. Only the jaw moves.",
  },
  eye: {
    portuguese: "Uma pessoa pisca umas quinze vezes por minuto.",
    english: "A person blinks about fifteen times a minute.",
  },
  flower: {
    portuguese: "A dália é um buquê: cada pétala de fora é uma flor inteira.",
    english: "A dahlia is a bouquet: each outer petal is a whole flower.",
  },
};

// O computador reclama: a ultima palavra de cada frase sai em letra pesada, e
// uma virgula escolhe outro ponto de quebra (ver `splitVoice`).
const FACE_COPY: Record<FaceId, Copy[]> = {
  tired: [
    { title: "Hoje só amanhã", phrase: "Volto depois do café" },
    english("Running on empty", "Coffee first, questions later"),
    { title: "Cansado e desatualizado", phrase: "Não vou responder, nem tente" },
  ],
  crashed: [
    { title: "O sistema travou", phrase: "Já tentou, desligar e ligar?" },
    english("The system is down", "Have you tried, a nap?"),
    { title: "Não era pra clicar", phrase: "Agora chama o suporte" },
  ],
  asleep: [
    { title: "Em modo de espera", phrase: "Não mexa no mouse" },
    english("Do not disturb", "Back in five minutes"),
    { title: "Só mais cinco minutos", phrase: "Desligando em breve" },
  ],
  sad: [
    { title: "Ficou sem internet", phrase: "Vai ler um livro" },
    english("No connection found", "Try going outside"),
    { title: "Você não salvou", phrase: "Era a versão final" },
  ],
  loading: [
    { title: "Aguarde na linha", phrase: "Sua paciência é importante" },
    english("Almost there, please wait", "Stuck at ninety-nine percent"),
    { title: "Faltam dois minutos", phrase: "Desde as nove da manhã" },
  ],
  error: [
    { title: "Erro inesperado", phrase: "Tente de novo na segunda" },
    english("Something went wrong", "It was working yesterday"),
    { title: "Isso nunca aconteceu", phrase: "Aconteceu ontem também" },
  ],
};
const ALL_COPY = [...Object.values(COPY), ...Object.values(FACE_COPY)].flat();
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

const FACE_NOTE: Note = {
  portuguese: "Lavar do avesso. Secar à sombra. Não passar ferro sobre a estampa.",
  english: "Wash inside out. Dry in the shade. Do not iron on the print.",
};

/** Texto pequeno da figura; so sai em ingles junto de um titulo nosso em ingles. */
export function pickNote(subject: Subjects, title: string) {
  const note = hasFace(subject) ? FACE_NOTE : NOTES[subject.image];
  const isEnglish = ALL_COPY.some((copy) => copy.title === title && copy.isEnglish);
  return isEnglish ? note.english : note.portuguese;
}

/** O quadro da Grade e pequeno: so frase curta sai grande nele. */
const GRID_PHRASE = 15;

/** Texto que combina com a arte; a mesma seed da sempre o mesmo. */
export function pickCopy(subject: Subjects, seed: number) {
  const all =
    subject.screen !== "image" && hasFace(subject)
      ? FACE_COPY[subject.screen]
      : COPY[subject.image];
  const short = all.filter(({ phrase }) => phrase.length <= GRID_PHRASE);
  const options =
    subject.composition === "grade" && short.length > 0 ? short : all;
  const { title, phrase } = options[seed % options.length];
  return { title, phrase, note: pickNote(subject, title) };
}

const NOTE_LIST = [FACE_NOTE, ...Object.values(NOTES)].flatMap((note) => [
  note.portuguese,
  note.english,
]);
const isSuggestedNote = (note: string) => NOTE_LIST.includes(note);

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
  const title = ALL_COPY.some((copy) => copy.title === current.title)
    ? next.title
    : current.title;
  return {
    ...change,
    title,
    phrase: ALL_COPY.some((copy) => copy.phrase === current.phrase)
      ? next.phrase
      : current.phrase,
    note: isSuggestedNote(current.note) ? pickNote(subject, title) : current.note,
  };
}

export const DEFAULT_TEXTS = {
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
  const subject = { composition, screen, photoId, image };
  const copy = pickCopy(subject, seed);
  const title = keep("text") && current ? current.title : copy.title;
  // Fontes largas esmagam titulos longos: ai vale a condensada.
  const fitting = title.length > LONG_TITLE && random() < 0.7 ? "anton" : anyFont;
  const font = composition === "tela" ? COMPUTER_FONT : fitting;

  return {
    title,
    phrase: keep("text") && current ? current.phrase : copy.phrase,
    note: current && !isSuggestedNote(current.note) ? current.note : pickNote(subject, title),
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
