import { createRandom } from "../random";
import { findPalette } from "../customColor";
import { type ImageId } from "../print/imagery";
import { type Rect, type Treatment } from "../print/tone";
import { type Fabric } from "../shirtColors";
import { type PartEdit } from "../types";
import { STREET_FRAMES, type StreetFrame } from "./frames";

export const STREET_LAYOUTS = [
  { id: "figure", label: "Figura" },
  { id: "stack", label: "Título" },
  { id: "arch", label: "Arco" },
  { id: "emblem", label: "Emblema" },
  { id: "nape", label: "Nuca" },
] as const;
export type StreetLayout = (typeof STREET_LAYOUTS)[number]["id"];

export const STREET_FONTS = [
  { id: "tall", label: "Serifada" },
  { id: "gothic", label: "Gótica" },
  { id: "pirate", label: "Medieval" },
  { id: "germania", label: "Germânica" },
  { id: "engraved", label: "Gravada" },
  { id: "condensed", label: "Estreita" },
  { id: "slab", label: "Cartaz" },
  { id: "heavy", label: "Pesada" },
  { id: "wide", label: "Larga" },
  { id: "grotesk", label: "Limpa" },
  { id: "serif", label: "Clássica" },
] as const;
export type StreetFont = (typeof STREET_FONTS)[number]["id"];

/** Letra da linha que passa por cima do titulo. */
export const STREET_SCRIPTS = [
  { id: "script", label: "Caneta" },
  { id: "brush", label: "Pincel" },
  { id: "lobster", label: "Letreiro" },
] as const;
export type StreetScript = (typeof STREET_SCRIPTS)[number]["id"];

/** Clima das frases sugeridas. */
export const STREET_TONES = [
  { id: "serious", label: "Séria" },
  { id: "faith", label: "Fé" },
  { id: "english", label: "Em inglês" },
  { id: "humor", label: "Engraçada" },
] as const;
export type StreetTone = (typeof STREET_TONES)[number]["id"];

/** Esculturas e gravuras vem de arquivo; os simbolos o gerador ja desenha. */
export const FIGURES = [
  { id: "scribe", label: "Anjo com livro", kind: "statue" },
  { id: "youth", label: "Busto", kind: "statue" },
  { id: "michael", label: "São Miguel", kind: "engraving" },
  { id: "raphael", label: "São Rafael", kind: "engraving" },
  { id: "skull", label: "Caveira", kind: "symbol" },
  { id: "eye", label: "Olho", kind: "symbol" },
  { id: "flower", label: "Flor", kind: "symbol" },
] as const;
export const FIGURE_KINDS = [
  { id: "statue", label: "Estátua" },
  { id: "engraving", label: "Gravura" },
  { id: "symbol", label: "Símbolo" },
] as const;
export type FigureKind = (typeof FIGURE_KINDS)[number]["id"];
export type FigureId = (typeof FIGURES)[number]["id"];

/** As melhores figuras do estilo aparecem mais. */
export const FIGURE_ROTATION: readonly FigureId[] = [
  "scribe",
  "michael",
  "raphael",
  "youth",
  "skull",
  "michael",
  "raphael",
  "scribe",
  "eye",
  "youth",
  "flower",
];

/** Fotos de esculturas em dominio publico (creditos no README) e gravuras. */
const FILES = {
  michael: "/figures/michael.webp",
  raphael: "/figures/raphael.webp",
  youth: "/figures/youth.webp",
  scribe: "/figures/angel-scribe.webp",
};

export const getFigureSource = (
  id: FigureId,
): { file: string } | { image: ImageId } =>
  id === "skull" || id === "eye" || id === "flower"
    ? { image: id }
    : { file: FILES[id] };

/**
 * Partes da gravura que levam a cor da arte (auréola, espada), em uma mascara
 * do mesmo tamanho. Para somar uma gravura: os dois arquivos e uma linha em
 * FIGURES, FILES, ACCENTS e COPY.
 */
const ACCENTS: Partial<Record<FigureId, string>> = {
  michael: "/figures/michael-accent.webp",
  raphael: "/figures/raphael-accent.webp",
};
export const getFigureAccent = (id: FigureId) => ACCENTS[id];

