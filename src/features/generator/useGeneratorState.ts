import { useEffect, useReducer } from "react";
import { duplicateLayer, type IconLayer, type ImageLayer, type Layer, type LetteringLayer, type TextLayer } from "./layers/layer";
import { createGetEdit, getOrderKey } from "./renderArt";
import { designReducer } from "./designStore";
import { loadStore, saveStore } from "./persistence";
import {
  ART_PLACEMENT,
  createDesignId,
  flipState,
  getPlacement,
  LOGO_PLACEMENT,
  randomSeed,
  showMainArt,
  showSide,
  withPlacement,
  type Placement,
} from "./presets";
import { type StyleDesign } from "./styleModule";
import { getDesigns, pickDesigns, resetDesigns, STYLES } from "./styles";
import {
  type Designs,
  type GeneratorState,
  type PartEdit,
  type Side,
  type StyleId,
} from "./types";

/** Campos de qualquer tipo de camada, fora o que a identifica. */
type LayerValues = Partial<
  Omit<TextLayer, "id" | "kind"> &
    Omit<ImageLayer, "id" | "kind"> &
    Omit<LetteringLayer, "id" | "kind"> &
    Omit<IconLayer, "id" | "kind">
>;

const NO_EDIT: PartEdit = { x: 0, y: 0 };

/** Composicao atual e as pecas arrastadas nela, em qualquer estilo. */
function getArtLayout<K extends StyleId>(designs: Designs, id: K) {
  const design = designs[id];
  const layout = STYLES[id].getLayout(design);
  const all: StyleDesign["offsets"] = design.offsets;
  return { layout, offsets: all[layout] ?? {} };
}

function updateDesign<K extends StyleId>(
  state: GeneratorState,
  id: K,
  values: Partial<Designs[K]> | Partial<StyleDesign>,
): GeneratorState {
  return { ...state, [id]: { ...state[id], ...values } };
}

const updateLayers = (
  state: GeneratorState,
  update: (layers: Layer[]) => Layer[],
): GeneratorState => ({ ...state, layers: update(state.layers) });

/** Ajuste de uma peca do estilo ou de uma camada da pessoa. */
function updatePart(
  state: GeneratorState,
  id: string,
  change: (edit: PartEdit) => PartEdit,
): GeneratorState {
  if (state.kind !== "art") return state;
  const saved = createGetEdit(state)(id) ?? NO_EDIT;
  const edit = change(saved);
  if (JSON.stringify(edit) === JSON.stringify(saved)) return state;
  if (state.layers.some((layer) => layer.id === id)) {
    return updateLayers(state, (layers) =>
      layers.map((layer) => (layer.id === id ? { ...layer, edit } : layer)),
    );
  }
  const { layout, offsets } = getArtLayout(state, state.style);
  return updateDesign(state, state.style, {
    offsets: {
      ...state[state.style].offsets,
      [layout]: { ...offsets, [id]: edit },
    },
  });
}

