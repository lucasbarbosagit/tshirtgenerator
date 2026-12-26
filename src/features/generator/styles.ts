import { blankStyle } from "./blank/style";
import { bootlegStyle } from "./bootleg/style";
import { brutalStyle } from "./brutal/style";
import { eightiesStyle } from "./eighties/style";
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
  retro: retroStyle,
  eighties: eightiesStyle,
  bootleg: bootlegStyle,
  blank: blankStyle,
};
export const STYLE_IDS = Object.keys(STYLES) as StyleId[];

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
