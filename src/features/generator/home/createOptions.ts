import {
  createInitialState,
  randomSeed,
  withPlacement,
} from "../presets";
import { type ShirtColorId, type ShirtFit } from "../shirtColors";
import { type ComposeTools } from "../styleModule";
import { STYLES } from "../styles";
import { type GeneratorState, type StyleId } from "../types";
import { type Brief } from "./parsePrompt";

/** Paletas que somem em cada cor de tecido. */
const CAMOUFLAGE: Partial<Record<ShirtColorId, string[]>> = {
  red: ["red", "vermelho", "laranja", "orange", "blood", "alert", "arcade"],
  wine: ["red", "vermelho", "blood", "alert"],
  navy: ["blue", "red", "blood"],
  forest: ["green", "red", "vermelho", "blood"],
  brown: ["red", "vermelho", "blood"],
};

const isHidden = (palette: string | null, shirt: ShirtColorId) =>
  palette !== null && (CAMOUFLAGE[shirt]?.includes(palette) ?? false);

/** Camiseta da vez, sem as que apagam a cor pedida. */
function pickShirt(
  shirts: readonly (readonly [ShirtFit, ShirtColorId])[],
  palette: string | null,
  turn: number,
) {
  const visible = shirts.filter(([, color]) => !isHidden(palette, color));
  const options = visible.length > 0 ? visible : shirts;
  // Anda um a mais por volta: cada arte passa por todas as camisetas.
  return options[(turn + Math.floor(turn / options.length)) % options.length];
}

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

  // Sem pedido de camiseta, as opcoes passeiam pelos modelos do estilo.
  const { shirts } = STYLES[brief.style].prompt;
  const drawn = shirts
    ? pickShirt(shirts, brief.wish.color, turn)
    : ([base.fit, base.shirtColor] as const);
  const fit = brief.fit ?? drawn[0];
  const shirtColor = brief.shirtColor ?? drawn[1];
  const standOut = <T extends { id: string }>(items: readonly T[]) => {
    const visible = items.filter(({ id }) => !isHidden(id, shirtColor));
    return visible.length > 0 ? visible : [...items];
  };

  const state = compose(base, brief, { seed, turn, at, standOut });
  const placement = brief.placement ?? STYLES[brief.style].prompt.placement;
  return placement
    ? withPlacement({ ...state, shirtColor, fit }, placement)
    : { ...state, shirtColor, fit };
}

/**
 * Opcao na posicao `index` de um pedido. Turnos seguidos: nenhuma composicao se
 * repete entre as vizinhas.
 */
export function createOption(brief: Brief, start: number, index: number) {
  const { mix } = brief;
  if (!mix) return createDesign(brief, randomSeed(), start + index);
  // Um estilo de cada vez; cada um anda no proprio rodizio.
  const at = index % mix.length;
  const round = Math.floor(index / mix.length);
  return createDesign(mix[at], randomSeed(), start + round + at * 5);
}
