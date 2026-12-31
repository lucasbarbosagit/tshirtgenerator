import { createRandom } from "../random";
import { findPalette } from "../customColor";
import {
  getFontPool,
  isOffStyle,
  type Theme,
  type TitleFont,
} from "../letters/titleFonts";
import { FIGURE_FILES } from "../print/figures";
import { type ImageId } from "../print/imagery";
import { type Treatment } from "../print/tone";
import { type Fabric } from "../shirtColors";
import { type PartEdit } from "../types";

export const STREET_LAYOUTS = [
  { id: "figure", label: "Figura" },
  { id: "halo", label: "Auréola" },
  { id: "echo", label: "Eco" },
  { id: "portal", label: "Portal" },
  { id: "split", label: "Dividido" },
  { id: "sides", label: "Laterais" },
  { id: "stack", label: "Título" },
  { id: "arch", label: "Arco" },
  { id: "emblem", label: "Emblema" },
  { id: "nape", label: "Nuca" },
] as const;
export type StreetLayout = (typeof STREET_LAYOUTS)[number]["id"];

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
  { id: "uriel", label: "Uriel", kind: "engraving" },
  { id: "roses", label: "Rosas", kind: "color" },
  { id: "peony", label: "Peônia", kind: "color" },
  { id: "moth", label: "Mariposa", kind: "symbol" },
  { id: "hands", label: "Mãos em oração", kind: "symbol" },
  { id: "skull", label: "Caveira", kind: "symbol" },
  { id: "eye", label: "Olho", kind: "symbol" },
  { id: "flower", label: "Flor", kind: "symbol" },
] as const;
export const FIGURE_KINDS = [
  { id: "statue", label: "Estátua" },
  { id: "engraving", label: "Arcanjo" },
  { id: "symbol", label: "Símbolo" },
  { id: "color", label: "Colorida" },
] as const;
export type FigureKind = (typeof FIGURE_KINDS)[number]["id"];
export type FigureId = (typeof FIGURES)[number]["id"];

/**
 * O que o sorteio usa. A peonia e a que o Lucas mais gosta e sai mais. O anjo
 * com livro, o busto e a caveira sao a cara do gotico, e a rosa rende menos que
 * a peonia: so saem para quem pedir.
 */
export const FIGURE_ROTATION: readonly FigureId[] = [
  "peony",
  "michael",
  "hands",
  "peony",
  "uriel",
  "moth",
  "peony",
  "raphael",
  "eye",
  "peony",
  "michael",
  "hands",
];

export const getFigureSource = (
  id: FigureId,
): { file: string } | { image: ImageId } => {
  if (id === "skull" || id === "eye" || id === "flower") return { image: id };
  return { file: FIGURE_FILES[id] };
};

export const getFigureKind = (id: FigureId): FigureKind =>
  FIGURES.find((figure) => figure.id === id)?.kind ?? "statue";

