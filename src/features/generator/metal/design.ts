import { findPalette, inkForWhite } from "../customColor";
import { getFontPool, type TitleFont } from "../letters/titleFonts";
import { FIGURE_FILES } from "../print/figures";
import { createRandom } from "../random";
import { type Fabric } from "../shirtColors";
import { type PartEdit } from "../types";

export const METAL_LAYOUTS = [
  { id: "ritual", label: "Ritual" },
  { id: "logo", label: "Só o logo" },
  { id: "altar", label: "Altar" },
  { id: "icon", label: "Figura" },
  { id: "frame", label: "Arco duplo" },
  { id: "moon", label: "Lua" },
  { id: "stain", label: "Mancha" },
  { id: "inked", label: "Título colorido" },
  { id: "crown", label: "Título em cima" },
] as const;
export type MetalLayout = (typeof METAL_LAYOUTS)[number]["id"];

export const SUBJECTS = [
  { id: "skull", label: "Caveira" },
  { id: "gargoyle", label: "Gárgula" },
  { id: "raven", label: "Corvo" },
  { id: "bat", label: "Morcego" },
  { id: "rose", label: "Rosa" },
  { id: "cross", label: "Cruz" },
  { id: "ankh", label: "Ankh" },
  { id: "mourner", label: "Anjo do túmulo" },
  { id: "chained", label: "Anjo acorrentado" },
  { id: "youth", label: "Busto" },
  { id: "michael", label: "São Miguel" },
  { id: "raphael", label: "São Rafael" },
  { id: "redhead", label: "Ruiva" },
  { id: "blonde", label: "Loira" },
  { id: "brunette", label: "Morena" },
] as const;
export type SubjectId = (typeof SUBJECTS)[number]["id"];

/**
 * O que o sorteio usa. A cruz, o ankh e os arcanjos gravados so saem para quem pedir:
 * guerreiro em pose de vitoria e streetwear, aqui o clima e de luto.
 */
export const SUBJECT_ROTATION: readonly SubjectId[] = [
  "raven",
  "rose",
  "brunette",
  "mourner",
  "bat",
  "redhead",
  "chained",
  "skull",
  "blonde",
  "youth",
  "gargoyle",
];

/** Anjos de luto: quem pede so "anjo" recebe um destes. */
export const TOMB_ANGELS: readonly SubjectId[] = ["chained", "mourner"];

/**
 * Personagens em tres tintas (scripts/cut-character.py): silhueta, cor e claro.
 * Mudam de cor com a paleta. Para somar uma: os arquivos e uma linha aqui, em
 * SUBJECTS e em SUBJECT_ROTATION.
 */
export const GIRL_FILES = {
  redhead: { base: "/figures/girl-red", ratio: 1688 / 2390 },
  blonde: { base: "/figures/girl-blonde", ratio: 1663 / 1833 },
  brunette: { base: "/figures/girl-dark", ratio: 1718 / 1753 },
};
type GirlId = keyof typeof GIRL_FILES;
export const isGirl = (subject: SubjectId): subject is GirlId =>
  subject in GIRL_FILES;

/** Tudo que sai em tres tintas: na gargula e no corvo a cor so acende os olhos; no anjo, a corrente. */
export const INK_FILES: Partial<Record<SubjectId, { base: string; ratio: number }>> = {
  ...GIRL_FILES,
  gargoyle: { base: "/figures/gargoyle", ratio: 1882 / 2052 },
  raven: { base: "/figures/raven", ratio: 1758 / 1840 },
  chained: { base: "/figures/angel-chain", ratio: 1786 / 2494 },
};
export const GIRLS: readonly SubjectId[] = ["brunette", "redhead", "blonde"];

/**
 * Figuras ja transformadas em mancha (scripts/make-stain.py), com largura sobre
 * altura. As outras, e a foto da pessoa, viram mancha na hora.
 */
