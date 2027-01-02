import { createStore, type DesignStore } from "./designStore";
import { reviveLayers, reviveOrders } from "./layers/layer";
import { createInitialState, createSide } from "./presets";
import { ids, isRecord, num, oneOf, text, type Raw } from "./revive";
import { SHIRT_COLORS, SHIRT_FITS } from "./shirtColors";
import { reviveDesigns, STYLE_IDS } from "./styles";
import {
  type GalleryEntry,
  type GeneratorState,
  type SideDesign,
  type StyleId,
} from "./types";

// Nome antigo mantido para nao perder o historico ja salvo.
const STORAGE_KEY = "stmpd-generator:v1";

function reviveSide(raw: Raw, fallback: SideDesign): SideDesign | null {
  // Artes dos antigos layouts classicos nao existem mais no app.
  const style = oneOf<StyleId | null>(raw.style, STYLE_IDS, null);
  if (style === null) return null;
  const seed = Math.floor(num(raw.seed, fallback.seed, 0, 99999));
  return {
    kind: oneOf(raw.kind, ["art", "logo", "none"], fallback.kind),
    style,
    seed,
    ...reviveDesigns(raw, seed),
    scale: num(raw.scale, fallback.scale, 5, 150),
    posX: num(raw.posX, fallback.posX, -400, 400),
    posY: num(raw.posY, fallback.posY, -400, 400),
    layers: reviveLayers(raw.layers),
    orders: reviveOrders(raw.orders),
  };
}

/** Monta uma arte a partir de dados de fora, campo por campo. */
export function reviveState(raw: unknown): GeneratorState | null {
  if (!isRecord(raw)) return null;
  const base = createInitialState();
  const side = reviveSide(raw, base);
  if (!side) return null;
  const other = isRecord(raw.other) ? reviveSide(raw.other, base.other) : null;
  const state: GeneratorState = {
    ...side,
    designId: text(raw.designId, "", 60) || base.designId,
    side: raw.side === "back" ? "back" : "front",
    other: other ?? createSide(side.seed, "none"),
    brand: text(raw.brand, base.brand, 14),
    noBrand: raw.noBrand === true,
    shirtColor: oneOf(raw.shirtColor, ids(SHIRT_COLORS), "black"),
    fit: oneOf(raw.fit, ids(SHIRT_FITS), "regular"),
    printArea: isRecord(raw.printArea)
      ? { w: num(raw.printArea.w, 29, 5, 60), h: num(raw.printArea.h, 42, 5, 80) }
      : null,
  };
  // Toda camiseta precisa de ao menos uma arte.
  if (state.kind !== "art" && state.other.kind !== "art") {
    return { ...state, kind: "art" };
  }
  return state;
}

export function loadStore(): DesignStore {
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "null",
    );
    if (isRecord(saved)) {
      const present = reviveState(saved.present);
      const gallery: GalleryEntry[] = [];
      for (const item of Array.isArray(saved.gallery) ? saved.gallery : []) {
        if (!isRecord(item)) continue;
        const state = reviveState(item.state);
        if (!state || gallery.some((entry) => entry.id === state.designId)) {
          continue;
        }
        gallery.push({
          id: state.designId,
          state,
          favorite: item.favorite === true,
        });
      }
      return createStore(present ?? createInitialState(), gallery);
    }
  } catch {
    // Dados ausentes ou corrompidos: comeca do zero.
  }
  return createStore(createInitialState());
}

export function saveStore({ present, gallery }: DesignStore) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ present, gallery }));
  } catch {
    // Armazenamento bloqueado ou cheio: o app segue funcionando sem salvar.
  }
}
