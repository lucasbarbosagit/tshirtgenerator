import {
  createInitialState,
  randomSeed,
  withPlacement,
} from "../presets";
import { type ShirtColorId } from "../shirtColors";
import { type ComposeTools } from "../styleModule";
import { STYLES } from "../styles";
import { type GeneratorState, type StyleId } from "../types";
import { type Brief } from "./parsePrompt";

export const OPTION_COUNT = 6;

/** Paletas que somem em cada cor de tecido. */
const CAMOUFLAGE: Partial<Record<ShirtColorId, string[]>> = {
  red: ["red", "vermelho", "laranja", "orange", "blood"],
  wine: ["red", "vermelho", "blood"],
  navy: ["blue"],
  forest: ["green"],
};

function compose<K extends StyleId>(
  base: GeneratorState,
  { style, wish }: Brief<K>,
  tools: ComposeTools,
): GeneratorState {
  const design = STYLES[style].prompt.compose(base[style], wish, tools);
  return { ...base, style, [style]: design };
}

/** Monta uma camiseta a partir do pedido; `turn` faz o rodizio dos visuais. */
export function createDesign(
  brief: Brief,
  seed: number,
  turn = seed,
): GeneratorState {
  const base = createInitialState(seed);
  const at = <T>(items: readonly T[]) => items[turn % items.length];
  const hidden = (brief.shirtColor && CAMOUFLAGE[brief.shirtColor]) ?? [];
  const standOut = <T extends { id: string }>(items: readonly T[]) =>
    items.filter((item) => !hidden.includes(item.id));

  // Sem pedido de camiseta, as opcoes passeiam pelos modelos do estilo.
  const { shirts } = STYLES[brief.style].prompt;
  let [fit, shirtColor] = shirts
    ? at(shirts)
    : ([base.fit, base.shirtColor] as const);
  if (brief.shirtColor || brief.fit) {
    shirtColor = brief.shirtColor ?? shirtColor;
    fit = brief.fit ?? fit;
  }

  const state = compose(base, brief, { seed, turn, at, standOut });
  const placement = brief.placement ?? STYLES[brief.style].prompt.placement;
  return placement
    ? withPlacement({ ...state, shirtColor, fit }, placement)
    : { ...state, shirtColor, fit };
}

export function createOptions(brief: Brief): GeneratorState[] {
  // Turnos seguidos: nenhuma composicao se repete entre as opcoes.
  const start = randomSeed();
  const { mix } = brief;
  if (mix) {
    // Um estilo de cada vez; cada um anda no proprio rodizio.
    return Array.from({ length: OPTION_COUNT }, (_, index) => {
      const at = index % mix.length;
      const round = Math.floor(index / mix.length);
      return createDesign(mix[at], randomSeed(), start + round + at * 5);
    });
  }
  return Array.from({ length: OPTION_COUNT }, (_, index) =>
    createDesign(brief, randomSeed(), start + index),
  );
}
