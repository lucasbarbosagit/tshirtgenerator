/** Letreiros prontos: a pessoa troca as palavras e as duas cores. */
export const LETTERINGS = [
  { id: "stack", label: "Bloco", lines: ["Ainda", "bem que", "não fui"], title: [0, 1, 2] },
  { id: "overlay", label: "Assinado", lines: ["Segunda", "outra vez"], title: [0, 1] },
  { id: "varsity", label: "Colegial", lines: ["Interior", "campeões de nada", "2004"], title: [0] },
  { id: "echo", label: "Eco", lines: ["Insônia"], title: [0] },
  { id: "sliced", label: "Cortado", lines: ["Colapso", "volto em cinco minutos"], title: [0] },
  { id: "tape", label: "Fita", lines: ["Não perturbe", "estou pensando"], title: [0, 1] },
  { id: "gothic", label: "Gótico", lines: ["Saudade", "a room with no door"], title: [0] },
  { id: "extrude", label: "Sombra", lines: ["Fim de", "semana"], title: [0, 1] },
  { id: "wave", label: "Onda", lines: ["Maresia", "nada urgente"], title: [0] },
  { id: "seal", label: "Selo", lines: ["Clube dos cansados", "fundado ontem", "Zzz"], title: [2] },
  { id: "headline", label: "Manchete", lines: ["Nothing", "happened", "a calm day, sources say"], title: [0, 1] },
  { id: "hollow", label: "Vazado", lines: ["Tarde", "demais"], title: [0, 1] },
  { id: "sign", label: "Letreiro", lines: ["Boa noite", "e boa sorte"], title: [0] },
] as const satisfies readonly {
  id: string;
  label: string;
  lines: readonly string[];
  /** Linhas que dividem entre si o titulo da arte. */
  title: readonly number[];
}[];
export type LetteringId = (typeof LETTERINGS)[number]["id"];
export const LETTERING_IDS = LETTERINGS.map(({ id }) => id);

export const LINE_LIMIT = 28;
/** Linhas do maior modelo mais as que ficam guardadas ao trocar de modelo. */
export const MAX_LINES = 5;
/** Um titulo de tres linhas ainda cabe inteiro em uma so. */
export const STORED_LINE_LIMIT = LINE_LIMIT * 3 + 2;

export const findLettering = (id: LetteringId) =>
  LETTERINGS.find((item) => item.id === id) ?? LETTERINGS[0];

/** O titulo da arte nas linhas do modelo; as outras linhas ficam vazias. */
export function splitTitle(id: LetteringId, title: string): string[] {
  const words = title.trim().split(/\s+/).filter(Boolean);
  const { lines, title: slots } = findLettering(id);
  const used = Math.min(slots.length, words.length);
  const total = words.join("").length;
  const rows: string[][] = Array.from({ length: used }, () => []);
  let count = 0;
  words.forEach((word, i) => {
    // Cada linha leva uma parte parecida das letras, e pelo menos uma palavra.
    const wanted = Math.floor(((count + word.length / 2) / total) * used);
    const last = rows.findLastIndex((row) => row.length > 0);
    const left = words.length - i;
    const row = Math.max(
      used - left,
      Math.min(wanted, last + 1, used - 1),
      last,
      0,
    );
    rows[Math.min(row, used - 1)].push(word);
    count += word.length;
  });
  const slotOf = new Map<number, number>(slots.map((slot, i) => [slot, i]));
  return lines.map((_, i) => {
    const row = slotOf.get(i);
    return row === undefined ? "" : (rows[row]?.join(" ") ?? "");
  });
}

/**
 * As mesmas palavras em outro modelo: o titulo se divide de novo e as frases
 * menores vao para as linhas livres. As que nao cabem ficam no fim da lista.
 */
export function moveLines(
  from: LetteringId,
  to: LetteringId,
  lines: readonly string[],
): string[] {
  if (from === to) return [...lines];
  const isTitle = (id: LetteringId, i: number) =>
    (findLettering(id).title as readonly number[]).includes(i);
  const filled = (keep: boolean) =>
    lines.filter((line, i) => line.trim() && isTitle(from, i) === keep);
  const notes = filled(false);
  const moved = splitTitle(to, filled(true).join(" ")).map((line, i) =>
    isTitle(to, i) ? line : (notes.shift() ?? ""),
  );
  return [...moved, ...notes].slice(0, MAX_LINES);
}
