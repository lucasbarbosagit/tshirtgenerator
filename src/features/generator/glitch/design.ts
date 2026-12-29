import { findPalette, getContrast, inkForWhite } from "../customColor";
import { getFontPool, type TitleFont } from "../letters/titleFonts";
import { createRandom } from "../random";
import { type Fabric } from "../shirtColors";
import { type PartEdit } from "../types";

export const GLITCH_LAYOUTS = [
  { id: "face", label: "Rosto" },
  { id: "behind", label: "Título atrás" },
  { id: "seals", label: "Selos" },
  { id: "poster", label: "Pôster" },
] as const;
export type GlitchLayout = (typeof GLITCH_LAYOUTS)[number]["id"];

export const GLITCH_SUBJECTS = [
  { id: "verus", label: "Imperador" },
  { id: "goddess", label: "Deusa" },
  { id: "skull", label: "Caveira" },
  { id: "heart", label: "Coração" },
  { id: "sport", label: "Carro" },
  { id: "hands", label: "Mãos" },
  { id: "redhead", label: "Ruiva" },
  { id: "blonde", label: "Loira" },
  { id: "brunette", label: "Morena" },
] as const;
export type GlitchSubject = (typeof GLITCH_SUBJECTS)[number]["id"];

/**
 * Figuras preparadas por scripts/make-glitch.py, com largura sobre altura.
 * `isFloating`: a figura tem a base inteira, entao nao escorre. `calm`: altura
 * dos olhos, que quase nao se rasga.
 */
export const GLITCH_FILES: Record<
  GlitchSubject,
  { base: string; ratio: number; isFloating?: boolean; calm?: readonly [number, number] }
> = {
  verus: { base: "/figures/verus-glitch", ratio: 1114 / 1747, calm: [0.36, 0.56] },
  goddess: { base: "/figures/goddess-glitch", ratio: 1243 / 1746, calm: [0.34, 0.56] },
  skull: { base: "/figures/skull-glitch", ratio: 1129 / 1442, calm: [0.2, 0.52] },
  heart: { base: "/figures/heart-glitch", ratio: 918 / 1346, isFloating: true },
  sport: { base: "/figures/sport-glitch", ratio: 1750 / 892, isFloating: true },
  hands: { base: "/figures/hands-glitch", ratio: 1368 / 1750 },
  redhead: { base: "/figures/girl-red-glitch", ratio: 1235 / 1750, calm: [0.12, 0.36] },
  blonde: { base: "/figures/girl-blonde-glitch", ratio: 1588 / 1750, calm: [0.14, 0.4] },
  brunette: { base: "/figures/girl-dark-glitch", ratio: 1716 / 1750, calm: [0.14, 0.46] },
};

export const GLITCH_GIRLS: readonly GlitchSubject[] = ["brunette", "redhead", "blonde"];

export const getFittingLayouts = (subject: GlitchSubject): readonly GlitchLayout[] =>
  subject === "sport"
    ? ["seals"]
    : GLITCH_GIRLS.includes(subject)
      ? ["poster", "behind", "face"]
      : subject === "heart"
        ? ["seals", "poster", "behind"]
        : ["face", "behind", "poster", "seals"];

export const GLITCH_FORCES = [
  { value: 1, label: "Leve" },
  { value: 2, label: "Média" },
  { value: 3, label: "Forte" },
];

export const GLITCH_TONES = [
  { id: "english", label: "Em inglês" },
  { id: "portuguese", label: "Em português" },
] as const;
export type GlitchTone = (typeof GLITCH_TONES)[number]["id"];

export interface GlitchPalette {
  id: string;
  label: string;
  /** As duas cores fora de registro. */
  left: string;
  right: string;
  bone: string;
  /** Titulo na primeira cor, em vez de claro. */
  hasColorTitle?: boolean;
}