/**
 * Arco desenhado junto com a gravura (scripts/cut-arch.py). So existe o que nao
 * fica atras dela, entao a posicao e em fracoes da figura.
 */
const ARCHES: Partial<
  Record<FigureId, { lines: string; accent: string } & Rect>
> = {
  michael: {
    lines: "/figures/michael-arch.webp",
    accent: "/figures/michael-arch-accent.webp",
    x: 0.0849,
    y: -0.0485,
    w: 0.8324,
    h: 0.7593,
  },
  raphael: {
    lines: "/figures/raphael-arch.webp",
    accent: "/figures/raphael-arch-accent.webp",
    x: 0.1056,
    y: -0.0481,
    w: 0.8122,
    h: 0.8002,
  },
};
export const getFigureArch = (id: FigureId) => ARCHES[id];

export const getFigureKind = (id: FigureId): FigureKind =>
  FIGURES.find((figure) => figure.id === id)?.kind ?? "statue";

export interface StreetInks {
  main: string;
  accent: string;
}

export const STREET_PALETTES: ({ id: string; label: string } & Record<
  Fabric,
  StreetInks
>)[] = [
  { id: "red", label: "Vermelho", dark: { main: "#f2eee3", accent: "#e8301f" }, light: { main: "#17171a", accent: "#c91d17" } },
  { id: "gold", label: "Dourado", dark: { main: "#f2eee3", accent: "#dda83c" }, light: { main: "#17171a", accent: "#ad7a16" } },
  { id: "blue", label: "Azul", dark: { main: "#f2eee3", accent: "#6188ff" }, light: { main: "#17171a", accent: "#1c45cf" } },
  { id: "green", label: "Verde", dark: { main: "#f2eee3", accent: "#45b873" }, light: { main: "#17171a", accent: "#106b39" } },
  { id: "pink", label: "Rosa", dark: { main: "#f2eee3", accent: "#ff93c8" }, light: { main: "#17171a", accent: "#db3485" } },
  { id: "mono", label: "Uma cor", dark: { main: "#f2eee3", accent: "#f2eee3" }, light: { main: "#17171a", accent: "#17171a" } },
];

export const getStreetPalette = (id: string) =>
  findPalette(STREET_PALETTES, id, (accent) => ({
    id: accent,
    label: "Outra cor",
    dark: { ...STREET_PALETTES[0].dark, accent },
    light: { ...STREET_PALETTES[0].light, accent },
  }));

export const STREET_PIN_KEYS = [
  "text",
  "layout",
  "figure",
  "font",
  "palette",
  "frame",
] as const;
export type StreetPinKey = (typeof STREET_PIN_KEYS)[number];

export const STREET_TEXT_LIMITS = { hook: 32, cursive: 28, passage: 120 };

export interface StreetTexts {
  hook: string;
  /** Letra cursiva por cima do titulo. */
  cursive: string;
  passage: string;
}

export interface StreetDesign extends StreetTexts {
  layout: StreetLayout;
  figure: FigureId;
  photoId: string | null;
  /** Como a figura e impressa. */
  treatment: Treatment;
  tone: StreetTone;
  font: StreetFont;
  script: StreetScript;
  /** Moldura da composicao Emblema. */
  frame: StreetFrame;
  palette: string;
  wear: number;
  pinned: StreetPinKey[];
  offsets: Partial<Record<StreetLayout, Partial<Record<string, PartEdit>>>>;
}

const copy = (hook: string, cursive: string, passage: string): StreetTexts => ({
  hook,
  cursive,
  passage,
});

