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
import {
  type GeneratorState,
  type Offset,
  type Side,
  type StyleId,
} from "./types";

/** Deslocamentos das pecas da arte atual, em qualquer estilo. */
function getOffsets(state: GeneratorState): Partial<Record<string, Offset>> {
  if (state.kind !== "art") return {};
  const offsets =
    state.style === "brutal"
      ? state.brutal.offsets[state.brutal.composition]
      : state.bootleg.offsets[state.bootleg.layout];
  return offsets ?? {};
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
          brutal: pickDesign(seed, side.brutal),
          bootleg: pickBootDesign(seed, side.bootleg),
        }));
        // O logo acompanha o numero e a cor da arte principal.
        const { brutal, bootleg } = next.kind === "logo" ? next.other : next;
        const follow = { seed, brutal, bootleg };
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
    resetVisualState: () =>
      edit((prev) =>
        updateArtSide(prev, (side) => ({
          ...side,
          // Volta ao visual da seed, sem perder textos e fotos da pessoa.
          bootleg: pickBootDesign(side.seed, { ...side.bootleg, pinned: [] }),
          brutal: pickDesign(side.seed, {
            ...side.brutal,
            wear: 1,
            imageZoom: 1,
            imageX: 0,
            imageY: 0,
            pinned: side.brutal.pinned.filter((key) => key === "text"),
          }),
        })),
      ),

    offsets: getOffsets(state),
    resetOffsets: () =>
      edit((prev) =>
        prev.style === "brutal"
          ? { ...prev, brutal: { ...prev.brutal, offsets: {} } }
          : { ...prev, bootleg: { ...prev.bootleg, offsets: {} } },
      ),
    setPartOffset: (part: string, offset: Offset, tag?: string) =>
      edit((prev) => {
        if (prev.kind !== "art") return prev;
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
      }, tag),
  };
}

export type GeneratorController = ReturnType<typeof useGeneratorState>;
