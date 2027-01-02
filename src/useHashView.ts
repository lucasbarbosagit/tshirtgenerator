import { useSyncExternalStore } from "react";
import { SHARE_PREFIX } from "./features/generator/share/shareLink";

export type View = "home" | "gallery" | "editor" | "shared";

const HASHES: Record<Exclude<View, "shared">, string> = {
  home: "#inicio",
  gallery: "#galeria",
  editor: "#editor",
};

function subscribe(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}

const getHash = () => window.location.hash;

function getView(hash: string): View {
  if (hash.startsWith(SHARE_PREFIX)) return "shared";
  if (hash === HASHES.editor) return "editor";
  return hash === HASHES.gallery ? "gallery" : "home";
}

/** A tela fica no endereco: voltar e recarregar funcionam como esperado. */
export function useHashView() {
  const hash = useSyncExternalStore(subscribe, getHash);
  return {
    hash,
    view: getView(hash),
    open: (next: keyof typeof HASHES) => {
      window.location.hash = HASHES[next];
    },
  };
}
