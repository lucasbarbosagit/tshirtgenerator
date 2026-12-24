import { type GalleryEntry, type GeneratorState } from "./types";

const UNDO_LIMIT = 50;
const HISTORY_LIMIT = 14;
const COALESCE_MS = 800;

export interface DesignStore {
  past: GeneratorState[];
  present: GeneratorState;
  future: GeneratorState[];
  gallery: GalleryEntry[];
  lastTag: string | null;
  lastAt: number;
}

export type DesignAction =
  | {
      type: "edit";
      update: (state: GeneratorState) => GeneratorState;
      /** Edicoes seguidas com a mesma tag viram um unico passo de desfazer. */
      tag?: string;
      at: number;
    }
  | { type: "select-layer"; layerId: GeneratorState["selectedLayerId"] }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "restore"; id: string }
  | { type: "toggle-favorite"; id: string }
  | { type: "remove"; id: string };

/** Mantem a arte atual na galeria; favoritos nunca sao descartados. */
function syncGallery(
  gallery: GalleryEntry[],
  present: GeneratorState,
): GalleryEntry[] {
  const exists = gallery.some((entry) => entry.id === present.designId);
  const next = exists
    ? gallery.map((entry) =>
        entry.id === present.designId ? { ...entry, state: present } : entry,
      )
    : [{ id: present.designId, state: present, favorite: false }, ...gallery];

  let regular = 0;
  return next.filter((entry) => {
    if (entry.favorite) return true;
    regular += 1;
    return regular <= HISTORY_LIMIT || entry.id === present.designId;
  });
}

export function createStore(
  present: GeneratorState,
  gallery: GalleryEntry[] = [],
): DesignStore {
  return {
    past: [],
    present,
    future: [],
    gallery: syncGallery(gallery, present),
    lastTag: null,
    lastAt: 0,
  };
}

function commit(
  store: DesignStore,
  present: GeneratorState,
  tag: string | null,
  at: number,
): DesignStore {
  if (present === store.present) return store;
  const coalesce =
    tag !== null &&
    tag === store.lastTag &&
    (tag.startsWith("drag:") || at - store.lastAt < COALESCE_MS);
  return {
    past: coalesce
      ? store.past
      : [...store.past, store.present].slice(-UNDO_LIMIT),
    present,
    future: [],
    gallery: syncGallery(store.gallery, present),
    lastTag: tag,
    lastAt: at,
  };
}

function travel(
  store: DesignStore,
  target: GeneratorState,
  past: GeneratorState[],
  future: GeneratorState[],
): DesignStore {
  const present = {
    ...target,
    selectedLayerId: store.present.selectedLayerId,
  };
  return {
    past,
    present,
    future,
    gallery: syncGallery(store.gallery, present),
    lastTag: null,
    lastAt: 0,
  };
}

export function designReducer(
  store: DesignStore,
  action: DesignAction,
): DesignStore {
  switch (action.type) {
    case "edit":
      return commit(
        store,
        action.update(store.present),
        action.tag ?? null,
        action.at,
      );
    case "select-layer":
      return {
        ...store,
        present: { ...store.present, selectedLayerId: action.layerId },
      };
    case "undo": {
      const target = store.past.at(-1);
      if (!target) return store;
      return travel(store, target, store.past.slice(0, -1), [
        store.present,
        ...store.future,
      ]);
    }
    case "redo": {
      const [target, ...rest] = store.future;
      if (!target) return store;
      return travel(store, target, [...store.past, store.present], rest);
    }
    case "restore": {
      const entry = store.gallery.find((item) => item.id === action.id);
      if (!entry || entry.id === store.present.designId) return store;
      return commit(store, entry.state, null, 0);
    }
    case "toggle-favorite":
      return {
        ...store,
        gallery: store.gallery.map((entry) =>
          entry.id === action.id
            ? { ...entry, favorite: !entry.favorite }
            : entry,
        ),
      };
    case "remove":
      if (action.id === store.present.designId) return store;
      return {
        ...store,
        gallery: store.gallery.filter((entry) => entry.id !== action.id),
      };
  }
}
