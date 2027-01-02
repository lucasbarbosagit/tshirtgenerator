import { useSyncExternalStore } from "react";

export type View = "home" | "gallery" | "editor";

const HASHES: Record<View, string> = {
  home: "#inicio",
  gallery: "#galeria",
  editor: "#editor",
};

function subscribe(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}

function getView(): View {
  const { hash } = window.location;
  if (hash === HASHES.editor) return "editor";
  return hash === HASHES.gallery ? "gallery" : "home";
}

/** A tela fica no endereco: voltar e recarregar funcionam como esperado. */
export function useHashView() {
  const view = useSyncExternalStore(subscribe, getView);
  return {
    view,
    open: (next: View) => {
      window.location.hash = HASHES[next];
    },
  };
}
