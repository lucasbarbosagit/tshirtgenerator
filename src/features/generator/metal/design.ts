import { findPalette, inkForWhite } from "../customColor";
import { createRandom } from "../random";
import { type Fabric } from "../shirtColors";
import { type PartEdit } from "../types";

export const METAL_LAYOUTS = [
  { id: "ritual", label: "Ritual" },
  { id: "logo", label: "Só o logo" },
  { id: "altar", label: "Altar" },
] as const;
export type MetalLayout = (typeof METAL_LAYOUTS)[number]["id"];

export const SUBJECTS = [
  { id: "skull", label: "Caveira" },
  { id: "bat", label: "Morcego" },
  { id: "rose", label: "Rosa" },
  { id: "cross", label: "Cruz" },
  { id: "ankh", label: "Ankh" },
] as const;
export type SubjectId = (typeof SUBJECTS)[number]["id"];

/** Pranchas em dominio publico (creditos no README); o resto e desenhado. */
const FILES: Partial<Record<SubjectId, string>> = {
  bat: "/figures/bat.webp",
  rose: "/figures/rose.webp",
};

export const SIGILS = [
  { id: "star5", label: "Pentagrama" },
  { id: "star7", label: "Sete pontas" },
  { id: "moon", label: "Luas" },
  { id: "halo", label: "Auréola" },
  { id: "none", label: "Nenhum" },
] as const;
export type SigilId = (typeof SIGILS)[number]["id"];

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
  "palette",
] as const;
export type MetalPinKey = (typeof METAL_PIN_KEYS)[number];

export const METAL_TEXT_LIMITS = { band: 14, verse: 60 };

export interface MetalDesign {
  band: string;
  verse: string;
  layout: MetalLayout;
  subject: SubjectId;
  photoId: string | null;
  sigil: SigilId;
  wings: boolean;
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

/** O morcego ja tem as dele. */
export const hasWings = ({ photoId, subject }: MetalDesign) =>
  photoId !== null || subject !== "bat";

interface MetalCopy {
  band: string;
  verse: string;
}

// Proverbios, liturgia e placas de cemiterio: o texto combina com o desenho.
const COPY: Record<SubjectId, MetalCopy[]> = {
  skull: [
    // Inscricao na entrada da Capela dos Ossos, em Evora.
    { band: "Ossário", verse: "Nós ossos que aqui estamos pelos vossos esperamos" },
    { band: "Memento", verse: "Lembra que vai morrer" },
    { band: "Cripta", verse: "Ao pó voltarás" },
  ],
  bat: [
    { band: "Vigília", verse: "Das seis da tarde às seis da manhã" },
    { band: "Noturno", verse: "Acorda quando o sol se põe" },
    { band: "Caverna", verse: "Entrada proibida depois do anoitecer" },
  ],
  rose: [
    { band: "Espinho", verse: "Não há rosa sem espinho" },
    { band: "Velório", verse: "Flores, velas e silêncio" },
    { band: "Luto", verse: "Missa de sétimo dia" },
  ],
  cross: [
    { band: "Calvário", verse: "Cada um carrega a sua cruz" },
    { band: "Réquiem", verse: "Dai-lhes, Senhor, o descanso eterno" },
    { band: "Penitência", verse: "Por minha culpa, minha tão grande culpa" },
  ],
  ankh: [
    { band: "Eterno", verse: "Ankh, a chave da vida" },
    { band: "Necrópole", verse: "Vale dos Reis, Egito" },
  ],
};

export function pickMetalCopy(subject: SubjectId, seed: number): MetalCopy {
  const options = COPY[subject];
  return options[seed % options.length];
}

/** Troca so os textos que ainda sao sugestao; o que a pessoa escreveu fica. */
export function followSubject(
  current: MetalCopy,
  subject: SubjectId,
  seed: number,
): MetalCopy {
  const next = pickMetalCopy(subject, seed);
  const all = Object.values(COPY).flat();
  return {
    band: all.some((copy) => copy.band === current.band)
      ? next.band
      : current.band,
    verse: all.some((copy) => copy.verse === current.verse)
      ? next.verse
      : current.verse,
  };
}

export function pickMetalDesign(
  seed: number,
  current?: MetalDesign,
): MetalDesign {
  const random = createRandom(seed + 666);
  const pick = <T>(items: readonly T[]) =>
    items[Math.floor(random() * items.length)];
  const keep = (key: MetalPinKey) => current?.pinned.includes(key) ?? false;

  // O desenho grande e a melhor composicao: sai mais.
  const randomLayout = pick([METAL_LAYOUTS[2], ...METAL_LAYOUTS]).id;
  const layout = current && keep("layout") ? current.layout : randomLayout;
  const randomSubject = pick(SUBJECTS).id;
  // Vermelho e osso sao a cara do estilo: saem mais.
  const palette = pick([
    METAL_PALETTES[0],
    METAL_PALETTES[1],
    ...METAL_PALETTES,
  ]).id;
  const subject = current && keep("subject") ? current.subject : randomSubject;
  // Cruz e ankh sao altos e pedem raios em volta; as luas ficariam cobertas.
  const sigil =
    subject === "cross" || subject === "ankh"
      ? "halo"
      : pick(SIGILS.slice(0, 4)).id;
  const copy = pickMetalCopy(subject, seed);
  const keepsText = current !== undefined && keep("text");

  return {
    band: keepsText ? current.band : copy.band,
    verse: keepsText ? current.verse : copy.verse,
    layout,
    subject,
    photoId: current?.photoId ?? null,
    sigil: current && keep("sigil") ? current.sigil : sigil,
    wings: subject === "skull" && random() < 0.6,
    // Vazada, a letra se perde no desenho que passa por tras dela.
    fill: layout === "logo" && random() < 0.3 ? "outline" : "solid",
    palette: current && keep("palette") ? current.palette : palette,
    thorns: current?.thorns ?? 2,
    wear: current?.wear ?? 1,
    pinned: current?.pinned ?? [],
    offsets: {},
  };
}
