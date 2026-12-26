import { type ImageId } from "./print/imagery";

/** Palavras que levam a cada escolha; a primeira que aparecer vence. */
export type Vocabulary<T extends string = string> = readonly (readonly [
  T,
  RegExp,
])[];

export function find<T extends string>(text: string, vocabulary: Vocabulary<T>) {
  return vocabulary.find(([, pattern]) => pattern.test(text))?.[0] ?? null;
}

export const labelOf = (
  items: readonly { id: string; label: string }[],
  id: string | null | undefined,
) => items.find((item) => item.id === id)?.label;

/** Tira o que nao foi pedido, para nao apagar o padrao do estilo. */
export function onlyAsked<T extends Record<string, unknown>>(choices: T) {
  return Object.fromEntries(
    Object.entries(choices).filter(([, value]) => value !== null),
  ) as { [K in keyof T]?: NonNullable<T[K]> };
}

export const IMAGES: Vocabulary<ImageId> = [
  ["skull", /\b(caveiras?|cranios?|esqueletos?)\b/],
  ["tower", /\b(predios?|torres?|cidades?|concreto|arquitetura|edificios?|urban[oa]s?)\b/],
  ["eye", /\b(olhos?|olhar|visao)\b/],
  ["flower", /\b(flor(es)?|dalias?|floral)\b/],
  ["chain", /\b(correntes?|elos?)\b/],
  ["peaks", /\b(montanhas?|picos?|serras?|lua)\b/],
];

export const IMAGE_LABELS: Record<ImageId, string> = {
  skull: "Caveira",
  tower: "Prédio",
  eye: "Olho",
  flower: "Flor",
  chain: "Corrente",
  peaks: "Montanha",
};