export const STAIN_FILES: Partial<Record<SubjectId, { base: string; ratio: number }>> = {
  gargoyle: { base: "/figures/gargoyle-stain", ratio: 1797 / 1938 },
  raven: { base: "/figures/raven-stain", ratio: 1862 / 1938 },
  bat: { base: "/figures/bat-stain", ratio: 2153 / 949 },
  mourner: { base: "/figures/mourner-stain", ratio: 1299 / 1938 },
  chained: { base: "/figures/angel-chain-stain", ratio: 1455 / 1938 },
  youth: { base: "/figures/youth-stain", ratio: 1577 / 1938 },
  skull: { base: "/figures/skull-stain", ratio: 1655 / 1938 },
  rose: { base: "/figures/rose-stain", ratio: 1613 / 1938 },
  redhead: { base: "/figures/girl-red-stain", ratio: 1439 / 1938 },
  blonde: { base: "/figures/girl-blonde-stain", ratio: 1780 / 1938 },
  brunette: { base: "/figures/girl-dark-stain", ratio: 1904 / 1938 },
};

/** Estatua, gravura, anjo ou gargula: precisa sair grande, com o letreiro em cima. */
export const isFigure = (subject: SubjectId) =>
  subject in FIGURE_FILES || (subject in INK_FILES && !isGirl(subject));
export const isEngraving = (subject: SubjectId) =>
  subject === "michael" || subject === "raphael";

/** Figura em mancha com o letreiro e a frase escrita a mao. */
export const isStain = (layout: MetalLayout) =>
  layout === "stain" || layout === "inked" || layout === "crown";

export const getFittingMetalLayouts = (
  subject: SubjectId,
): readonly MetalLayout[] =>
  isGirl(subject)
    ? ["frame", "stain", "moon", "inked", "crown"]
    : isFigure(subject)
      ? isEngraving(subject)
        ? ["icon", "moon", "icon", "frame"]
        : subject === "raven"
          ? // Com o titulo em cima ele encolhe.
            ["moon", "stain", "icon", "inked", "frame"]
          : subject === "chained"
            ? // De pe, so cresce onde nao divide a altura com o titulo.
              ["icon", "moon", "icon"]
            : subject === "mourner"
              ? ["moon", "stain", "moon", "inked"]
              : ["icon", "stain", "moon", "inked", "frame", "crown", "stain"]
      : subject === "bat"
        ? ["moon", "stain", "altar", "inked", "ritual"]
        : subject === "skull" || subject === "rose"
          ? ["altar", "stain", "ritual", "inked", "moon", "crown", "logo", "stain"]
          : ["altar", "moon", "altar", "logo"];

/** Sem uma estatua, "Figura" sai igual a "Ritual": so aparece se ja esta em uso. */
export const getMetalLayoutOptions = ({ subject, layout }: MetalDesign) =>
  METAL_LAYOUTS.filter(
    ({ id }) => id !== "icon" || isFigure(subject) || layout === "icon",
  );

/** Pranchas em dominio publico (creditos no README); o resto e desenhado. */
const FILES: Partial<Record<SubjectId, string>> = {
  bat: "/figures/bat.webp",
  rose: "/figures/rose.webp",
  ...FIGURE_FILES,
};

export const SIGILS = [
  { id: "star5", label: "Pentagrama" },
  { id: "star7", label: "Sete pontas" },
  { id: "moon", label: "Luas" },
  { id: "halo", label: "Auréola" },
  { id: "none", label: "Nenhum" },
] as const;
export type SigilId = (typeof SIGILS)[number]["id"];

/** Divide o letreiro em duas linhas de tamanho parecido. */
export function splitBand(text: string): [string, string] {
  const words = text.trim().split(/\s+/);
  const cuts = words
    .slice(1)
    .map((_, i): [string, string] => [
      words.slice(0, i + 1).join(" "),
      words.slice(i + 1).join(" "),
    ]);
  const longest = (rows: string[]) => Math.max(...rows.map((row) => row.length));
  return cuts.reduce((best, cut) => (longest(cut) < longest(best) ? cut : best), cuts[0] ?? [text, ""]);
}