/** Aplica a mudanca no lado que tem arte, mesmo com o logo em edicao. */
function updateArtSide(
  state: GeneratorState,
  update: (state: GeneratorState) => GeneratorState,
) {
  if (state.kind === "art" || state.other.kind !== "art") return update(state);
  return flipState(update(flipState(state)));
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

  return {
    state,
    placement: getPlacement(state),
    /** Do zero nao tem o que sortear. */
    canGenerate: showMainArt(state).style !== "blank",
    gallery: store.gallery,
    /** A pessoa ja abriu ou mexeu em alguma arte. */
    hasWork: store.past.length > 0 || store.gallery.length > 1,
    canUndo: store.past.length > 0,
    canRedo: store.future.length > 0,
    isFavorite: store.gallery.some(
      (entry) => entry.id === state.designId && entry.favorite,
    ),

    patch,
    undo: () => dispatch({ type: "undo" }),
    redo: () => dispatch({ type: "redo" }),
    /** Abre uma arte pronta, vinda da tela inicial. */
    openDesign: (design: GeneratorState) =>
      edit((prev) => ({
        ...design,
        designId: createDesignId(),
        // A estamparia continua a mesma de uma arte para outra.
        printArea: prev.printArea,
      })),
    restoreDesign: (id: string) => dispatch({ type: "restore", id }),
    removeDesign: (id: string) => dispatch({ type: "remove", id }),
    toggleFavorite: (id: string) => dispatch({ type: "toggle-favorite", id }),

    showSide: (side: Side) => edit((prev) => showSide(prev, side), "side"),
    setPlacement: (placement: Placement) =>
      edit((prev) => withPlacement(prev, placement)),
    resetPosition: () =>
      edit((prev) => ({
        ...prev,
        ...(prev.kind === "logo" ? LOGO_PLACEMENT : ART_PLACEMENT),
      })),

    /** Nova arte na galeria, com a seed informada ou uma sorteada. */
    generate: (seed = randomSeed()) => {
      const designId = createDesignId();
      edit((prev) => {
        if (showMainArt(prev).style === "blank") return prev;
        const next = updateArtSide(prev, (side) => ({
          ...side,
          seed,
          ...pickDesigns(seed, side),
          // As pecas do estilo voltam ao lugar; as camadas da pessoa ficam.
          orders: side.layers.length > 0 ? side.orders : {},
        }));
        // O logo acompanha o numero e a cor da arte principal.
        const follow = {
          seed,
          ...getDesigns(next.kind === "logo" ? next.other : next),
        };
        return {
          ...next,
          designId,
          ...(next.kind === "logo" ? follow : {}),
          other:
            next.other.kind === "logo"
              ? { ...next.other, ...follow }
              : next.other,
        };
      });
    },
    setStyle: (style: StyleId) =>
      edit((prev) => {
        if (prev.style === style) return prev;
        const other =
          prev.other.kind === "logo" ? { ...prev.other, style } : prev.other;
        return { ...prev, style, other };
      }),
    /** Desenho de um estilo e as acoes que o painel dele usa. */
    getStyle: <K extends StyleId>(id: K) => ({
      design: state[id] as Designs[K],
      /** `pin` impede que "Gerar novo" desfaca a escolha. */
      patch: (
        values:
          | Partial<Designs[K]>
          | ((design: Designs[K]) => Partial<Designs[K]>),
        { tag, pin }: { tag?: string; pin?: Designs[K]["pinned"][number] } = {},
      ) =>
        edit((prev) => {
          const design: Designs[K] = prev[id];
          const pinned: string[] = design.pinned;
          return updateDesign(prev, id, {
            ...(typeof values === "function" ? values(design) : values),
            pinned: pin && !pinned.includes(pin) ? [...pinned, pin] : pinned,
          });
        }, tag),
      togglePin: (key: Designs[K]["pinned"][number]) =>
        edit((prev) => {
          const pinned: string[] = prev[id].pinned;
          return updateDesign(prev, id, {
            pinned: pinned.includes(key)
              ? pinned.filter((item) => item !== key)
              : [...pinned, key],
          });
        }),
    }),
    resetVisualState: () =>
      edit((prev) =>
        updateArtSide(prev, (side) => ({
          ...side,
          ...resetDesigns(side.seed, side),
        })),
      ),

    getEdit: (id: string): PartEdit => createGetEdit(state)(id) ?? NO_EDIT,
    editPart: (id: string, values: Partial<PartEdit>, tag?: string) =>
      edit(
        (prev) => updatePart(prev, id, (saved) => ({ ...saved, ...values })),
        tag,
      ),
    /** Varias pecas de uma vez, em um passo de desfazer. */
    editParts: (
      edits: { id: string; values: Partial<PartEdit> }[],
      tag?: string,
    ) =>
      edit(
        (prev) =>
          edits.reduce(
            (state, { id, values }) =>
              updatePart(state, id, (saved) => ({ ...saved, ...values })),
            prev,
          ),
        tag,
      ),
    /** Volta ao lugar, ao tamanho e as cores de origem. */
    resetPart: (id: string) => edit((prev) => updatePart(prev, id, () => NO_EDIT)),
    /** Todas as pecas do estilo voltam ao lugar; as camadas da pessoa ficam. */
    resetParts: () =>
      edit((prev) => ({
        ...updateDesign(prev, prev.style, { offsets: {} }),
        orders: { ...prev.orders, [getOrderKey(prev)]: undefined },
      })),
    setOrder: (ids: string[]) =>
      edit((prev) => ({
        ...prev,
        orders: { ...prev.orders, [getOrderKey(prev)]: ids },
      })),

    addLayer: (layer: Layer) =>
      edit((prev) => updateLayers(prev, (layers) => [...layers, layer])),
    patchLayer: (id: string, values: LayerValues, tag?: string) =>
      edit(
        (prev) =>
          updateLayers(prev, (layers) =>
            layers.map((layer) =>
              layer.id === id ? ({ ...layer, ...values } as Layer) : layer,
            ),
          ),
        tag,
      ),
    /** Camada da pessoa sai de vez; peca do estilo pode ser devolvida. */
    removeParts: (ids: string[]) =>
      edit((prev) =>
        ids.reduce(
          (state, id) =>
            state.layers.some((layer) => layer.id === id)
              ? updateLayers(state, (layers) =>
                  layers.filter((layer) => layer.id !== id),
                )
              : updatePart(state, id, (saved) => ({
                  ...saved,
                  isHidden: true,
                  isRemoved: true,
                })),
          prev,
        ),
      ),
    duplicateLayer: (id: string) => {
      const source = state.layers.find((layer) => layer.id === id);
      if (!source) return null;
      const copy = duplicateLayer(source);
      edit((prev) => updateLayers(prev, (layers) => [...layers, copy]));
      return copy.id;
    },
  };
}

export type GeneratorController = ReturnType<typeof useGeneratorState>;
