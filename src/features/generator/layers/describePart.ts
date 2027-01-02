import { type ArtPart } from "../art";
import { type IconName } from "../Icon";
import { ICONS } from "../print/icons";
import { STYLE_PANELS } from "../stylePanels";
import { type GeneratorState } from "../types";

/** Texto escrito em uma peca do estilo. */
function readText(state: GeneratorState, field: string) {
  if (field === "brand") return state.brand;
  const [name, index] = field.split(".");
  const saved = Object.entries(state[state.style]).find(([key]) => key === name)?.[1];
  const value: unknown = Array.isArray(saved) && index ? saved[Number(index)] : saved;
  return typeof value === "string" ? value : "";
}

/** Nome e icone de uma camada na lista: o texto dela diz mais que "Título". */
export function describePart(
  state: GeneratorState,
  part: ArtPart,
): { name: string; icon: IconName } {
  const layer = state.layers.find(({ id }) => id === part.id);
  const isIcon = part.fields?.some((field) => field.startsWith("icons")) ?? false;
  if (layer?.kind === "icon") return { name: ICONS[layer.icon].label, icon: "star" };
  if (layer?.kind === "image") return { name: part.label, icon: "image" };
  if (layer?.kind === "lettering") return { name: part.label, icon: "text" };
  if (layer?.kind === "text" || (part.fields && !isIcon)) {
    const text =
      layer?.kind === "text" ? layer.text : readText(state, part.fields?.[0] ?? "");
    return { name: text.replace(/\s+/g, " ").trim() || part.label, icon: "text" };
  }
  const isFigure = STYLE_PANELS[state.style].figureParts?.test(part.id);
  return { name: part.label, icon: isFigure ? "image" : "shapes" };
}
