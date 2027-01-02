import { type GeneratorState } from "../types";
import { canShare, createShareLink } from "./shareLink";

/** No celular abre o menu de envio do aparelho; no computador, copia. */
const hasShareMenu = () =>
  "share" in navigator && window.matchMedia("(pointer: coarse)").matches;

const isCancel = (error: unknown) =>
  error instanceof DOMException && error.name === "AbortError";

/** Entrega o link da arte; devolve o aviso para mostrar. */
export async function shareArt(state: GeneratorState): Promise<string> {
  if (!canShare(state)) {
    return "Esta arte tem uma foto sua, que não cabe em link. Baixe o PNG para mandar.";
  }
  const link = createShareLink(state);
  try {
    if (hasShareMenu()) {
      await navigator.share({ title: "Estampa no Estampaí", url: await link });
      return "";
    }
    // A promessa vai dentro do item: o Safari so copia durante o clique.
    const text = link.then((url) => new Blob([url], { type: "text/plain" }));
    await navigator.clipboard.write([new ClipboardItem({ "text/plain": text })]);
    return "Link copiado. Quem abrir vê esta arte e pode editar uma cópia.";
  } catch (error) {
    if (isCancel(error)) return "";
    console.error(error);
    return "Não foi possível copiar o link";
  }
}