/** O arco duplo pede duas linhas cheias: "O death" deixaria uma letra sozinha. */
const fillsFrame = (band: string) =>
  splitBand(band).every((row) => row.length >= 4);

/** Lingua das frases sugeridas; a primeira e o padrao. */
export const METAL_TONES = [
  { id: "english", label: "Em inglês" },
  { id: "latin", label: "Em latim" },
  { id: "portuguese", label: "Em português" },
] as const;
export type MetalTone = (typeof METAL_TONES)[number]["id"];

export const LOGO_FILLS = [
  { id: "solid", label: "Cheio" },
  { id: "outline", label: "Contorno" },
] as const;
export type LogoFill = (typeof LOGO_FILLS)[number]["id"];

export interface MetalPalette {
  id: string;
  label: string;
  /** Letreiro e simbolos. */
  logo: string;
  /** Desenho e textos. */
  bone: string;
}

export const METAL_PALETTES: MetalPalette[] = [
  { id: "blood", label: "Sangue", logo: "#d3201b", bone: "#ebe6dc" },
  { id: "bone", label: "Osso", logo: "#ebe6dc", bone: "#ebe6dc" },
  { id: "steel", label: "Aço", logo: "#a9b0b8", bone: "#d9dde1" },
  { id: "poison", label: "Veneno", logo: "#7fd11b", bone: "#e6ecdc" },
  { id: "plague", label: "Peste", logo: "#9b4dff", bone: "#e8e2f0" },
];

const getInks = (id: string) =>
  findPalette(METAL_PALETTES, id, (logo) => ({
    ...METAL_PALETTES[0],
    id: logo,
    label: "Outra cor",
    logo,
  }));

/** No tecido branco o desenho sai em tinta escura e os vaos ficam brancos. */
export function getMetalPalette(id: string, fabric: Fabric) {
  const inks = getInks(id);
  if (fabric === "dark") return { ...inks, gap: "#0b0b0b", dim: "#8f897e" };
  const isPale = inks.logo === inks.bone;
  return {
    ...inks,
    logo: isPale ? "#17171a" : inkForWhite(inks.logo),
    bone: "#17171a",
    gap: "#ffffff",
    /** Segundo tom de quem usa uma cor so. */
    dim: "#8f897e",
  };
}
export type MetalInks = ReturnType<typeof getMetalPalette>;

export const METAL_PIN_KEYS = [
  "text",
  "layout",
  "subject",
  "sigil",
  "font",
  "palette",
] as const;
export type MetalPinKey = (typeof METAL_PIN_KEYS)[number];

export const METAL_TEXT_LIMITS = { band: 20, verse: 60 };

export interface MetalDesign {
  band: string;
  verse: string;
  tone: MetalTone;
  layout: MetalLayout;
  subject: SubjectId;
  photoId: string | null;
  sigil: SigilId;
  wings: boolean;
  font: TitleFont;
  fill: LogoFill;
  palette: string;
  /** De 1 (legivel) a 3 (extremo). */
  thorns: number;
  wear: number;
  pinned: MetalPinKey[];
  offsets: Partial<Record<MetalLayout, Partial<Record<string, PartEdit>>>>;
}

/** Arquivo que a arte usa: a foto da pessoa ou a prancha do desenho. */
export const getMetalPhotoId = ({ photoId, subject, layout }: MetalDesign) =>
  layout === "logo"
    ? null
    : (photoId ??
      (isStain(layout) && subject in STAIN_FILES ? null : FILES[subject]) ??
      null);

/** Composicoes que tem o simbolo atras do desenho. */
export const hasSigil = ({ layout }: MetalDesign) =>
  layout !== "frame" && layout !== "moon" && !isStain(layout);