// Sempre ligadas a figura que aparece junto. As serias citam fontes reais:
// quem le a camiseta pode procurar e achar.
const COPY: Record<StreetTone, Record<FigureId, StreetTexts[]>> = {
  serious: {
    youth: [
      copy("Veni vidi vici", "vim, vi e venci", "Júlio César, depois da batalha de Zela. 47 a.C."),
      copy("Ars longa", "vita brevis", "A arte é longa, a vida é breve. Hipócrates, Aforismos, I"),
      copy("Conhece-te", "a ti mesmo", "Inscrição na entrada do templo de Apolo, em Delfos."),
    ],
    michael: [
      copy("Quis ut Deus", "Quem como Deus?", "São Miguel Arcanjo"),
      copy("Arcanjo Miguel", "Príncipe da milícia", "Quis ut Deus"),
    ],
    raphael: [
      copy("Medicina Dei", "Deus cura", "São Rafael Arcanjo"),
      copy("Arcanjo Rafael", "Guia dos viajantes", "Medicina Dei"),
    ],
    scribe: [
      copy("Verba volant", "scripta manent", "As palavras voam, o que se escreve fica. Provérbio latino."),
      copy("Todo anjo", "é terrível", "Ein jeder Engel ist schrecklich. Rilke, Elegias de Duíno, I. 1923"),
      copy("Ora et labora", "reza e trabalha", "Lema ligado à ordem de São Bento."),
    ],
    skull: [
      copy("Memento mori", "lembra da morte", "Tu fui, ego eris. Eu fui você, você será eu. Epitáfio romano."),
      copy("Tempus fugit", "o tempo foge", "Fugit inreparabile tempus. Virgílio, Geórgicas, III"),
    ],
    eye: [
      copy("Olho por olho", "dente por dente", "Código de Hamurabi, lei 196. Babilônia, século XVIII a.C."),
      copy("Quem vigia", "os vigias?", "Quis custodiet ipsos custodes? Juvenal, Sátiras, VI"),
    ],
    flower: [
      copy("Carpe diem", "colhe o dia", "E confia o mínimo possível no amanhã. Horácio, Odes, I, 11"),
      copy("Amor fati", "ama o teu destino", "Friedrich Nietzsche, A Gaia Ciência, 276. 1882"),
    ],
  },
  faith: {
    youth: [
      copy("Sobre a rocha", "e não caiu", "E não caiu, porque estava edificada sobre a rocha. Mateus 7:25"),
      copy("Coração novo", "não de pedra", "Tirarei o coração de pedra e vos darei um coração de carne. Ezequiel 36:26"),
      copy("Nada me faltará", "Salmo 23", "O Senhor é o meu pastor; nada me faltará. Salmos 23:1"),
    ],
    michael: [
      copy("São Miguel", "Defendei-nos no combate", "Rogai por nós"),
      copy("Batalha no céu", "Miguel e os seus anjos", "Apocalipse 12:7"),
      copy("Não temerás", "Guardado pelos anjos", "Salmo 91"),
    ],
    raphael: [
      copy("São Rafael", "Guiai o nosso caminho", "Rogai por nós"),
      copy("Deus cura", "Um dos sete anjos", "Tobias 12:15"),
      copy("Boa viagem", "Um anjo vai contigo", "Tobias 5"),
    ],
    scribe: [
      copy("Está escrito", "Mateus 4:4", "Nem só de pão viverá o homem, mas de toda a palavra que sai da boca de Deus."),
      copy("No princípio", "era o Verbo", "E o Verbo estava com Deus, e o Verbo era Deus. João 1:1"),
      copy("Não temais", "Lucas 2:10", "E o anjo lhes disse: Não temais, porque eis aqui vos trago novas de grande alegria."),
    ],
    skull: [
      copy("Do pó ao pó", "Gênesis 3:19", "Porquanto és pó, e em pó te tornarás."),
      copy("Não temerei", "mal algum", "Ainda que eu andasse pelo vale da sombra da morte. Salmos 23:4"),
    ],
    eye: [
      copy("Deus vê", "o coração", "O homem vê o que está diante dos olhos, porém o Senhor olha para o coração. 1 Samuel 16:7"),
      copy("Em todo lugar", "Provérbios 15:3", "Os olhos do Senhor estão em todo lugar, contemplando os maus e os bons."),
    ],
    flower: [
      copy("Lírios do campo", "Mateus 6:28", "Olhai para os lírios do campo, como eles crescem; não trabalham nem fiam."),
      copy("Para sempre", "Isaías 40:8", "Seca-se a erva, e cai a flor, porém a palavra de nosso Deus subsiste eternamente."),
    ],
  },
  english: {
    youth: [
      copy("Rome wasn’t", "built in a day", "Rome was not built in one day. John Heywood, Proverbs, 1546"),
      copy("Fortune", "favors the bold", "Audentes fortuna iuvat. Virgil, Aeneid, Book X"),
      copy("Set in stone", "since day one", "Carved by hand. No undo."),
    ],
    michael: [
      copy("Archangel Michael", "Defend us in battle", "Pray for us"),
      copy("War in heaven", "Michael and his angels", "Revelation 12:7"),
    ],
    raphael: [
      copy("Archangel Raphael", "Healer and guide", "God heals"),
      copy("God heals", "One of the seven", "Tobit 12:15"),
    ],
    scribe: [
      copy("Paradise lost", "Book I", "Better to reign in Hell, than serve in Heaven. John Milton, 1667"),
      copy("Better angels", "of our nature", "Abraham Lincoln, first inaugural address. 1861"),
      copy("The pen", "is mightier", "The pen is mightier than the sword. Edward Bulwer-Lytton, 1839"),
    ],
    skull: [
      copy("Memento mori", "remember to live", "As you are now, so once was I. As I am now, so you must be."),
      copy("Dead men", "tell no tales", "Old sailors’ proverb."),
    ],
    eye: [
      copy("Eye for an eye", "tooth for a tooth", "Code of Hammurabi, law 196. Babylon, 18th century B.C."),
      copy("Seeing", "is believing", "But feeling is the truth. Thomas Fuller, 1732"),
    ],
    flower: [
      copy("Rosebuds", "while ye may", "Gather ye rosebuds while ye may, Old Time is still a-flying. Robert Herrick, 1648"),
      copy("Late bloomer", "right on time", "Planted in spring. Flowers from midsummer to first frost."),
    ],
  },
  humor: {
    youth: [
      copy("Pedra dura", "tanto bate", "Água mole em pedra dura, tanto bate até que fura."),
      copy("Cara de pau", "mas de mármore", "Mármore branco, século II. Continua devendo."),
    ],
    michael: [
      copy("Hoje não", "Satanás", "Tente de novo amanhã"),
      copy("Sai de baixo", "que ele tá armado", "Plantão 24 horas"),
    ],
    raphael: [
      copy("Pesca milagrosa", "O peixe era deste tamanho", "Testemunha: um anjo"),
      copy("Santo remédio", "Tomar com fé", "Agite antes de usar"),
    ],
    scribe: [
      copy("Tá anotado", "tudo", "Dia, hora e quem estava junto."),
      copy("Li e concordo", "não li", "Termos de uso, página 1 de 340."),
    ],
    skull: [
      copy("Aqui jaz", "a segunda-feira", "Faleceu às 18h, no ônibus, a caminho de casa."),
      copy("Osso duro", "de roer", "Vem de família."),
    ],
    eye: [
      copy("Olho gordo", "aqui não", "Arruda, sal grosso e pimenta na porta."),
      copy("Olho vivo", "e faro fino", "Quem avisa amigo é."),
    ],
    flower: [
      copy("Flor do asfalto", "nasceu sozinha", "Rachou a calçada da Rua Sete e ficou."),
      copy("Bem me quer", "mal me quer", "Resultado sujeito a nova contagem."),
    ],
  },
};
const ALL_COPY = Object.values(COPY).flatMap((tone) => Object.values(tone).flat());

