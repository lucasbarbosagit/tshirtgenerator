// Um SVG aberto fora do app (ou desenhado em canvas) nao enxerga as fontes da
// pagina. Aqui elas viram data URI, apenas com os subconjuntos usados na arte.

const textCache = new Map<string, Promise<string>>();

function cached(url: string, load: (response: Response) => Promise<string>) {
  let result = textCache.get(url);
  if (!result) {
    result = fetch(url).then((response) => {
      if (!response.ok) throw new Error(`Fonte indisponivel: ${url}`);
      return load(response);
    });
    result.catch(() => textCache.delete(url));
    textCache.set(url, result);
  }
  return result;
}

export async function toDataUrl(response: Response) {
  const blob = await response.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Falha ao ler fonte"));
    reader.readAsDataURL(blob);
  });
}

function coversText(face: string, codePoints: Set<number>) {
  const ranges = /unicode-range:\s*([^;]+)/.exec(face)?.[1];
  if (!ranges) return true;
  return ranges.split(",").some((range) => {
    const [start, end = start] = range.trim().replace(/^U\+/i, "").split("-");
    const from = parseInt(start, 16);
    const to = parseInt(end, 16);
    return [...codePoints].some((point) => point >= from && point <= to);
  });
}

export async function buildEmbeddedFontCss(artMarkup: string) {
  const link = document.querySelector<HTMLLinkElement>(
    'link[rel="stylesheet"][href*="fonts.googleapis.com"]',
  );
  if (!link) throw new Error("Folha de fontes nao encontrada");

  const css = await cached(link.href, (response) => response.text());
  const textContent = artMarkup.replace(/<[^>]*>/g, "");
  const codePoints = new Set(
    [...textContent].map((char) => char.codePointAt(0) ?? 0),
  );
  const faces = (css.match(/@font-face\s*{[^}]*}/g) ?? []).filter((face) => {
    const family = /font-family:\s*'([^']+)'/.exec(face)?.[1];
    return (
      family !== undefined &&
      artMarkup.includes(`'${family}'`) &&
      coversText(face, codePoints)
    );
  });

  const embedded = await Promise.all(
    faces.map(async (face) => {
      const url = /url\(([^)]+)\)/.exec(face)?.[1];
      if (!url) return face;
      return face.replace(url, await cached(url, toDataUrl));
    }),
  );
  return embedded.join("\n");
}
