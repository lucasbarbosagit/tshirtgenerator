/** Todas as formas de quebrar as palavras em linhas, sem trocar a ordem. */
export function* breakings(words: string[]): Generator<string[]> {
  const gaps = Math.min(words.length - 1, 11);
  for (let mask = 0; mask < 1 << gaps; mask += 1) {
    const lines = [words[0]];
    for (let i = 1; i < words.length; i += 1) {
      if (i <= gaps && mask & (1 << (i - 1))) lines.push(words[i]);
      else lines[lines.length - 1] += ` ${words[i]}`;
    }
    yield lines;
  }
}

export function wrap(text: string, width: number, set: (line: string) => number) {
  const lines: string[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const last = lines[lines.length - 1];
    if (last !== undefined && set(`${last} ${word}`) <= width) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else {
      lines.push(word);
    }
  }
  return lines;
}