export function pickStreetCopy(figure: FigureId, tone: StreetTone, seed: number) {
  const options = COPY[tone][figure];
  return options[seed % options.length];
}

const sameTexts = (a: StreetTexts, b: StreetTexts) =>
  a.hook === b.hook && a.cursive === b.cursive && a.passage === b.passage;

/** Troca a figura; o texto acompanha enquanto for uma sugestao nossa. */
export function followFigure(design: StreetDesign, figure: FigureId, seed: number) {
  const isOurs = ALL_COPY.some((item) => sameTexts(item, design));
  return {
    figure,
    photoId: null,
    ...(isOurs ? pickStreetCopy(figure, design.tone, seed) : {}),
  };
}

/** Sugestao no tom pedido; repetir o mesmo tom traz a seguinte. */
export function suggestTexts(design: StreetDesign, tone: StreetTone) {
  const shown = COPY[tone][design.figure].findIndex((item) =>
    sameTexts(item, design),
  );
  return { tone, ...pickStreetCopy(design.figure, tone, shown + 1) };
}

/** Titulo escrito pela pessoa: o resto da sugestao antiga sai junto. */
export function replaceHook(current: StreetTexts, hook: string): StreetTexts {
  // "Memento mori" existe em dois tons: vale o que combina com o resto.
  const old =
    ALL_COPY.find((item) => sameTexts(item, current)) ??
    ALL_COPY.find((item) => item.hook === current.hook);
  const drop = (key: "cursive" | "passage") =>
    old && old[key] === current[key] ? "" : current[key];
  return { hook, cursive: drop("cursive"), passage: drop("passage") };
}

