import { useSyncExternalStore } from "react";

export type View = "home" | "editor";

const EDITOR_HASH = "#editor";

function subscribe(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}

const getView = (): View =>
  window.location.hash === EDITOR_HASH ? "editor" : "home";

/** A tela fica no endereco: voltar e recarregar funcionam como esperado. */
export function useHashView() {
  const view = useSyncExternalStore(subscribe, getView);
  return {
    view,
    openEditor: () => {
      window.location.hash = EDITOR_HASH;
    },
  };
}