/** Na mancha e no arco, o preenchimento do letreiro faz parte da composicao. */
export const hasFillChoice = ({ layout }: MetalDesign) =>
  layout !== "frame" && !isStain(layout);

/** O morcego, os anjos e as garotas ja tem as deles; na figura grande elas sobram. */
export const hasWings = ({ photoId, subject, layout }: MetalDesign) =>
  (layout === "ritual" || layout === "altar") &&
  (photoId !== null ||
    (subject !== "bat" && !isFigure(subject) && !isGirl(subject)));

interface MetalCopy {
  band: string;
  verse: string;
}

const copy = (band: string, verse: string): MetalCopy => ({ band, verse });
/** As tres dividem as frases; cada uma comeca em um ponto da lista. */
const forGirls = (items: MetalCopy[]): Record<GirlId, MetalCopy[]> => {
  const from = (start: number) => [...items.slice(start), ...items.slice(0, start)];
  return { redhead: from(1), blonde: from(2), brunette: items };
};

// Tudo serio e com fonte: Biblia, Dante, Milton, Byron, Keats, Congreve, liturgia, epitafios, Shakespeare, Blake, Shelley, Gray, Poe, Stoker, Herrick,
// Dickinson, Catulo e Horacio. O texto combina com o desenho.
const COPY: Record<MetalTone, Record<SubjectId, MetalCopy[]>> = {
  english: {
    skull: [
      copy("Ossuary", "As you are now, so once was I"),
      copy("Crypt", "Ashes to ashes, dust to dust"),
      copy("Mortal", "Remember you must die"),
      copy("Vanity", "Vanity of vanities; all is vanity"),
      copy("Dust", "Unto dust shalt thou return"),
      copy("Alas", "Alas, poor Yorick! I knew him, Horatio"),
    ],
    bat: [
      copy("Nocturne", "Darkness there and nothing more"),
      copy("Nightfall", "Listen to them, the children of the night"),
      copy("Blood moon", "The sun into darkness, the moon into blood"),
      copy("Midnight", "Once upon a midnight dreary"),
      copy("Abyss", "And darkness was upon the face of the deep"),
      copy("Dusk", "Deep into that darkness peering"),
    ],
    rose: [
      copy("Thorns", "No rose without a thorn"),
      copy("Withered", "Gather ye rosebuds while ye may"),
      copy("Mourning", "Because I could not stop for Death"),
      copy("Sick rose", "O Rose, thou art sick"),
      copy("Bleeding", "I fall upon the thorns of life! I bleed!"),
      copy("Faded", "The grass withereth, the flower fadeth"),
    ],
    cross: [
      copy("Golgotha", "The place of a skull"),
      copy("Requiem", "Grant them eternal rest, O Lord"),
      copy("Martyr", "Be thou faithful unto death"),
      copy("Passion", "My God, my God, why hast thou forsaken me?"),
      copy("Calvary", "It is finished"),
    ],
    ankh: [
      copy("Eternal", "The key of life"),
      copy("Necropolis", "Valley of the Kings, Egypt"),
      copy("Afterlife", "The heart weighed against a feather"),
      copy("Osiris", "Lord of the underworld"),
      copy("Book of dead", "Spells for going forth by day"),
      copy("Anubis", "Guardian of the tombs"),
    ],
    gargoyle: [
      copy("Abandon hope", "Ye who enter here"),
      copy("Legion", "For we are many"),
      copy("Pandemonium", "The high capital of Satan and his peers"),
      copy("Vigil", "Watchman, what of the night?"),
      copy("Cathedral", "The stone shall cry out of the wall"),
    ],
    raven: [
      copy("Nevermore", "Once upon a midnight dreary"),
      copy("Omen", "Take thy beak from out my heart"),
      copy("Midnight", "Deep into that darkness peering"),
      copy("Carrion", "Ghastly grim and ancient raven"),
      copy("Shadow", "On the night's Plutonian shore"),
    ],
    mourner: [
      copy("Silence", "The rest is silence"),
      copy("Farewell", "Flights of angels sing thee to thy rest"),
      copy("Elegy", "The paths of glory lead but to the grave"),
      copy("Eternal sleep", "To sleep, perchance to dream"),
      copy("Annabel Lee", "In her tomb by the sounding sea"),
    ],
    chained: [
      copy("Paradise", "Better to reign in Hell, than serve in Heaven"),
      copy("Lucifer", "How art thou fallen from heaven"),
      copy("Eternal", "Reserved in chains under darkness"),
      copy("Seraphim", "Each one had six wings"),
      copy("Chains", "Bound in affliction and iron"),
    ],
    youth: [
      copy("Ozymandias", "Look on my works, ye Mighty, and despair"),
      copy("Oblivion", "Nothing beside remains"),
      copy("Colossus", "Half sunk a shattered visage lies"),
      copy("Empire", "The lone and level sands stretch far away"),
      copy("Immortal", "Cowards die many times before their deaths"),
    ],
    michael: [
      copy("Archangel", "Defend us in battle"),
      copy("Fallen", "There was war in heaven"),
      copy("Warrior", "Who is like unto God?"),
      copy("Dragon slayer", "And the great dragon was cast out"),
    ],
    raphael: [
      copy("Raphael", "One of the seven holy angels"),
      copy("Guardian", "Pray for us"),
      copy("Healer", "God heals"),
      copy("Pilgrim", "The angel of the Lord encampeth round about"),
    ],
    ...forGirls([
      copy("Pleasing devil", "The devil hath power to assume a pleasing shape"),
      copy("Woman scorned", "Heaven has no rage like love to hatred turned"),
      copy("Like the night", "Of cloudless climes and starry skies"),
      copy("False heart", "Look like the innocent flower"),
      copy("Belle dame", "The sedge has withered, and no birds sing"),
      copy("Foul and fair", "Hover through the fog and filthy air"),
      copy("Something wicked", "By the pricking of my thumbs"),
    ]),
  },
  latin: {
    skull: [
      copy("Memento mori", "Pulvis es et in pulverem reverteris"),
      copy("Vanitas", "Vanitas vanitatum et omnia vanitas"),
      copy("Mors", "Mors certa, hora incerta"),
      copy("Omnia", "Omnia mors aequat"),
      copy("Ego eris", "Tu fui, ego eris"),
      copy("Media vita", "Media vita in morte sumus"),
    ],
    bat: [
      copy("Tenebrae", "Lux in tenebris lucet"),
      copy("Nox", "Nox est perpetua una dormienda"),
      copy("Umbra", "Pulvis et umbra sumus"),
      copy("Terribilis", "Terribilis est locus iste"),
      copy("Abyssus", "Et tenebrae erant super faciem abyssi"),
    ],
    rose: [
      copy("Lacrimosa", "Lacrimosa dies illa"),
      copy("Carpe diem", "Quam minimum credula postero"),
      copy("Rosa mystica", "Rosa mystica, ora pro nobis"),
      copy("Omnia vincit", "Et nos cedamus amori"),
    ],
    cross: [
      copy("Dies irae", "Solvet saeclum in favilla"),
      copy("Requiem", "Requiem aeternam dona eis, Domine"),
      copy("Mea culpa", "Mea culpa, mea maxima culpa"),
      copy("Consummatum", "Consummatum est"),
      copy("In hoc signo", "In hoc signo vinces"),
    ],
    ankh: [
      copy("Aeternum", "In saecula saeculorum"),
      copy("Vita aeterna", "Et vitam venturi saeculi"),
      copy("Non omnis", "Non omnis moriar"),
      copy("Lux aeterna", "Lux aeterna luceat eis, Domine"),
    ],
    gargoyle: [
      copy("Legio", "Quia multi sumus"),
      copy("Vade retro", "Numquam suade mihi vana"),
      copy("Ecclesia", "Lapis de pariete clamabit"),
      copy("Vigilia", "Custos, quid de nocte?"),
    ],
    raven: [
      copy("Omen", "Corvus oculum corvi non eruit"),
      copy("Nox", "Nox est perpetua una dormienda"),
      copy("Tenebrae", "Nox atra cava circumvolat umbra"),
      copy("Memento", "Omnia mors aequat"),
    ],
    mourner: [
      copy("Requiem", "Et lux perpetua luceat eis"),
      copy("In paradisum", "In paradisum deducant te angeli"),
      copy("Pie Jesu", "Dona eis requiem"),
      copy("Libera me", "Libera me, Domine, de morte aeterna"),
      copy("In pace", "Ave atque vale"),
    ],
    chained: [
      copy("Lucifer", "Quomodo cecidisti de caelo"),
      copy("Caligo", "Vinculis aeternis"),
      copy("Sanctus", "Pleni sunt caeli et terra gloria tua"),
      copy("Seraphim", "Sex alae uni, et sex alae alteri"),
    ],
    youth: [
      copy("Sic transit", "Sic transit gloria mundi"),
      copy("Fuimus", "Fuimus Troes, fuit Ilium"),
      copy("Ars longa", "Ars longa, vita brevis"),
      copy("Sunt lacrimae", "Sunt lacrimae rerum"),
      copy("Tempus", "Tempus edax rerum"),
    ],
    michael: [
      copy("Quis ut Deus", "Sancte Michael, defende nos in proelio"),
      copy("Princeps", "Princeps militiae caelestis"),
      copy("Proelium", "Factum est proelium in caelo"),
    ],
    raphael: [
      copy("Medicina Dei", "Sancte Raphael, ora pro nobis"),
      copy("Raphael", "Unus ex septem"),
      copy("Angelus Dei", "Angele Dei, qui custos es mei"),
    ],
    ...forGirls([
      copy("Odi et amo", "Nescio, sed fieri sentio et excrucior"),
      copy("Nox perpetua", "Cum semel occidit brevis lux"),
      copy("Omnia vincit", "Et nos cedamus amori"),
      copy("Noli tangere", "Nondum enim ascendi ad Patrem"),
    ]),
  },
  portuguese: {
    skull: [
      // Inscricao na entrada da Capela dos Ossos, em Evora.
      copy("Ossário", "Nós ossos que aqui estamos pelos vossos esperamos"),
      copy("Memento", "Lembra que vai morrer"),
      copy("Cripta", "Ao pó voltarás"),
      copy("Vaidade", "Vaidade de vaidades, tudo é vaidade"),
      copy("Caveira", "Fui o que és, serás o que sou"),
      copy("Cinzas", "Porquanto és pó, e em pó te tornarás"),
    ],
    bat: [
      copy("Vigília", "Vigiai, porque não sabeis a hora"),
      copy("Trevas", "O sol se converterá em trevas"),
      copy("Noite", "A noite é passada, e o dia é chegado"),
      copy("Abismo", "Havia trevas sobre a face do abismo"),
      copy("Meia-noite", "Numa meia-noite agreste"),
    ],
    rose: [
      copy("Espinho", "Não há rosa sem espinho"),
      copy("Luto", "Há tempo de chorar"),
      copy("Murcha", "Seca-se a erva, e cai a flor"),
      copy("Efêmera", "Tudo tem o seu tempo determinado"),
    ],
    cross: [
      copy("Calvário", "Cada um carrega a sua cruz"),
      copy("Réquiem", "Dai-lhes, Senhor, o descanso eterno"),
      copy("Penitência", "Por minha culpa, minha tão grande culpa"),
      copy("Paixão", "Por que me desamparaste?"),
      copy("Consumado", "Está consumado"),
    ],
    ankh: [
      copy("Eterno", "Ankh, a chave da vida"),
      copy("Necrópole", "Vale dos Reis, Egito"),
      copy("Osíris", "Senhor do mundo dos mortos"),
      copy("Anúbis", "Guardião dos túmulos"),
    ],
    gargoyle: [
      copy("Legião", "Porque somos muitos"),
      copy("Inferno", "Deixai toda esperança, vós que entrais"),
      copy("Sentinela", "Guarda, que houve de noite?"),
      copy("Catedral", "A pedra clamará da parede"),
    ],
    raven: [
      copy("Nunca mais", "Numa meia-noite agreste"),
      copy("Agouro", "Tira o vulto de meu peito"),
      copy("Corvo", "À hora da meia-noite que apavora"),
      copy("Penumbra", "A treva enorme fitando"),
    ],
    mourner: [
      copy("Silêncio", "O resto é silêncio"),
      copy("Réquiem", "Que os anjos te conduzam ao paraíso"),
      copy("Repouso", "Descanse em paz"),
      copy("Elegia", "Os caminhos da glória levam ao túmulo"),
      copy("Adeus", "Que voos de anjos te levem ao descanso"),
    ],
    chained: [
      copy("Paraíso", "Melhor reinar no inferno que servir no céu"),
      copy("Lúcifer", "Como caíste do céu, ó estrela da manhã"),
      copy("Correntes", "Presos em aflição e em ferros"),
      copy("Serafim", "Cada um deles tinha seis asas"),
    ],
    youth: [
      copy("Ruína", "Assim passa a glória do mundo"),
      copy("Mármore", "A arte é longa, a vida é breve"),
      copy("Império", "Nada mais resta ao redor da ruína"),
      copy("Pedra", "Não ficará pedra sobre pedra"),
    ],
    michael: [
      copy("Arcanjo", "Defendei-nos no combate"),
      copy("Batalha", "Houve batalha no céu"),
      copy("Dragão", "E foi precipitado o grande dragão"),
      copy("São Miguel", "Quem como Deus?"),
    ],
    raphael: [
      copy("Rafael", "Deus cura"),
      copy("Guardião", "Guiai o nosso caminho"),
      copy("Peregrino", "O anjo do Senhor acampa-se ao redor"),
      copy("Cura", "Rogai por nós"),
    ],
    ...forGirls([
      copy("Bela dama", "Secou o junco, e nenhum pássaro canta"),
      copy("Belo e feio", "Pairemos na névoa e no ar impuro"),
      copy("Falso coração", "Pareça a flor inocente, seja a serpente"),
      copy("Desprezada", "Nem o inferno tem fúria igual"),
      copy("Como a noite", "De céu sem nuvens e cheio de estrelas"),
    ]),
  },
};
const ALL_COPY = Object.values(COPY).flatMap((tone) => Object.values(tone).flat());