export const hasFigure = (layout: StreetLayout) =>
  layout === "figure" || layout === "arch" || layout === "emblem";

/** Composicoes que ficam boas com esse titulo e essa figura. */
export function getFittingStreetLayouts(
  hook: string,
  figure: FigureId,
): StreetLayout[] {
  const text = hook.trim();
  // A gravura e a estrela da arte: so onde ela sai grande e com moldura.
  if (getFigureKind(figure) === "engraving") return ["emblem"];
  return [
    "figure",
    ...(/\s/.test(text) ? (["stack"] as const) : []),
    ...(text.length <= 16 ? (["arch", "emblem"] as const) : []),
    "nape",
  ];
}

interface Fitting {
  frames: readonly StreetFrame[];
  fonts: readonly StreetFont[];
  palettes: readonly string[];
}

const ANY_FITTING: Fitting = {
  frames: STREET_FRAMES.map(({ id }) => id),
  fonts: ["tall", "tall", "gothic"],
  palettes: STREET_PALETTES.map(({ id }) => id),
};

/** Gravura pede letra pesada de epoca, cor sobria e o arco dela. */
const ENGRAVING_FITTING: Fitting = {
  frames: ["gothic", "gothic", "gothic", "rays"],
  fonts: ["pirate", "pirate", "germania", "engraved"],
  palettes: ["gold", "gold", "red", "mono"],
};

/** O que o sorteio pode usar com essa figura; quem repete sai mais. */
export const getFitting = (figure: FigureId): Fitting =>
  getFigureKind(figure) === "engraving" ? ENGRAVING_FITTING : ANY_FITTING;

export function pickStreetDesign(
  seed: number,
  current?: StreetDesign,
): StreetDesign {
  const random = createRandom(seed + 61);
  // Todos os sorteios acontecem sempre, para fixar um item nao mudar os outros.
  const rolls = Array.from({ length: 6 }, () => random());
  const pick = <T>(items: readonly T[], roll: number) =>
    items[Math.floor(roll * items.length)];
  const keep = (key: StreetPinKey) => current?.pinned.includes(key) ?? false;

  const figure =
    current && keep("figure") ? current.figure : pick(FIGURE_ROTATION, rolls[0]);
  const tone = current?.tone ?? "serious";
  const texts =
    current && keep("text")
      ? current
      : pickStreetCopy(figure, tone, Math.floor(rolls[1] * 1000));
  const fitting = getFitting(figure);
  // A composicao da nuca nao tem figura: sai menos.
  const layouts = getFittingStreetLayouts(texts.hook, figure);
  return {
    hook: texts.hook,
    cursive: texts.cursive,
    passage: texts.passage,
    tone,
    figure,
    photoId: current?.photoId ?? null,
    treatment: current?.treatment ?? "dots",
    layout:
      current && keep("layout")
        ? current.layout
        : pick(layouts[0] === "figure" ? (["figure", ...layouts] as const) : layouts, rolls[2]),
    font:
      current && keep("font")
        ? current.font
        : pick(fitting.fonts, rolls[3]),
    script: current?.script ?? "script",
    frame:
      current && keep("frame") ? current.frame : pick(fitting.frames, rolls[5]),
    palette:
      current && keep("palette")
        ? current.palette
        : pick(fitting.palettes, rolls[4]),
    wear: current?.wear ?? 0,
    pinned: current?.pinned ?? [],
    offsets: {},
  };
}
