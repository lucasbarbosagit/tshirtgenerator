import { useEffect, useReducer } from "react";
import { designReducer } from "./designStore";
import { loadStore, saveStore } from "./persistence";
import {
  createDefaultEdits,
  createDesignId,
  createInitialState,
  getLayoutName,
  randomSeed,
  withStylePreset,
} from "./presets";
import {
  type DesignEdits,
  type GeneratorLayer,
  type GeneratorState,
  type LayerId,
  type LayerProps,
  type Offset,
  type PartId,
} from "./types";

function moveItem<T>(items: T[], from: number, to: number) {
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function useGeneratorState() {
  const [store, dispatch] = useReducer(designReducer, null, loadStore);
  const state = store.present;

  useEffect(() => {
    const save = () => saveStore(store);
    const timer = window.setTimeout(save, 300);
    window.addEventListener("pagehide", save);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pagehide", save);
    };
  }, [store]);

  const edit = (
    update: (prev: GeneratorState) => GeneratorState,
    tag?: string,
  ) => dispatch({ type: "edit", update, tag, at: Date.now() });

  const patch = (values: Partial<GeneratorState>, tag?: string) =>
    edit((prev) => ({ ...prev, ...values }), tag);

  const editLayer = (
    layerId: LayerId,
    update: (layer: GeneratorLayer) => GeneratorLayer,
    tag?: string,
  ) =>
    edit(
      (prev) => ({
        ...prev,
        layers: prev.layers.map((layer) =>
          layer.id === layerId ? update(layer) : layer,
        ),
      }),
      tag,
    );

  return {
    state,
    layoutName: getLayoutName(state.layoutIndex),
    gallery: store.gallery,
    canUndo: store.past.length > 0,
    canRedo: store.future.length > 0,
    isFavorite: store.gallery.some(
      (entry) => entry.id === state.designId && entry.favorite,
    ),

    patch,
    undo: () => dispatch({ type: "undo" }),
    redo: () => dispatch({ type: "redo" }),
    restoreDesign: (id: string) => dispatch({ type: "restore", id }),
    removeDesign: (id: string) => dispatch({ type: "remove", id }),
    toggleFavorite: (id: string) => dispatch({ type: "toggle-favorite", id }),

    /** Nova arte na galeria, com a seed informada ou uma sorteada. */
    generate: (seed = randomSeed()) => {
      const designId = createDesignId();
      patch({ seed, designId });
    },
    setLayoutIndex: (layoutIndex: number) =>
      edit((prev) => withStylePreset({ ...prev, layoutIndex })),
    applyStylePreset: () => edit(withStylePreset),
    resetVisualState: () =>
      edit((prev) => ({
        ...createInitialState(prev.seed),
        designId: prev.designId,
        geometry: prev.geometry,
        layoutIndex: prev.layoutIndex,
        brand: prev.brand,
        noBrand: prev.noBrand,
      })),

    patchEdits: (values: Partial<DesignEdits>, tag?: string) =>
      edit((prev) => ({ ...prev, edits: { ...prev.edits, ...values } }), tag),
    resetEdits: () => patch({ edits: createDefaultEdits() }),
    setPartOffset: (part: PartId, offset: Offset, tag?: string) =>
      edit((prev) => {
        const layout = getLayoutName(prev.layoutIndex);
        const current = prev.edits.offsets[layout]?.[part] ?? { x: 0, y: 0 };
        if (current.x === offset.x && current.y === offset.y) return prev;
        return {
          ...prev,
          edits: {
            ...prev.edits,
            offsets: {
              ...prev.edits.offsets,
              [layout]: { ...prev.edits.offsets[layout], [part]: offset },
            },
          },
        };
      }, tag),

    selectLayer: (layerId: LayerId) =>
      dispatch({ type: "select-layer", layerId }),
    toggleLayerVisibility: (layerId: LayerId) =>
      editLayer(layerId, (layer) =>
        layer.locked ? layer : { ...layer, visible: !layer.visible },
      ),
    toggleLayerLock: (layerId: LayerId) =>
      editLayer(layerId, (layer) => ({ ...layer, locked: !layer.locked })),
    setLayerProps: (layerId: LayerId, props: LayerProps, tag?: string) =>
      editLayer(
        layerId,
        (layer) => ({ ...layer, props: { ...layer.props, ...props } }),
        tag,
      ),
    /** Move a camada para a posicao da camada de destino. */
    reorderLayer: (layerId: LayerId, targetId: LayerId) =>
      edit((prev) => {
        const from = prev.layers.findIndex((layer) => layer.id === layerId);
        const to = prev.layers.findIndex((layer) => layer.id === targetId);
        if (from < 0 || to < 0 || from === to) return prev;
        if (prev.layers[from].locked) return prev;
        return { ...prev, layers: moveItem(prev.layers, from, to) };
      }),
  };
}

export type GeneratorController = ReturnType<typeof useGeneratorState>;