export const GLITCH_PALETTES: GlitchPalette[] = [
  { id: "signal", label: "Ciano e magenta", left: "#17cfe0", right: "#ff2a8a", bone: "#efeeea" },
  { id: "alert", label: "Vermelho", left: "#e8231c", right: "#7c1512", bone: "#efeeea", hasColorTitle: true },
  { id: "acid", label: "Verde e roxo", left: "#8be01f", right: "#8a3dff", bone: "#ecefe6" },
  { id: "warning", label: "Amarelo", left: "#ffd60a", right: "#ff5a1f", bone: "#f1efe6", hasColorTitle: true },
  { id: "violet", label: "Roxo e azul", left: "#8f5bff", right: "#2fa8ff", bone: "#eeecf4" },
  { id: "gray", label: "Cinza", left: "#a6a6a6", right: "#7b7b7b", bone: "#efeeea" },
];

export function getGlitchPalette(id: string, fabric: Fabric) {
  const inks = findPalette(GLITCH_PALETTES, id, (left) => ({
    ...GLITCH_PALETTES[0],
    id: left,
    label: "Outra cor",
    left,
    right: "#7a7a7a",
  }));
  if (fabric === "dark") {
    return { ...inks, accent: inks.left, gap: "#0b0b0b", dim: "#6f6e6a" };
  }
  // Atras da figura as cores saem puras; so o texto miudo precisa de contraste.
  const isPale = getContrast(inks.left, "#ffffff") < 2.4;
  return {
    ...inks,
    accent: inkForWhite(isPale ? inks.right : inks.left),
    hasColorTitle: inks.hasColorTitle && !isPale,
    bone: "#17171a",
    gap: "#ffffff",
    dim: "#8f8e8a",
  };
}
export type GlitchInks = ReturnType<typeof getGlitchPalette>;

export const GLITCH_PIN_KEYS = ["text", "layout", "subject", "font", "palette"] as const;
export type GlitchPinKey = (typeof GLITCH_PIN_KEYS)[number];

export const GLITCH_TEXT_LIMITS = { title: 18, verse: 80 };

export interface GlitchDesign {
  title: string;
  verse: string;
  tone: GlitchTone;
  layout: GlitchLayout;
  subject: GlitchSubject;
  photoId: string | null;
  font: TitleFont;
  palette: string;
  /** Quanto a figura se rasga, de 1 a 3. */
  force: number;
  wear: number;
  pinned: GlitchPinKey[];
  offsets: Partial<Record<GlitchLayout, Partial<Record<string, PartEdit>>>>;
}

interface GlitchCopy {
  title: string;
  verse: string;
}
const copy = (title: string, verse: string): GlitchCopy => ({ title, verse });

const from = (items: GlitchCopy[], start: number) => [
  ...items.slice(start),
  ...items.slice(0, start),
];
/** As tres garotas dividem as frases; cada uma comeca em um ponto da lista. */
const forGirls = (items: GlitchCopy[]) => ({
  brunette: items,
  redhead: from(items, 2),
  blonde: from(items, 4),
});