/** Gravura e pintura ja vem prontas: reticula por cima estragaria. */
export const isPrintReady = (id: FigureId) => {
  const kind = getFigureKind(id);
  return kind === "engraving" || kind === "color";
};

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
  font: TitleFont;
  script: StreetScript;
  /** Moldura da composicao Emblema. */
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
    roses: [
      copy("Rosa indica", "Redouté, 1817", "Prancha de Les Roses, com as rosas do jardim da imperatriz Josefina."),
      copy("Toda rosa tem", "o seu espinho", "Rosa chinensis. Trazida da China para a Europa no século XVIII."),
    ],
    hands: [
      copy("Mãos à obra", "Dürer, 1508", "Estudo para um altar que se perdeu em um incêndio. Pincel sobre papel azul."),
      copy("Oremus", "oremos", "O convite à oração na missa em latim."),
    ],
    moth: [
      copy("Átropos", "corta o fio", "Das três Moiras, é a que corta o fio da vida. Deu nome à mariposa-caveira."),
      copy("Noturna", "Acherontia atropos", "A mariposa-caveira solta um guincho quando se assusta. Descrita por Lineu em 1758."),
    ],
    peony: [
      copy("Primavera", "Antonio Vivaldi", "Concerto para violino em mi maior. Publicado em 1725."),
      copy("Rei das flores", "Paeonia suffruticosa", "É como a peônia é chamada na China."),
      copy("Carpe diem", "colhe o dia", "E confia o mínimo possível no amanhã. Horácio, Odes, I, 11"),
      copy("Amor fati", "ama o teu destino", "Friedrich Nietzsche, A Gaia Ciência, 276. 1882"),
    ],
    youth: [
      copy("Veni vidi vici", "vim, vi e venci", "Júlio César, depois da batalha de Zela. 47 a.C."),
      copy("Ars longa", "vita brevis", "A arte é longa, a vida é breve. Hipócrates, Aforismos, I"),
      copy("Conhece-te", "a ti mesmo", "Inscrição na entrada do templo de Apolo, em Delfos."),
    ],
    michael: [
      copy("Miguel", "Quis ut Deus", "Quem como Deus? É o que o nome Miguel quer dizer, em hebraico."),
      copy("Honra", "São Miguel", "Príncipe da milícia celeste. Festa em 29 de setembro."),
    ],
    raphael: [
      copy("Rafael", "Medicina Dei", "Deus cura. É o que o nome Rafael quer dizer, em hebraico."),
      copy("Rafael", "Tobias 5", "O anjo que acompanhou Tobias na estrada. Padroeiro dos viajantes."),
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
    uriel: [
      copy("Uriel", "Fogo de Deus", "Um dos nomes de anjo mais antigos. Em hebraico, luz ou fogo de Deus."),
      copy("Chama", "Uriel", "O anjo que responde às perguntas de Esdras. 2 Esdras 4:1"),
    ],
  },
  faith: {
    roses: [
      copy("Rosa de Sarom", "Cânticos 2:1", "Eu sou a rosa de Sarom, o lírio dos vales."),
      copy("O deserto florescerá", "Isaías 35:1", "E o ermo exultará e florescerá como a rosa."),
    ],
    hands: [
      copy("Pai nosso", "Mateus 6:9", "Pai nosso, que estás nos céus, santificado seja o teu nome."),
      copy("Orai sem cessar", "em tudo dai graças", "1 Tessalonicenses 5:17-18"),
      copy("Buscai", "e encontrareis", "Batei, e abrir-se-vos-á. Mateus 7:7"),
    ],
    moth: [
      copy("Haja luz", "Gênesis 1:3", "E disse Deus: Haja luz; e houve luz."),
      copy("Tesouro no céu", "Mateus 6:20", "Onde nem a traça nem a ferrugem consomem, e onde os ladrões não minam nem roubam."),
    ],
    peony: [
      copy("Tudo tem seu tempo", "Eclesiastes 3:1", "E há tempo para todo o propósito debaixo do céu."),
      copy("Floresceu", "Cânticos 2:12", "Aparecem as flores na terra, o tempo de cantar chega."),
    ],
    youth: [
      copy("Sobre a rocha", "e não caiu", "E não caiu, porque estava edificada sobre a rocha. Mateus 7:25"),
      copy("Coração novo", "não de pedra", "Tirarei o coração de pedra e vos darei um coração de carne. Ezequiel 36:26"),
      copy("Nada me faltará", "Salmo 23", "O Senhor é o meu pastor; nada me faltará. Salmos 23:1"),
    ],
    michael: [
      copy("Guarda", "São Miguel Arcanjo", "Defendei-nos no combate."),
      copy("Salmo 91", "São Miguel Arcanjo", "Porque aos seus anjos dará ordem a teu respeito."),
      copy("Batalha", "Apocalipse 12:7", "Miguel e os seus anjos batalhavam contra o dragão."),
    ],
    raphael: [
      copy("Amparo", "São Rafael Arcanjo", "Guiai o nosso caminho."),
      copy("Deus cura", "Tobias 12:15", "Eu sou Rafael, um dos sete anjos."),
      copy("Boa viagem", "Tobias 5", "Um anjo vai contigo."),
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
    uriel: [
      copy("Luz", "Gênesis 1:3", "E viu Deus que era boa a luz."),
      copy("Fogo", "Salmo 104:4", "Faz dos seus anjos espíritos, dos seus ministros um fogo abrasador."),
    ],
  },
  english: {
    roses: [
      copy("Every rose", "has its thorn", "Rosa chinensis. Engraved after Redouté, Paris, 1817."),
      copy("By any other name", "Romeo and Juliet", "That which we call a rose would smell as sweet. Act II, scene II"),
    ],
    hands: [
      copy("Pray", "without ceasing", "1 Thessalonians 5:17"),
      copy("Say grace", "Dürer, 1508", "Brush and ink on blue paper. Study for an altar lost in a fire."),
    ],
    moth: [
      copy("Nocturnal", "like a moth to a flame", "Acherontia atropos. On the wing from dusk till dawn."),
      copy("Atropos", "cuts the thread", "Of the three Fates, the one who ends the thread of life."),
    ],
    peony: [
      copy("Full bloom", "two weeks a year", "Paeonia suffruticosa. Flowers in late spring."),
      copy("Wild garden", "London, 1870", "After the book by William Robinson."),
    ],
    youth: [
      copy("Rome wasn’t", "built in a day", "Rome was not built in one day. John Heywood, Proverbs, 1546"),
      copy("Fortune", "favors the bold", "Audentes fortuna iuvat. Virgil, Aeneid, Book X"),
      copy("Set in stone", "since day one", "Carved by hand. No undo."),
    ],
    michael: [
      copy("Michael", "Who is like God?", "That is what the name means in Hebrew."),
      copy("Guardian", "Psalm 91:11", "For he shall give his angels charge over thee."),
      copy("Warrior", "Revelation 12:7", "Michael and his angels fought against the dragon."),
      copy("Fight", "1 Timothy 6:12", "Fight the good fight of faith."),
    ],
    raphael: [
      copy("Raphael", "God heals", "That is what the name means in Hebrew."),
      copy("Healer", "Tobit 12:15", "One of the seven holy angels."),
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
    uriel: [
      copy("Uriel", "Fire of God", "That is what the name means in Hebrew."),
      copy("On fire", "Psalm 104:4", "Who maketh his angels spirits; his ministers a flaming fire."),
    ],
  },
  humor: {
    roses: [
      copy("Pedi desculpa", "com flores", "Ainda não sei o que eu fiz."),
      copy("Cuidado, espinho", "antes do café", "Aproxime-se devagar, de preferência com pão."),
    ],
    hands: [
      copy("Vai dar certo", "tomara", "Se não der, a gente diz que era teste."),
      copy("Só mais cinco", "minutinhos", "Oração de quem acorda às seis."),
    ],
    moth: [
      copy("Quem apagou", "a luz?", "Só mais uma volta na lâmpada e eu vou embora."),
      copy("Roupa velha", "foi a traça", "Furo de ventilação, modelo exclusivo."),
    ],
    peony: [
      copy("Flor de pessoa", "quando dorme", "Depois do café, melhora."),
      copy("Não me toque", "pode regar", "Duas vezes por semana, de preferência cedo."),
    ],
    youth: [
      copy("Pedra dura", "tanto bate", "Água mole em pedra dura, tanto bate até que fura."),
      copy("Cara de pau", "mas de mármore", "Mármore branco, século II. Continua devendo."),
    ],
    michael: [
      copy("Plantão", "24 horas", "Sem folga desde o Gênesis."),
      copy("Segurança", "nome na lista?", "Portaria do céu, entrada só com convite."),
      copy("Hoje não", "Satanás", "Tente de novo amanhã."),
    ],
    raphael: [
      copy("Remédio", "tomar com fé", "Agite antes de usar."),
      copy("Pescaria", "era deste tamanho", "Testemunha: um anjo."),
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
      copy("De olho", "no último pedaço", "Ninguém vai comer? Então com licença."),
      copy("Olho vivo", "e faro fino", "Quem avisa amigo é."),
    ],
    flower: [
      copy("Flor do asfalto", "nasceu sozinha", "Rachou a calçada da Rua Sete e ficou."),
      copy("Bem me quer", "mal me quer", "Resultado sujeito a nova contagem."),
    ],
    uriel: [
      copy("Queimou", "o arroz", "Virou as costas um minuto."),
      copy("Fogo alto", "vigiar a panela", "Quem mexeu no fogão?"),
    ],
  },
};
const ALL_COPY = Object.values(COPY).flatMap((tone) => Object.values(tone).flat());

type Setting = Pick<StreetDesign, "layout" | "figure" | "tone">;

/** O arcanjo na Aureola sai so com a palavra; piada precisa da frase inteira. */
const isWordOnly = ({ layout, figure, tone }: Setting) =>
  layout === "halo" && getFigureKind(figure) === "engraving" && tone !== "humor";

const suit = (texts: StreetTexts, setting: Setting): StreetTexts =>
  isWordOnly(setting) ? { ...texts, cursive: "", passage: "" } : texts;

export function pickStreetCopy(setting: Setting, seed: number) {
  const options = COPY[setting.tone][setting.figure];
  return suit(options[seed % options.length], setting);
}

const sameTexts = (a: StreetTexts, b: StreetTexts) =>
  a.hook === b.hook && a.cursive === b.cursive && a.passage === b.passage;

export const getStreetHook = (figure: FigureId, tone: StreetTone, seed: number) =>
  COPY[tone][figure][seed % COPY[tone][figure].length].hook;

/** A sugestao completa que deu origem ao texto; nada se a pessoa ja mudou. */
const findOurs = (design: StreetDesign) =>
  COPY[design.tone][design.figure].find((item) => sameTexts(suit(item, design), design)) ??
  ALL_COPY.find((item) => sameTexts(item, design));

/** Troca a composicao; a frase volta, ou sai, conforme ela pede. */
export function followStreetLayout(design: StreetDesign, layout: StreetLayout) {
  const next = { ...design, layout };
  const ours = isWordOnly(design) === isWordOnly(next) ? undefined : findOurs(design);
  return { layout, ...(ours ? suit(ours, next) : {}) };
}

/** Troca a figura; o texto acompanha enquanto for uma sugestao nossa. */
export function followFigure(design: StreetDesign, figure: FigureId, seed: number) {
  const isSmall =
    getFigureKind(figure) === "engraving" && SMALL_FOR_ANGEL.includes(design.layout);
  const layout = isSmall ? "halo" : design.layout;
  return {
    figure,
    layout,
    photoId: null,
    ...(findOurs(design) ? pickStreetCopy({ ...design, figure, layout }, seed) : {}),
  };
}

/** Sugestao no tom pedido; repetir o mesmo tom traz a seguinte. */
export function suggestTexts(design: StreetDesign, tone: StreetTone) {
  const shown = COPY[tone][design.figure].findIndex((item) =>
    sameTexts(suit(item, { ...design, tone }), design),
  );
  const theme = getStreetTheme({ ...design, tone });
  // Frase engracada em letra gotica destoa: a letra acompanha o clima.
  const clashes =
    !design.pinned.includes("font") &&
    (isOffStyle(theme, design.font) || (theme === "everyday") !== (design.tone === "humor"));
  return {
    tone,
    ...pickStreetCopy({ ...design, tone }, shown + 1),
    ...(clashes ? { font: getFontPool(theme)[0] } : {}),
  };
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
  layout !== "stack" && layout !== "nape";

/**
 * Vez da frase e da composicao quando a figura vem do rodizio: contadas pelas
 * saidas dela, cada frase passa por todas as composicoes.
 */
export function countFigureTurns(figure: FigureId, tone: StreetTone, turn: number) {
  const length = FIGURE_ROTATION.length;
  const count = (items: readonly FigureId[]) => items.filter((id) => id === figure).length;
  const shown =
    Math.floor(turn / length) * count(FIGURE_ROTATION) +
    count(FIGURE_ROTATION.slice(0, turn % length));
  const phrases = COPY[tone][figure].length;
  const phrase = shown % phrases;
  // Cada figura comeca de uma composicao diferente.
  const start = FIGURES.findIndex(({ id }) => id === figure);
  return { phrase, layout: Math.floor(shown / phrases) + phrase + start };
}

/**
 * Composicoes fracas com cada figura, vistas lado a lado em 29/12/2026. Fora do
 * sorteio; quem escolhe na mao ainda pode usar.
 */
const WEAK_LAYOUTS: Partial<Record<FigureId, readonly StreetLayout[]>> = {
  hands: ["split", "sides", "arch", "emblem", "portal", "stack"],
  moth: ["echo", "split", "portal", "stack"],
  eye: ["emblem", "portal", "stack"],
};

/** Nestas o titulo toma o espaco e o arcanjo, que tem de ser grande, encolhe. */
const SMALL_FOR_ANGEL: readonly StreetLayout[] = ["portal", "split", "arch", "emblem"];

/** Composicoes oferecidas no painel; a atual fica, para nunca faltar a marcada. */
export const getStreetLayoutOptions = ({
  figure,
  photoId,
  layout,
}: Pick<StreetDesign, "figure" | "photoId" | "layout">) =>
  photoId || getFigureKind(figure) !== "engraving"
    ? STREET_LAYOUTS
    : STREET_LAYOUTS.filter(({ id }) => id === layout || !SMALL_FOR_ANGEL.includes(id));

/** Composicoes que ficam boas com esse titulo e essa figura. */
export function getFittingStreetLayouts(
  hook: string,
  figure: FigureId,
): StreetLayout[] {
  const text = hook.trim();
  // O arcanjo e o principal: sai sempre grande, na frente de uma palavra curta.
  // No eco ele encolhe e perde a forca.
  if (getFigureKind(figure) === "engraving") {
    if (text.length <= 10) return ["halo"];
    return text.length <= 18 ? ["sides"] : ["figure"];
  }
  const words = text.split(/\s+/).length;
  // Prancha colorida e alta: espremida embaixo ou no meio do titulo, encolhe.
  const isPlate = getFigureKind(figure) === "color";
  const layouts: StreetLayout[] = [
    // Titulo longo nao cabe nas outras com figura.
    ...(isPlate && text.length <= 24 ? [] : (["figure"] as const)),
    ...(text.length <= 14 ? (["echo"] as const) : []),
    ...(text.length <= 14 && isPlate ? (["echo"] as const) : []),
    // Entre os dois titulos em pe so cabe figura alta.
    ...(text.length <= 14 && figure !== "moth" && figure !== "eye" ? (["sides"] as const) : []),
    // Pouca letra nao da a volta no arco.
    ...(text.length >= 12 && text.length <= 24 ? (["portal", "portal"] as const) : []),
    ...(words > 1 && words < 5 && (!isPlate || figure === "peony") ? (["split", "split"] as const) : []),
    ...(words > 1 ? (["stack"] as const) : []),
    ...(text.length <= 16 ? (["arch"] as const) : []),
    ...(text.length >= 6 && text.length <= 18 ? (["emblem", "emblem"] as const) : []),
    // Discreta: aparece pouco, com as figuras que mais pedem.
    ...(figure === "moth" || figure === "hands" ? (["nape"] as const) : []),
  ];
  return layouts.filter((layout) => !WEAK_LAYOUTS[figure]?.includes(layout));
}

const ANY_PALETTES: readonly string[] = STREET_PALETTES.map(({ id }) => id);

/** Asas e disco do arcanjo levam a cor da arte. Ouro e a cor do desenho. */
const ENGRAVING_PALETTES: readonly string[] = ["gold", "red", "gold", "blue", "pink"];

/** Cores que o sorteio pode usar com essa figura; quem repete sai mais. */
export const getFittingPalettes = (figure: FigureId) =>
  getFigureKind(figure) === "engraving" ? ENGRAVING_PALETTES : ANY_PALETTES;

/** Assunto da arte, que decide quais letras combinam com ela. */
export function getStreetTheme({
  layout,
  photoId,
  figure,
  tone,
}: Pick<StreetDesign, "layout" | "photoId" | "figure" | "tone">): Theme {
  if (tone === "humor") return "everyday";
  if (photoId || !hasFigure(layout)) return "text";
  const kind = getFigureKind(figure);
  return kind === "color" ? "symbol" : kind;
}

export function pickStreetDesign(
  seed: number,
  current?: StreetDesign,
): StreetDesign {
  const random = createRandom(seed + 61);
  // Todos os sorteios acontecem sempre, para fixar um item nao mudar os outros.
  const rolls = Array.from({ length: 5 }, () => random());
  const pick = <T>(items: readonly T[], roll: number) =>
    items[Math.floor(roll * items.length)];
  const keep = (key: StreetPinKey) => current?.pinned.includes(key) ?? false;

  const figure =
    current && keep("figure") ? current.figure : pick(FIGURE_ROTATION, rolls[0]);
  const tone = current?.tone ?? "serious";
  const turn = Math.floor(rolls[1] * 1000);
  const hook =
    current && keep("text") ? current.hook : getStreetHook(figure, tone, turn);
  // A composicao da nuca nao tem figura: sai menos.
  const layouts = getFittingStreetLayouts(hook, figure);
  const layout =
    current && keep("layout")
      ? current.layout
      : pick(layouts[0] === "figure" ? (["figure", ...layouts] as const) : layouts, rolls[2]);
  const texts =
    current && keep("text") ? current : pickStreetCopy({ layout, figure, tone }, turn);
  const photoId = current?.photoId ?? null;
  return {
    hook: texts.hook,
    cursive: texts.cursive,
    passage: texts.passage,
    tone,
    figure,
    photoId,
    treatment: current?.treatment ?? "dots",
    layout,
    font:
      current && keep("font")
        ? current.font
        : pick(getFontPool(getStreetTheme({ layout, photoId, figure, tone })), rolls[3]),
    script: current?.script ?? "script",
    palette:
      current && keep("palette")
        ? current.palette
        : pick(getFittingPalettes(figure), rolls[4]),
    wear: current?.wear ?? 0,
    pinned: current?.pinned ?? [],
    offsets: {},
  };
}