export function pickMetalCopy(
  subject: SubjectId,
  tone: MetalTone,
  seed: number,
): MetalCopy {
  const options = COPY[tone][subject];
  return options[seed % options.length];
}

/** Troca so os textos que ainda sao sugestao; o que a pessoa escreveu fica. */
export function followSubject(
  current: MetalDesign,
  subject: SubjectId,
  seed: number,
): MetalCopy {
  const next = pickMetalCopy(subject, current.tone, seed);
  const isOurs = (key: keyof MetalCopy) =>
    ALL_COPY.some((item) => item[key] === current[key]);
  return {
    band: isOurs("band") ? next.band : current.band,
    verse: isOurs("verse") ? next.verse : current.verse,
  };
}

/** Sugestao do tipo pedido; repetir o mesmo tipo traz a seguinte. */
export function suggestMetalCopy(design: MetalDesign, tone: MetalTone) {
  const shown = COPY[tone][design.subject].findIndex(
    ({ band, verse }) => band === design.band && verse === design.verse,
  );
  return { tone, ...pickMetalCopy(design.subject, tone, shown + 1) };
}

/** De pe e com asas abertas: em "Figura", o titulo passa por tras das asas. */
export const isStanding = ({ subject, photoId }: Pick<MetalDesign, "subject" | "photoId">) =>
  photoId === null && subject === "chained";

