import { type StyleId } from "../types";
import { type IconName } from "../Icon";
import { createBrief, type Brief } from "./parsePrompt";

/** Estilos aprovados: so eles saem no embaralhador e na galeria misturada. */
export const MIXED_STYLES: readonly StyleId[] = [
  "brutal",
  "metal",
  "glitch",
  "street",
  "eighties",
];

/** Filtros da galeria. Os ultimos ainda passam por revisao: so por escolha. */
export const GALLERY_STYLES: readonly StyleId[] = [
  ...MIXED_STYLES,
  "typo",
  "bootleg",
];

export const MIXED_BRIEF: Brief = {
  ...createBrief(MIXED_STYLES[0]),
  mix: MIXED_STYLES.map(createBrief),
};

/** Cada estilo tem desenho e cor proprios, iguais na home inteira. */
export const STYLE_MARKS: Partial<Record<StyleId, { icon: IconName; color: string }>> = {
  brutal: { icon: "blocks", color: "#ffe600" },
  metal: { icon: "moon", color: "#b794ff" },
  glitch: { icon: "signal", color: "#2fe6e0" },
  street: { icon: "feather", color: "#ff9a4d" },
  eighties: { icon: "sunset", color: "#ff74b5" },
  typo: { icon: "text", color: "#9be86a" },
  bootleg: { icon: "camera", color: "#ff6b5e" },
};
