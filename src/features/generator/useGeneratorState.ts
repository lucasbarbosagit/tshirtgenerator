import { useEffect, useReducer } from "react";
import { designReducer } from "./designStore";
import { loadStore, saveStore } from "./persistence";
import {
  ART_PLACEMENT,
  createDesignId,
  flipState,
  getPlacement,
  LOGO_PLACEMENT,
  randomSeed,
  showSide,
  withPlacement,
  type Placement,
} from "./presets";
import { type StyleDesign } from "./styleModule";
import { getDesigns, pickDesigns, resetDesigns, STYLES } from "./styles";
import {
  type Designs,
  type GeneratorState,
  type Offset,
  type Side,
  type StyleId,
} from "./types";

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
    gallery: store.gallery,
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
      edit(() => ({ ...design, designId: createDesignId() })),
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
        const next = updateArtSide(prev, (side) => ({
          ...side,
          seed,
          ...pickDesigns(seed, side),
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

    offsets:
      state.kind === "art" ? getArtLayout(state, state.style).offsets : {},
    resetOffsets: () =>
      edit((prev) => updateDesign(prev, prev.style, { offsets: {} })),
    setPartOffset: (part: string, offset: Offset, tag?: string) =>
      edit((prev) => {
        if (prev.kind !== "art") return prev;
        const { layout, offsets } = getArtLayout(prev, prev.style);
        const saved = offsets[part] ?? { x: 0, y: 0 };
        if (saved.x === offset.x && saved.y === offset.y) return prev;
        return updateDesign(prev, prev.style, {
          offsets: {
            ...prev[prev.style].offsets,
            [layout]: { ...offsets, [part]: offset },
          },
        });
      }, tag),
  };
}

export type GeneratorController = ReturnType<typeof useGeneratorState>;