// Fatos e avisos de maquina, ditos do jeito que a maquina diria.
const COPY: Record<GlitchTone, Record<GlitchSubject, GlitchCopy[]>> = {
  english: {
    verus: [
      copy("Persona", "The mask an actor wore on the Roman stage"),
      copy("Collapse", "Western Roman Empire, 27 BC to 476 AD"),
      copy("Corrupted", "The file exists, but the image is gone"),
      copy("Latency", "The delay between what happens and what you see"),
      copy("Distortion", "Signal lost in transmission"),
    ],
    goddess: [
      copy("Static", "Part of the static on an old TV is left over from the Big Bang"),
      copy("Echo", "She could only repeat the last words she heard"),
      copy("Idol", "An image made to be worshipped"),
      copy("Artifact", "A mark left by the machine that was never in the scene"),
      copy("Memory", "Not enough memory to open this file"),
    ],
    skull: [
      copy("Fatal error", "The program stopped and did not say why"),
      copy("Blackout", "All systems down"),
      copy("Overload", "Too many requests. Try again later"),
      copy("Deleted", "This item cannot be recovered"),
      copy("Game over", "Insert coin to continue"),
    ],
    heart: [
      copy("Heartbeat", "One hundred thousand beats a day"),
      copy("Arrhythmia", "When the heart loses count"),
      copy("No signal", "Check the connection and try again"),
      copy("Overheat", "Let it cool down before restarting"),
    ],
    sport: [
      copy("Crashed", "The black box remembers the impact"),
      copy("Overdrive", "More speed at fewer turns of the engine"),
      copy("Redline", "The point where the engine starts to break"),
      copy("Blind spot", "What the mirror does not show"),
    ],
    hands: [
      copy("Request", "Sent. Waiting for an answer"),
      copy("Connection", "Searching for a network"),
      copy("Timeout", "The server took too long to respond"),
      copy("Loading", "Please wait"),
    ],
    ...forGirls([
      copy("Offline", "Last seen yesterday at 3:33"),
      copy("Low battery", "1% remaining"),
      copy("Unread", "Seen, but not answered"),
      copy("Muted", "Notifications are silenced"),
      copy("Blocked", "You can no longer message this account"),
      copy("Incognito", "Nothing here will be saved"),
    ]),
  },
  portuguese: {
    verus: [
      copy("Persona", "A máscara que o ator usava no teatro romano"),
      copy("Colapso", "Império Romano do Ocidente, 27 a.C. a 476 d.C."),
      copy("Corrompido", "O arquivo existe, mas a imagem se perdeu"),
      copy("Latência", "O atraso entre o que acontece e o que você vê"),
      copy("Distorção", "Sinal perdido na transmissão"),
    ],
    goddess: [
      copy("Estática", "Parte do chiado da TV antiga é resto do Big Bang"),
      copy("Eco", "Só podia repetir as últimas palavras que ouvia"),
      copy("Ídolo", "Imagem feita para ser adorada"),
      copy("Memória", "Memória insuficiente para abrir este arquivo"),
    ],
    skull: [
      copy("Erro fatal", "O programa parou e não disse por quê"),
      copy("Apagão", "Todos os sistemas fora do ar"),
      copy("Sobrecarga", "Muitas tentativas. Volte mais tarde"),
      copy("Excluído", "Este item não pode ser recuperado"),
    ],
    heart: [
      copy("Pulso", "Cem mil batidas por dia"),
      copy("Arritmia", "Quando o coração perde a conta"),
      copy("Sem sinal", "Verifique a conexão e tente de novo"),
      copy("Curto", "Desligue antes de mexer"),
    ],
    sport: [
      copy("Colisão", "A caixa-preta guarda o impacto"),
      copy("Ponto cego", "O que o retrovisor não mostra"),
      copy("Giro máximo", "Daqui em diante o motor começa a quebrar"),
    ],
    hands: [
      copy("Pedido", "Enviado. Aguardando resposta"),
      copy("Conexão", "Procurando uma rede"),
      copy("Carregando", "Aguarde um momento"),
    ],
    ...forGirls([
      copy("Offline", "Vista por último ontem às 3:33"),
      copy("Sem bateria", "Resta 1%"),
      copy("Não lida", "Visualizada e não respondida"),
      copy("Silenciada", "As notificações estão desligadas"),
      copy("Bloqueado", "Você não pode mais enviar mensagens"),
      copy("Anônima", "Nada aqui será salvo"),
    ]),
  },
};
const ALL_COPY = Object.values(COPY).flatMap((tone) => Object.values(tone).flat());

/** Atras da figura some um pedaco do meio: a palavra precisa ser comprida. */
const fitsBehind = (title: string) => {
  const { length } = title.trim();
  return length >= 7 && length <= 9;
};

