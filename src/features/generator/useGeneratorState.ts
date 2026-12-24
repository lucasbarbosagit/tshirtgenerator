import { useEffect, useReducer } from "react";
import {
  pickBootDesign,
  type BootDesign,
  type BootPinKey,
} from "./bootleg/design";
import { pickDesign, type BrutalDesign, type PinKey } from "./brutal/design";
import { designReducer } from "./designStore";
import { loadStore, saveStore } from "./persistence";
import {
  createDefaultEdits,
  createDesignId,
  createInitialState,
  DEFAULT_SCALE,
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
  type StyleId,
} from "./types";

function moveItem<T>(items: T[], from: number, to: number) {
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** Deslocamentos das pecas da arte atual, em qualquer estilo. */
function getOffsets(state: GeneratorState): Partial<Record<string, Offset>> {
  switch (state.style) {
    case "brutal":
      return state.brutal.offsets[state.brutal.composition] ?? {};
    case "bootleg":
      return state.bootleg.offsets[state.bootleg.layout] ?? {};
    case "classic":
      return state.edits.offsets[getLayoutName(state.layoutIndex)] ?? {};
  }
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
      edit((prev) => ({
        ...prev,
        seed,
        designId,
        brutal: pickDesign(seed, prev.brutal),
        bootleg: pickBootDesign(seed, prev.bootleg),
      }));
    },
    setStyle: (style: StyleId) =>
      edit((prev) =>
        prev.style === style
          ? prev
          : { ...prev, style, scale: DEFAULT_SCALE[style], posX: 0, posY: 0 },
      ),
    /** Altera o design; `pin` impede que "Gerar novo" desfaca a escolha. */
    patchBrutal: (
      values: Partial<BrutalDesign>,
      { tag, pin }: { tag?: string; pin?: PinKey } = {},
    ) =>
      edit((prev) => {
        const { pinned } = prev.brutal;
        return {
          ...prev,
          brutal: {
            ...prev.brutal,
            ...values,
            pinned: pin && !pinned.includes(pin) ? [...pinned, pin] : pinned,
          },
        };
      }, tag),
    patchBootleg: (
      values:
        | Partial<BootDesign>
        | ((design: BootDesign) => Partial<BootDesign>),
      { tag, pin }: { tag?: string; pin?: BootPinKey } = {},
    ) =>
      edit((prev) => {
        const { bootleg } = prev;
        const next = typeof values === "function" ? values(bootleg) : values;
        return {
          ...prev,
          bootleg: {
            ...bootleg,
            ...next,
            pinned:
              pin && !bootleg.pinned.includes(pin)
                ? [...bootleg.pinned, pin]
                : bootleg.pinned,
          },
        };
      }, tag),
    toggleBootPin: (key: BootPinKey) =>
      edit((prev) => {
        const { pinned } = prev.bootleg;
        return {
          ...prev,
          bootleg: {
            ...prev.bootleg,
            pinned: pinned.includes(key)
              ? pinned.filter((item) => item !== key)
              : [...pinned, key],
          },
        };
      }),
    togglePin: (key: PinKey) =>
      edit((prev) => {
        const { pinned } = prev.brutal;
        return {
          ...prev,
          brutal: {
            ...prev.brutal,
            pinned: pinned.includes(key)
              ? pinned.filter((item) => item !== key)
              : [...pinned, key],
          },
        };
      }),
    setLayoutIndex: (layoutIndex: number) =>
      edit((prev) => withStylePreset({ ...prev, layoutIndex })),
    applyStylePreset: () =>
      edit((prev) => (prev.style === "classic" ? withStylePreset(prev) : prev)),
    resetVisualState: () =>
      edit((prev) => ({
        ...createInitialState(prev.seed, prev.style),
        designId: prev.designId,
        geometry: prev.geometry,
        layoutIndex: prev.layoutIndex,
        brand: prev.brand,
        noBrand: prev.noBrand,
        bootleg: pickBootDesign(prev.seed, { ...prev.bootleg, pinned: [] }),
        // Volta ao visual da seed, sem perder o que a pessoa escreveu ou enviou.
        brutal: {
          ...pickDesign(prev.seed, {
            ...prev.brutal,
            wear: 1,
            imageZoom: 1,
            imageX: 0,
            imageY: 0,
            pinned: prev.brutal.pinned.filter((key) => key === "text"),
          }),
        },
      })),

    patchEdits: (values: Partial<DesignEdits>, tag?: string) =>
      edit((prev) => ({ ...prev, edits: { ...prev.edits, ...values } }), tag),
    resetEdits: () =>
      edit((prev) =>
        prev.style === "brutal"
          ? { ...prev, brutal: { ...prev.brutal, offsets: {} } }
          : prev.style === "bootleg"
            ? { ...prev, bootleg: { ...prev.bootleg, offsets: {} } }
            : { ...prev, edits: createDefaultEdits() },
      ),
    offsets: getOffsets(state),
    setPartOffset: (part: string, offset: Offset, tag?: string) =>
      edit((prev) => {
        const saved = getOffsets(prev)[part] ?? { x: 0, y: 0 };
        if (saved.x === offset.x && saved.y === offset.y) return prev;
        if (prev.style === "brutal") {
          const { offsets, composition } = prev.brutal;
          return {
            ...prev,
            brutal: {
              ...prev.brutal,
              offsets: {
                ...offsets,
                [composition]: { ...offsets[composition], [part]: offset },
              },
            },
          };
        }
        if (prev.style === "bootleg") {
          const { offsets, layout } = prev.bootleg;
          return {
            ...prev,
            bootleg: {
              ...prev.bootleg,
              offsets: {
                ...offsets,
                [layout]: { ...offsets[layout], [part]: offset },
              },
            },
          };
        }
        const layout = getLayoutName(prev.layoutIndex);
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
