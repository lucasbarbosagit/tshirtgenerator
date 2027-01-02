import { revivePhoto, type BootPhoto } from "../bootleg/design";
import { isCustomColor } from "../customColor";
import { LETTERING_IDS, MAX_LINES, STORED_LINE_LIMIT, type LetteringId } from "../letterings/presets";
import { LETTER_IDS, type LetterId } from "../letters";
import { ICON_IDS, type IconId } from "../print/icons";
import { TREATMENTS, type Treatment } from "../print/tone";
import { isRecord, num, oneOf, reviveEdit, text } from "../revive";
import { type PartEdit } from "../types";
import { ACCENT_INK } from "./inks";

interface LayerBase {
  id: string;
  /** Posicao, tamanho e giro, como em qualquer peca da arte. */
  edit: PartEdit;
  /** null acompanha a camiseta: clara na escura e escura na clara. */
  color: string | null;
}

export interface TextLayer extends LayerBase {
  kind: "text";
  text: string;
  font: LetterId;
  /** Cor do contorno em volta das letras. */
  outline: string | null;
  /** Curva da linha: -100 abre para baixo e 100, para cima. */
  arc: number;
}

export interface ImageLayer extends LayerBase {
  kind: "image";
  photo: BootPhoto;
  treatment: Treatment;
}

export interface IconLayer extends LayerBase {
  kind: "icon";
  icon: IconId;
}

/** Letreiro pronto: um modelo com as palavras da pessoa. */
export interface LetteringLayer extends LayerBase {
  kind: "lettering";
  preset: LetteringId;
  lines: string[];
  /** Segunda cor. */
  accent: string;
  /** Ocupa o lugar do titulo do estilo, em qualquer composicao. */
  isTitle: boolean;
}

export type Layer = TextLayer | ImageLayer | IconLayer | LetteringLayer;

export const LAYER_TEXT_LIMIT = 160;
const MAX_LAYERS = 30;

const createBase = (): LayerBase => ({
  id: `layer-${Math.random().toString(36).slice(2, 9)}`,
  edit: { x: 0, y: 0 },
  color: null,
});

export const createTextLayer = (): TextLayer => ({
  ...createBase(),
  kind: "text",
  text: "Seu texto",
  font: "condensed",
  outline: null,
  arc: 0,
});

export const createImageLayer = (photo: BootPhoto): ImageLayer => ({
  ...createBase(),
  kind: "image",
  photo,
  treatment: "none",
});

export const createIconLayer = (icon: IconId): IconLayer => ({
  ...createBase(),
  kind: "icon",
  icon,
});

export const createLetteringLayer = (
  preset: LetteringId,
  lines: readonly string[],
  isTitle: boolean,
): LetteringLayer => ({
  ...createBase(),
  kind: "lettering",
  preset,
  lines: [...lines],
  accent: ACCENT_INK,
  isTitle,
});

export const isTitleLayer = (layer: Layer): layer is LetteringLayer =>
  layer.kind === "lettering" && layer.isTitle;

/** Copia um pouco deslocada, para nao cobrir a original. */
export const duplicateLayer = (layer: Layer): Layer => ({
  ...layer,
  id: createBase().id,
  // So um letreiro cabe no lugar do titulo.
  ...(layer.kind === "lettering" && { isTitle: false }),
  edit: { ...layer.edit, x: layer.edit.x + 14, y: layer.edit.y + 14 },
});

const color = (raw: unknown) =>
  typeof raw === "string" && isCustomColor(raw) ? raw : null;

function reviveLayer(raw: unknown): Layer | null {
  if (!isRecord(raw)) return null;
  const id = text(raw.id, "", 30);
  // O id entra no SVG: nada alem de letras e numeros.
  if (!/^layer-[a-z0-9]+$/.test(id)) return null;
  const base = { id, edit: reviveEdit(raw.edit), color: color(raw.color) };
  switch (raw.kind) {
    case "text":
      return {
        ...base,
        kind: "text",
        text: text(raw.text, "", LAYER_TEXT_LIMIT),
        font: oneOf(raw.font, LETTER_IDS, "condensed"),
        outline: color(raw.outline),
        arc: num(raw.arc, 0, -100, 100),
      };
    case "image": {
      const photo = isRecord(raw.photo) ? revivePhoto(raw.photo) : null;
      return (
        photo && {
          ...base,
          kind: "image",
          photo,
          treatment: oneOf(raw.treatment, TREATMENTS, "none"),
        }
      );
    }
    case "lettering":
      return {
        ...base,
        kind: "lettering",
        preset: oneOf(raw.preset, LETTERING_IDS, "stack"),
        // Completa as linhas do modelo; um array curto deixaria campos sem dono.
        lines: Array.from({ length: MAX_LINES }, (_, i) =>
          text(Array.isArray(raw.lines) ? raw.lines[i] : "", "", STORED_LINE_LIMIT),
        ),
        accent: color(raw.accent) ?? ACCENT_INK,
        isTitle: raw.isTitle === true,
      };
    case "icon":
      return { ...base, kind: "icon", icon: oneOf(raw.icon, ICON_IDS, "star") };
    default:
      return null;
  }
}

export const reviveLayers = (raw: unknown): Layer[] =>
  (Array.isArray(raw) ? raw : [])
    .slice(0, MAX_LAYERS)
    .flatMap((item) => reviveLayer(item) ?? []);

export function reviveOrders(raw: unknown): Partial<Record<string, string[]>> {
  if (!isRecord(raw)) return {};
  return Object.fromEntries(
    Object.entries(raw).flatMap(([key, ids]) =>
      Array.isArray(ids)
        ? [[key, ids.filter((id): id is string => typeof id === "string").slice(0, 80)]]
        : [],
    ),
  );
}