/**
 * Troca pela lua o arco duplo que o letreiro nao enche, e o titulo atras das
 * asas quando ele e comprido demais para sair enorme.
 */
export const fitLayoutToBand = (
  layout: MetalLayout,
  band: string,
  subject: SubjectId,
): MetalLayout =>
  (layout === "frame" && !fillsFrame(band)) ||
  (layout === "icon" && subject === "chained" && band.trim().length > 9)
    ? "moon"
    : layout;

/**
 * Letras que o sorteio usa. Em arco, os espinhos perdem as raizes; atras das
 * asas, a primeira letra deles some.
 */
export const getFittingFonts = (layout: MetalLayout, subject: SubjectId) =>
  getFontPool("gothic").filter(
    (font) =>
      font !== "thorns" ||
      (layout !== "frame" && !(layout === "icon" && subject === "chained")),
  );

/**
 * O titulo colorido precisa de cor; e a rosa, fora da mancha, de flor e folhas
 * em tons diferentes.
 */
export const getFittingPalettes = (
  subject: SubjectId,
  layout: MetalLayout,
): readonly MetalPalette[] =>
  layout === "inked" || (subject === "rose" && !isStain(layout) && layout !== "logo")
    ? METAL_PALETTES.filter(({ id }) => id !== "bone" && id !== "steel")
    : METAL_PALETTES;

