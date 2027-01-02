import { randomSeed, showMainArt } from "../presets";
import { type Subject } from "../styleModule";
import { STYLES } from "../styles";
import { type Designs, type GeneratorState, type StyleId } from "../types";
import { find, labelOf } from "../vocabulary";
import { createDesign } from "./createOptions";
import { MIXED_STYLES } from "./homeStyles";
import { createBrief } from "./parsePrompt";

// Os cadeados filtram, nao forcam: o sorteio roda com as regras de cada estilo
// ate sair uma arte que tenha o que foi travado. Assim nenhuma trava cria uma
// combinacao que o estilo nao faria sozinho.

/** O que a pessoa trava; o estilo ela escolhe na barra do topo. */
export type LockId = "subject" | "text" | "color";
export type Locks = Readonly<Record<LockId | "style", boolean>>;

export const NO_LOCKS: Locks = {
  style: false,
  subject: false,
  text: false,
  color: false,
};

/** O que a pessoa ve e pode travar em uma arte. */
export interface ArtFacts {
  style: StyleId;
  subject: Subject;
  title: string;
  phrase: string;
  palette: string;
  paletteLabel: string;
  layout: string;
}

function readFacts<K extends StyleId>(designs: Designs, id: K): ArtFacts {
  const design = designs[id];
  const { getLayout, getSubject, palettes, prompt } = STYLES[id];
  const readText = (field: string) => {
    const value: unknown = Object.entries(design).find(([key]) => key === field)?.[1];
    return typeof value === "string" ? value : "";
  };
  return {
    style: id,
    subject: getSubject(design),
    title: readText(prompt.titleField),
    phrase: readText(prompt.phraseField),
    palette: design.palette,
    paletteLabel: labelOf(palettes, design.palette) ?? "Sua cor",
    layout: getLayout(design),
  };
}

export function getFacts(state: GeneratorState): ArtFacts {
  const main = showMainArt(state);
  return readFacts(main, main.style);
}

/** Duas artes com a mesma assinatura parecem a mesma. */
export const getSignature = ({
  style,
  subject,
  layout,
  title,
  palette,
}: ArtFacts) => [style, subject.id, layout, title, palette].join("|");

const COLOR_FAMILIES = [
  "vermelho",
  "laranja",
  "amarelo",
  "verde",
  "azul",
  "roxo",
  "rosa",
  "cinza",
  "preto e branco",
];

/** A mesma cor tem um nome em cada estilo; as palavras da busca fazem a ponte. */
const getFamilies = ({ style, palette }: ArtFacts) =>
  COLOR_FAMILIES.filter(
    (word) => find(word, STYLES[style].prompt.colors) === palette,
  );

function isSameColor(a: ArtFacts, b: ArtFacts) {
  if (a.style === b.style) return a.palette === b.palette;
  const families = getFamilies(b);
  return getFamilies(a).some((family) => families.includes(family));
}

const fits = (next: ArtFacts, current: ArtFacts, locks: Locks) =>
  (!locks.style || next.style === current.style) &&
  (!locks.subject || next.subject.id === current.subject.id) &&
  (!locks.text ||
    (next.title === current.title && next.phrase === current.phrase)) &&
  (!locks.color || isSameColor(next, current));

/**
 * A frase foi escrita para a figura, e a figura e do estilo: travar uma trava as
 * de tras; soltar uma solta as da frente. A cor vale em qualquer estilo.
 */
export function toggleLock(locks: Locks, id: LockId): Locks {
  const isOn = !locks[id];
  if (id === "color") return { ...locks, color: isOn };
  const text = id === "text" ? isOn : isOn && locks.text;
  const subject = id === "subject" ? isOn : isOn || locks.subject;
  return { ...locks, style: subject, subject, text };
}

/** Sorteios por vez; com tudo travado, acha quase sempre bem antes disso. */
const TRIES = 1500;

/**
 * Outra arte com o que esta travado, diferente das que ja sairam. Devolve null
 * quando os cadeados nao deixam mais nenhuma.
 */
export function shuffle(
  current: GeneratorState,
  locks: Locks,
  seen: readonly GeneratorState[],
): GeneratorState | null {
  const facts = getFacts(current);
  const used = new Set([current, ...seen].map((state) => getSignature(getFacts(state))));
  // Estilo seguido do mesmo estilo parece que nada mudou. Com a cor travada ele
  // entra, porque algumas cores so existem em um estilo.
  const styles = locks.style
    ? [facts.style]
    : MIXED_STYLES.filter((id) => locks.color || id !== facts.style);
  const start = randomSeed();
  for (let i = 0; i < TRIES; i++) {
    const style = styles[(start + i) % styles.length];
    const state = createDesign(createBrief(style), randomSeed(), randomSeed());
    const next = getFacts(state);
    if (fits(next, facts, locks) && !used.has(getSignature(next))) return state;
  }
  // As ja vistas podem voltar; a que esta na tela, nao.
  return seen.length > 0 ? shuffle(current, locks, []) : null;
}

/** Primeira arte do embaralhador. */
export const drawFirst = (style: StyleId | null) =>
  createDesign(
    createBrief(style ?? MIXED_STYLES[randomSeed() % MIXED_STYLES.length]),
    randomSeed(),
    randomSeed(),
  );
