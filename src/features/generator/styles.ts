import { blankStyle } from "./blank/style";
import { bootlegStyle } from "./bootleg/style";
import { brutalStyle } from "./brutal/style";
import { eightiesStyle } from "./eighties/style";
import { glitchStyle } from "./glitch/style";
import { metalStyle } from "./metal/style";
import { retroStyle } from "./retro/style";
import { type StyleModule } from "./styleModule";
import { streetStyle } from "./street/style";
import { type Designs, type StyleId } from "./types";
import { typoStyle } from "./typo/style";

/** Todos os estilos, na ordem em que aparecem. */
export const STYLES: { [K in StyleId]: StyleModule<Designs[K]> } = {
  brutal: brutalStyle,
  street: streetStyle,
  typo: typoStyle,
  metal: metalStyle,
  glitch: glitchStyle,
  retro: retroStyle,
  eighties: eightiesStyle,
  bootleg: bootlegStyle,
  blank: blankStyle,
};
export const STYLE_IDS = Object.keys(STYLES) as StyleId[];

export interface StyleGroup {
  label: string;
  styles: readonly StyleId[];
  /** Fora da vitrine, da busca e do sorteio ate ficarem bons; artes salvas abrem. */
  paused?: readonly StyleId[];
}

/**
 * Familias de estilos: a home, o editor e a busca leem daqui. Cada estilo fica
 * em uma so; o nome do grupo sozinho, na busca, mistura os estilos dele.
 */
export const STYLE_GROUPS: readonly StyleGroup[] = [
  { label: "Streetwear", styles: ["brutal", "street", "metal", "glitch", "bootleg"] },
  { label: "Retrô", styles: ["eighties"], paused: ["retro"] },
  { label: "Só texto", styles: ["typo"] },
  { label: "Do zero", styles: ["blank"] },
];
export const getStyleGroup = (id: StyleId) =>
  STYLE_GROUPS.find(({ styles, paused }) => styles.includes(id) || paused?.includes(id)) ?? STYLE_GROUPS[0];

/** Um desenho por estilo, montado pela mesma regra. */
function mapDesigns(make: <K extends StyleId>(id: K) => Designs[K]): Designs {
  const designs = {} as Designs;
  const fill = <K extends StyleId>(id: K) => {
    designs[id] = make(id);
  };
  STYLE_IDS.forEach((id) => fill(id));
  return designs;
}

export const pickDesigns = (seed: number, current?: Designs) =>
  mapDesigns((id) => STYLES[id].pick(seed, current?.[id]));

/** So os desenhos, sem o resto do estado. */
export const getDesigns = (side: Designs) => mapDesigns((id) => side[id]);

/** Volta ao visual da seed, sem perder textos e fotos da pessoa. */
export const resetDesigns = (seed: number, current: Designs) =>
  mapDesigns((id) => {
    const { pick, defaults } = STYLES[id];
    return pick(seed, {
      ...current[id],
      ...defaults,
      pinned: current[id].pinned.filter((key) => key === "text"),
    });
  });

export const reviveDesigns = (raw: Record<string, unknown>, seed: number) =>
  mapDesigns((id) => {
    const { pick, revive } = STYLES[id];
    const base = pick(seed);
    const saved = raw[id];
    return typeof saved === "object" && saved !== null && !Array.isArray(saved)
      ? revive(saved as Record<string, unknown>, base)
      : base;
  });
