import { LETTERS, type LetterId } from "./index";
import { setText, type Setting } from "./setText";
import { drawLettering } from "./thorns";

// Colecao unica de letras para titulos. A pessoa pode usar qualquer uma em
// qualquer estilo; o sorteio e o aviso seguem a tabela FITS, no fim.

export const TITLE_FONTS = [
  { id: "thorns", label: "Espinhos" },
  { id: "gothic", label: "Gótica" },
  { id: "pirate", label: "Medieval" },
  { id: "germania", label: "Germânica" },
  { id: "engraved", label: "Gravada" },
  { id: "tall", label: "Serifada" },
  { id: "roman", label: "Romana" },
  { id: "serif", label: "Clássica" },
  { id: "condensed", label: "Estreita" },
  { id: "impact", label: "Impacto" },
  { id: "slab", label: "Cartaz" },
  { id: "heavy", label: "Pesada" },
  { id: "college", label: "Colegial" },
  { id: "grotesk", label: "Limpa" },
  { id: "wide", label: "Larga" },
  { id: "script", label: "Caneta" },
  { id: "brush", label: "Pincel" },
  { id: "lobster", label: "Letreiro" },
  { id: "groovy", label: "Anos 70" },
  { id: "disco", label: "Disco" },
  { id: "marker", label: "Marcador" },
  { id: "racing", label: "Corrida" },
  { id: "tubes", label: "Neon" },
  { id: "block", label: "Bloco" },
  { id: "tech", label: "Digital" },
  { id: "pixel", label: "Pixel" },
] as const satisfies readonly { id: LetterId | "thorns"; label: string }[];
export type TitleFont = (typeof TITLE_FONTS)[number]["id"];

/** Em maiusculas estas ficam ilegiveis. */
const MIXED_CASE: readonly TitleFont[] = ["gothic", "script", "brush", "lobster"];

/** Letreiro de espinhos como uma letra so, apoiada na linha de base. */
function setThorns(text: string, seed: number, thorns: number): Setting {
  const { path, box } = drawLettering(
    text.toUpperCase(),
    { x: 0, y: 0, w: 3000, h: 1500 },
    { seed, thorns },
  );
  const w = Math.round(box.w);
  const h = Math.round(box.h);
  let isX = true;
  const whole = path.replace(/-?[\d.]+/g, (value) => {
    const at = isX ? Number(value) - box.x : Number(value) - box.y - box.h;
    isX = !isX;
    return String(Math.round(at));
  });
  return {
    text,
    glyphs: path ? [{ char: "", path: whole, x: 0 }] : [],
    // As raizes passam da altura das letras, que e o que as composicoes medem.
    cap: h * 0.62,
    left: 0,
    right: w,
    top: -h,
    bottom: 0,
  };
}

export function setTitleText(
  text: string,
  font: TitleFont,
  { seed, thorns = 2, tracking = 0 }: { seed: number; thorns?: number; tracking?: number },
): Setting {
  if (font === "thorns") return setThorns(text, seed, thorns);
  return setText(
    MIXED_CASE.includes(font) ? text : text.toUpperCase(),
    LETTERS[font],
    tracking,
  );
}

/**
 * Assunto da arte, para saber que letra combina. "everyday" e frase engracada
 * ou do dia a dia: vale mais que a figura, porque letra gotica nela destoa.
 */
export type Theme =
  | "engraving"
  | "statue"
  | "symbol"
  | "text"
  | "gothic"
  | "glitch"
  | "everyday";

interface Fit {
  /** O sorteio so usa estas; quem repete sai mais. */
  best: readonly TitleFont[];
  /** Funcionam, mas so entram se a pessoa escolher. */
  fine: readonly TitleFont[];
}

/** Curadoria: o que nao esta aqui foge do estilo e gera um aviso. */
const FITS: Record<Theme, Fit> = {
  engraving: {
    best: ["pirate", "pirate", "germania"],
    fine: ["engraved", "gothic", "thorns", "tall", "roman"],
  },
  statue: {
    best: ["tall", "tall", "pirate"],
    fine: ["gothic", "thorns", "germania", "engraved", "roman", "serif"],
  },
  symbol: {
    best: ["tall", "tall", "pirate"],
    fine: ["gothic", "germania", "engraved", "thorns", "roman", "serif", "condensed", "slab"],
  },
  text: {
    best: ["pirate", "tall"],
    fine: ["gothic", "germania", "engraved", "thorns", "roman", "serif", "condensed", "impact", "slab", "heavy", "college", "grotesk", "wide"],
  },
  gothic: {
    // Os espinhos so sao sorteados aqui: sao a marca do estilo.
    best: ["thorns", "thorns", "pirate"],
    fine: ["gothic", "germania", "engraved", "tall", "roman"],
  },
  glitch: {
    best: ["block", "tech", "block", "condensed", "pixel"],
    fine: ["wide", "racing", "impact", "heavy", "grotesk", "slab"],
  },
  everyday: {
    best: ["slab", "heavy", "condensed"],
    fine: ["impact", "college", "grotesk", "wide", "serif", "tall", "groovy", "lobster", "brush", "marker"],
  },
};

export const getFontPool = (theme: Theme) => FITS[theme].best;

export const isOffStyle = (theme: Theme, font: TitleFont) =>
  !FITS[theme].best.includes(font) && !FITS[theme].fine.includes(font);

export const getFontLabel = (id: TitleFont) =>
  TITLE_FONTS.find((font) => font.id === id)?.label ?? id;

/** As que combinam, da melhor para a menos comum, e o resto da colecao. */
export function groupFonts(theme: Theme) {
  const { best, fine } = FITS[theme];
  const suited = [...new Set([...best, ...fine])];
  return {
    suited: suited.map((id) => ({ id, label: getFontLabel(id) })),
    others: TITLE_FONTS.filter(({ id }) => !suited.includes(id)),
  };
}
