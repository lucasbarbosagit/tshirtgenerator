const VOWEL = /[aeiouáàâãéêíóôõúü]/;
const STRONG = /[aeoáàâãéêóôõ]/;
const ACCENTED = /[áâãéêíóôõú]/;

/** Indices de inicio e fim de cada nucleo vocalico. */
function findNuclei(word: string) {
  const nuclei: [number, number][] = [];
  let i = 0;
  while (i < word.length) {
    const isGlide =
      word[i] === "u" && /[qg]/.test(word[i - 1] ?? "") && VOWEL.test(word[i + 1] ?? "");
    if (!VOWEL.test(word[i]) || isGlide) {
      i += 1;
      continue;
    }
    const a = word[i];
    const b = word[i + 1] ?? "";
    const rest = word.slice(i + 2);
    // Ra-iz, a-in-da e ra-i-nha separam; pai, mui-to e cou-ve nao.
    const isSplit = /^(nh|[lmnrz]([^aeiouáàâãéêíóôõúü]|$))/.test(rest);
    const isFalling =
      ((STRONG.test(a) && /[iu]/.test(b)) || (/[iu]/.test(a) && /[iu]/.test(b) && a !== b)) &&
      !isSplit;
    const isNasal = /^(ã[eo]|õe)$/.test(a + b);
    // Fa-mí-lia: a palavra ja tem acento antes, entao o final e uma silaba so.
    const isRising =
      /[iu]/.test(a) && /[aeo]/.test(b) && /^s?$/.test(rest) && ACCENTED.test(word.slice(0, i));
    const size = isFalling || isNasal || isRising ? 2 : 1;
    nuclei.push([i, i + size]);
    i += size;
  }
  return nuclei;
}

/** Palavras das sugestoes em ingles, que a regra do portugues separaria errado. */
const ENGLISH: Record<string, string[]> = {
  overthinking: ["o", "ver", "think", "ing"],
};

/** Separa silabas em portugues: "gambiarra" vira gam, bi, ar, ra. */
export function splitSyllables(text: string): string[] {
  const word = text.toLowerCase();
  if (ENGLISH[word]) return ENGLISH[word];
  if (!/^\p{L}+$/u.test(word)) return [text];
  const nuclei = findNuclei(word);
  const cuts = [0];
  for (let i = 1; i < nuclei.length; i += 1) {
    const from = nuclei[i - 1][1];
    const to = nuclei[i][0];
    const between = word.slice(from, to);
    // "qu" e "gu" contam como a consoante inicial da silaba.
    const onset =
      /([bcdfgptv][lr]|[cln]h|[qg]u|[^aeiou])$/.exec(between)?.[0].length ?? 0;
    cuts.push(to - onset);
  }
  return cuts.map((cut, i) => text.slice(cut, cuts[i + 1] ?? text.length));
}
