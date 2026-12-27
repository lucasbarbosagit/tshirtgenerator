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
  { id: "chest", label: "Peito" },
] as const;
export type MetalLayout = (typeof METAL_LAYOUTS)[number]["id"];

export const SUBJECTS = [
  { id: "skull", label: "Caveira" },
  { id: "bat", label: "Morcego" },
  { id: "rose", label: "Rosa" },
  { id: "cross", label: "Cruz" },
  { id: "ankh", label: "Ankh" },
  { id: "weeper", label: "Anjo chorando" },
  { id: "mourner", label: "Anjo do túmulo" },
  { id: "scribe", label: "Anjo com livro" },
  { id: "youth", label: "Busto" },
  { id: "michael", label: "São Miguel" },
  { id: "raphael", label: "São Rafael" },
] as const;
export type SubjectId = (typeof SUBJECTS)[number]["id"];

/**
 * O que o sorteio usa. A cruz e os arcanjos gravados so saem para quem pedir:
 * guerreiro em pose de vitoria e streetwear, aqui o clima e de luto.
 */
export const SUBJECT_ROTATION: readonly SubjectId[] = [
  "weeper",
  "rose",
  "mourner",
  "bat",
  "scribe",
  "skull",
  "weeper",
  "youth",
  "mourner",
  "ankh",
];

/** Estatuas de cemiterio: quem pede so "anjo" recebe as tres. */
export const TOMB_ANGELS: readonly SubjectId[] = ["weeper", "mourner", "scribe"];

/** Estatua ou gravura: precisa sair grande, com o letreiro em cima. */
export const isFigure = (subject: SubjectId) => subject in FIGURE_FILES;
export const isEngraving = (subject: SubjectId) =>
  subject === "michael" || subject === "raphael";

export const getFittingMetalLayouts = (
  subject: SubjectId,
): readonly MetalLayout[] =>
  isFigure(subject)
    ? ["icon", "icon", "chest"]
    : ["altar", "ritual", "logo", "altar", "chest"];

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
  if (fabric === "dark") return { ...inks, gap: "#0b0b0b" };
  const isPale = inks.logo === inks.bone;
  return {
    ...inks,
    logo: isPale ? "#17171a" : inkForWhite(inks.logo),
    bone: "#17171a",
    gap: "#ffffff",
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

export const METAL_TEXT_LIMITS = { band: 14, verse: 60 };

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
  layout === "logo" ? null : (photoId ?? FILES[subject] ?? null);

/** O morcego e os anjos ja tem as deles; na figura grande elas sobram. */
export const hasWings = ({ photoId, subject, layout }: MetalDesign) =>
  layout !== "icon" &&
  layout !== "chest" &&
  (photoId !== null || (subject !== "bat" && !isFigure(subject)));

interface MetalCopy {
  band: string;
  verse: string;
}

const copy = (band: string, verse: string): MetalCopy => ({ band, verse });

// Tudo serio e com fonte: Biblia, liturgia, epitafios, Shakespeare, Blake, Shelley, Gray, Poe, Stoker, Herrick,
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
    weeper: [
      copy("Lament", "Blessed are they that mourn"),
      copy("O death", "Where is thy sting?"),
      copy("Tears", "By the rivers of Babylon, there we sat down"),
      copy("Sorrow", "Weeping may endure for a night"),
      copy("Grave", "O grave, where is thy victory?"),
    ],
    mourner: [
      copy("Silence", "The rest is silence"),
      copy("Farewell", "Flights of angels sing thee to thy rest"),
      copy("Elegy", "The paths of glory lead but to the grave"),
      copy("Eternal sleep", "To sleep, perchance to dream"),
      copy("Annabel Lee", "In her tomb by the sounding sea"),
    ],
    scribe: [
      copy("Paradise lost", "Better to reign in Hell, than serve in Heaven"),
      copy("Seraphim", "Holy, holy, holy"),
      copy("Judgment", "And the books were opened"),
      copy("Revelation", "What thou seest, write in a book"),
      copy("Fallen angel", "How art thou fallen from heaven, O Lucifer"),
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
      copy("Omnia vincit", "Omnia vincit amor"),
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
    weeper: [
      copy("De profundis", "De profundis clamavi ad te, Domine"),
      copy("Lacrimosa", "Lacrimosa dies illa"),
      copy("Stabat mater", "Stabat mater dolorosa"),
      copy("Dies illa", "Dies irae, dies illa"),
      copy("Miserere", "Miserere mei, Deus"),
    ],
    mourner: [
      copy("Requiem", "Et lux perpetua luceat eis"),
      copy("In paradisum", "In paradisum deducant te angeli"),
      copy("Pie Jesu", "Dona eis requiem"),
      copy("Libera me", "Libera me, Domine, de morte aeterna"),
      copy("Vale", "Ave atque vale"),
    ],
    scribe: [
      copy("Angelus", "Angelus Domini nuntiavit Mariae"),
      copy("Gloria", "Gloria in excelsis Deo"),
      copy("Verbum", "In principio erat Verbum"),
      copy("Scripta", "Verba volant, scripta manent"),
      copy("Liber", "Liber scriptus proferetur"),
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
    weeper: [
      copy("Lamento", "Bem-aventurados os que choram"),
      copy("Pranto", "Das profundezas clamo a ti, Senhor"),
      copy("Lágrimas", "O choro pode durar uma noite"),
      copy("Luto", "Há tempo de prantear"),
      copy("Morte", "Onde está, ó morte, o teu aguilhão?"),
    ],
    mourner: [
      copy("Silêncio", "O resto é silêncio"),
      copy("Réquiem", "Que os anjos te conduzam ao paraíso"),
      copy("Repouso", "Descanse em paz"),
      copy("Elegia", "Os caminhos da glória levam ao túmulo"),
      copy("Adeus", "Que voos de anjos te levem ao descanso"),
    ],
    scribe: [
      copy("Anjo", "Todo anjo é terrível"),
      copy("Caído", "Como caíste do céu, ó estrela da manhã"),
      copy("Apocalipse", "E abriram-se os livros"),
      copy("Verbo", "No princípio era o Verbo"),
      copy("Anjo caído", "Melhor reinar no inferno que servir no céu"),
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
  const layout =
    current && keep("layout")
      ? current.layout
      : at(getFittingMetalLayouts(subject), forLayout);
  // Vermelho e osso sao a cara do estilo: saem mais.
  const palette = pick([
    METAL_PALETTES[0],
    METAL_PALETTES[1],
    ...METAL_PALETTES,
  ]).id;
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

  return {
    band: keepsText ? current.band : suggested.band,
    verse: keepsText ? current.verse : suggested.verse,
    tone,
    layout,
    subject,
    photoId: current?.photoId ?? null,
    sigil: current && keep("sigil") ? current.sigil : sigil,
    wings: subject === "skull" && random() < 0.6,
    // Vazada, a letra se perde no desenho que passa por tras dela.
    fill: layout === "logo" && random() < 0.3 ? "outline" : "solid",
    font: current && keep("font") ? current.font : pick(getFontPool("gothic")),
    palette: current && keep("palette") ? current.palette : palette,
    thorns: current?.thorns ?? 2,
    wear: current?.wear ?? 1,
    pinned: current?.pinned ?? [],
    offsets: {},
  };
}
