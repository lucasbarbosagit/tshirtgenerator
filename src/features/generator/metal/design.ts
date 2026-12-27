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
  isFigure(subject) ? ["icon"] : ["altar", "ritual", "logo", "altar"];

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
  (photoId !== null || (subject !== "bat" && !isFigure(subject)));

interface MetalCopy {
  band: string;
  verse: string;
}

const copy = (band: string, verse: string): MetalCopy => ({ band, verse });

// Tudo serio e com fonte: Biblia, liturgia, epitafios, Shakespeare, Poe, Stoker, Herrick,
// Dickinson, Catulo e Horacio. O texto combina com o desenho.
const COPY: Record<MetalTone, Record<SubjectId, MetalCopy[]>> = {
  english: {
    skull: [
      copy("Ossuary", "As you are now, so once was I"),
      copy("Crypt", "Ashes to ashes, dust to dust"),
      copy("Mortal", "Remember you must die"),
    ],
    bat: [
      copy("Nocturne", "Darkness there and nothing more"),
      copy("Nightfall", "Listen to them, the children of the night"),
      copy("Blood moon", "The sun into darkness, the moon into blood"),
    ],
    rose: [
      copy("Thorns", "No rose without a thorn"),
      copy("Withered", "Gather ye rosebuds while ye may"),
      copy("Mourning", "Because I could not stop for Death"),
    ],
    cross: [
      copy("Golgotha", "The place of a skull"),
      copy("Requiem", "Grant them eternal rest, O Lord"),
      copy("Martyr", "Be thou faithful unto death"),
    ],
    ankh: [
      copy("Eternal", "The key of life"),
      copy("Necropolis", "Valley of the Kings, Egypt"),
      copy("Afterlife", "The heart weighed against a feather"),
    ],
    weeper: [
      copy("Lament", "Blessed are they that mourn"),
      copy("O death", "Where is thy sting?"),
    ],
    mourner: [
      copy("Silence", "The rest is silence"),
      copy("Farewell", "Flights of angels sing thee to thy rest"),
    ],
    scribe: [
      copy("Paradise lost", "Better to reign in Hell, than serve in Heaven"),
      copy("Seraphim", "Holy, holy, holy"),
    ],
    youth: [
      copy("Ozymandias", "Look on my works, ye Mighty, and despair"),
      copy("Oblivion", "Nothing beside remains"),
    ],
    michael: [
      copy("Archangel", "Defend us in battle"),
      copy("Fallen", "There was war in heaven"),
    ],
    raphael: [
      copy("Raphael", "One of the seven holy angels"),
      copy("Guardian", "Pray for us"),
    ],
  },
  latin: {
    skull: [
      copy("Memento mori", "Pulvis es et in pulverem reverteris"),
      copy("Vanitas", "Vanitas vanitatum et omnia vanitas"),
      copy("Mors", "Mors certa, hora incerta"),
    ],
    bat: [
      copy("Tenebrae", "Lux in tenebris lucet"),
      copy("Nox", "Nox est perpetua una dormienda"),
    ],
    rose: [
      copy("Lacrimosa", "Lacrimosa dies illa"),
      copy("Carpe diem", "Quam minimum credula postero"),
    ],
    cross: [
      copy("Dies irae", "Solvet saeclum in favilla"),
      copy("Requiem", "Requiem aeternam dona eis, Domine"),
      copy("Mea culpa", "Mea culpa, mea maxima culpa"),
    ],
    ankh: [
      copy("Aeternum", "In saecula saeculorum"),
      copy("Vita aeterna", "Et vitam venturi saeculi"),
    ],
    weeper: [
      copy("De profundis", "De profundis clamavi ad te, Domine"),
      copy("Lacrimosa", "Lacrimosa dies illa"),
    ],
    mourner: [
      copy("Requiem", "Et lux perpetua luceat eis"),
      copy("In paradisum", "In paradisum deducant te angeli"),
    ],
    scribe: [
      copy("Angelus", "Angelus Domini nuntiavit Mariae"),
      copy("Gloria", "Gloria in excelsis Deo"),
    ],
    youth: [
      copy("Sic transit", "Sic transit gloria mundi"),
      copy("Fuimus", "Fuimus Troes, fuit Ilium"),
    ],
    michael: [
      copy("Quis ut Deus", "Sancte Michael, defende nos in proelio"),
      copy("Princeps", "Princeps militiae caelestis"),
    ],
    raphael: [
      copy("Medicina Dei", "Sancte Raphael, ora pro nobis"),
      copy("Raphael", "Unus ex septem"),
    ],
  },
  portuguese: {
    skull: [
      // Inscricao na entrada da Capela dos Ossos, em Evora.
      copy("Ossário", "Nós ossos que aqui estamos pelos vossos esperamos"),
      copy("Memento", "Lembra que vai morrer"),
      copy("Cripta", "Ao pó voltarás"),
    ],
    bat: [
      copy("Vigília", "Vigiai, porque não sabeis a hora"),
      copy("Trevas", "O sol se converterá em trevas"),
    ],
    rose: [
      copy("Espinho", "Não há rosa sem espinho"),
      copy("Luto", "Há tempo de chorar"),
    ],
    cross: [
      copy("Calvário", "Cada um carrega a sua cruz"),
      copy("Réquiem", "Dai-lhes, Senhor, o descanso eterno"),
      copy("Penitência", "Por minha culpa, minha tão grande culpa"),
    ],
    ankh: [
      copy("Eterno", "Ankh, a chave da vida"),
      copy("Necrópole", "Vale dos Reis, Egito"),
    ],
    weeper: [
      copy("Lamento", "Bem-aventurados os que choram"),
      copy("Pranto", "Das profundezas clamo a ti, Senhor"),
    ],
    mourner: [
      copy("Silêncio", "O resto é silêncio"),
      copy("Réquiem", "Que os anjos te conduzam ao paraíso"),
    ],
    scribe: [
      copy("Anjo", "Todo anjo é terrível"),
      copy("Caído", "Como caíste do céu, ó estrela da manhã"),
    ],
    youth: [
      copy("Ruína", "Assim passa a glória do mundo"),
      copy("Mármore", "A arte é longa, a vida é breve"),
    ],
    michael: [
      copy("Arcanjo", "Defendei-nos no combate"),
      copy("Batalha", "Houve batalha no céu"),
    ],
    raphael: [
      copy("Rafael", "Deus cura"),
      copy("Guardião", "Guiai o nosso caminho"),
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