export function pickMetalDesign(
  seed: number,
  current?: MetalDesign,
): MetalDesign {
  const random = createRandom(seed + 666);
  const pick = <T>(items: readonly T[]) =>
    items[Math.floor(random() * items.length)];
  const keep = (key: MetalPinKey) => current?.pinned.includes(key) ?? false;

  const [forLayout, forSubject] = [random(), random()];
  const at = <T>(items: readonly T[], roll: number) =>
    items[Math.floor(roll * items.length)];
  const subject =
    current && keep("subject") ? current.subject : at(SUBJECT_ROTATION, forSubject);
  // Cruz e ankh sao altos e pedem raios em volta; as luas ficariam cobertas.
  const sigil =
    subject === "cross" || subject === "ankh"
      ? "halo"
      : isFigure(subject)
        ? "none"
        : pick(SIGILS.slice(0, 4)).id;
  const tone = current?.tone ?? "english";
  const suggested = pickMetalCopy(subject, tone, seed);
  const keepsText = current !== undefined && keep("text");
  const band = keepsText ? current.band : suggested.band;
  const layout =
    current && keep("layout")
      ? current.layout
      : fitLayoutToBand(at(getFittingMetalLayouts(subject), forLayout), band, subject);
  // Vermelho e osso sao a cara do estilo: saem mais.
  const palettes = getFittingPalettes(subject, layout);
  const palette = pick([...palettes.slice(0, 2), ...palettes]).id;

  return {
    band,
    verse: keepsText ? current.verse : suggested.verse,
    tone,
    layout,
    subject,
    photoId: current?.photoId ?? null,
    sigil: current && keep("sigil") ? current.sigil : sigil,
    wings: subject === "skull" && random() < 0.6,
    // Vazada, a letra se perde no desenho que passa por tras dela.
    fill: layout === "logo" && random() < 0.3 ? "outline" : "solid",
    font: current && keep("font") ? current.font : pick(getFittingFonts(layout, subject)),
    palette: current && keep("palette") ? current.palette : palette,
    thorns: current?.thorns ?? 2,
    wear: current?.wear ?? 1,
    pinned: current?.pinned ?? [],
    offsets: {},
  };
}