export function pickGlitchCopy(
  subject: GlitchSubject,
  tone: GlitchTone,
  seed: number,
  layout?: GlitchLayout,
) {
  const all = COPY[tone][subject];
  const long = layout === "behind" ? all.filter(({ title }) => fitsBehind(title)) : [];
  const options = long.length > 0 ? long : all;
  return options[seed % options.length];
}

/** Troca so os textos que ainda sao sugestao; o que a pessoa escreveu fica. */
export function followSubject(current: GlitchDesign, subject: GlitchSubject, seed: number): GlitchCopy {
  const next = pickGlitchCopy(subject, current.tone, seed);
  const isOurs = (key: keyof GlitchCopy) => ALL_COPY.some((item) => item[key] === current[key]);
  return {
    title: isOurs("title") ? next.title : current.title,
    verse: isOurs("verse") ? next.verse : current.verse,
  };
}

/** Sugestao na lingua pedida; repetir a mesma traz a seguinte. */
export function suggestGlitchCopy(design: GlitchDesign, tone: GlitchTone) {
  const shown = COPY[tone][design.subject].findIndex(({ title }) => title === design.title);
  return { tone, ...pickGlitchCopy(design.subject, tone, shown + 1) };
}

export const fitLayoutToTitle = (layout: GlitchLayout, title: string): GlitchLayout =>
  layout === "behind" && !fitsBehind(title) ? "face" : layout;

/** Combinacao da vez: passeia pelas composicoes e pelas figuras ao mesmo tempo. */
export function pickPair(turn: number): { layout: GlitchLayout; subject: GlitchSubject } {
  const layout = GLITCH_LAYOUTS[turn % GLITCH_LAYOUTS.length].id;
  const subjects = GLITCH_SUBJECTS.map(
    (_, i) => GLITCH_SUBJECTS[(turn * 4 + i) % GLITCH_SUBJECTS.length].id,
  );
  const subject = subjects.find((id) => getFittingLayouts(id).includes(layout)) ?? subjects[0];
  return { layout, subject };
}

/** O titulo alto pede letra estreita; largo, ele ficaria esmagado. */
export const fitFont = (layout: GlitchLayout, font: TitleFont): TitleFont =>
  layout === "behind" ? "condensed" : font;

export function pickGlitchDesign(seed: number, current?: GlitchDesign): GlitchDesign {
  const random = createRandom(seed + 404);
  const pick = <T>(items: readonly T[]) => items[Math.floor(random() * items.length)];
  const keep = (key: GlitchPinKey) => current?.pinned.includes(key) ?? false;

  const [forSubject, forLayout] = [random(), random()];
  const at = <T>(items: readonly T[], roll: number) => items[Math.floor(roll * items.length)];
  const subject =
    current && keep("subject") ? current.subject : at(GLITCH_SUBJECTS, forSubject).id;
  // Ciano e magenta e a cara do estilo: sai mais.
  const palette = pick([GLITCH_PALETTES[0], GLITCH_PALETTES[0], ...GLITCH_PALETTES]).id;
  const drawn = pick(getFontPool("glitch"));
  const tone = current?.tone ?? "english";
  const wanted =
    current && keep("layout") ? current.layout : at(getFittingLayouts(subject), forLayout);
  const text = current && keep("text") ? current : pickGlitchCopy(subject, tone, seed, wanted);
  const layout =
    current && keep("layout") ? wanted : fitLayoutToTitle(wanted, text.title);

  return {
    title: text.title,
    verse: text.verse,
    tone,
    layout,
    subject,
    photoId: current?.photoId ?? null,
    font: current && keep("font") ? current.font : fitFont(layout, drawn),
    palette: current && keep("palette") ? current.palette : palette,
    force: current?.force ?? 2,
    wear: current?.wear ?? 0,
    pinned: current?.pinned ?? [],
    offsets: {},
  };
}
