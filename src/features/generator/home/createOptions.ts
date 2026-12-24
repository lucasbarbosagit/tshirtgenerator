import {
  BACKDROPS,
  BOOT_PALETTES,
  LAYOUTS,
  pickBootDesign,
  SHAPES,
} from "../bootleg/design";
import { COMPOSITIONS, PALETTES, pickDesign } from "../brutal/design";
import { createInitialState, randomSeed, withPlacement } from "../presets";
import { type GeneratorState } from "../types";
import { type Brief } from "./parsePrompt";

export const OPTION_COUNT = 6;

/** Monta uma camiseta a partir do pedido; `turn` faz o rodizio dos visuais. */
export function createDesign(
  brief: Brief,
  seed: number,
  turn = seed,
): GeneratorState {
  const base = createInitialState(seed);
  const at = <T>(items: readonly T[]) => items[turn % items.length];

  let { brutal, bootleg } = base;
  if (brief.style === "brutal") {
    if (brief.title) {
      brutal = pickDesign(seed, {
        ...brutal,
        title: brief.title,
        phrase: brief.phrase ?? "",
        pinned: ["text"],
      });
    }
    brutal = {
      ...brutal,
      composition: brief.composition ?? at(COMPOSITIONS).id,
      palette: brief.color ?? at(PALETTES).id,
      image: brief.image ?? brutal.image,
      treatment: brief.treatment ?? brutal.treatment,
      pinned: brief.brutalPins,
    };
  } else {
    bootleg = {
      ...pickBootDesign(seed),
      ...(brief.title ? { name: brief.title, tribute: brief.phrase ?? "" } : {}),
      layout: at(LAYOUTS).id,
      shape: at(SHAPES).id,
      palette: brief.color ?? at(BOOT_PALETTES).id,
      backdrop: brief.backdrop ?? at(BACKDROPS).id,
      pinned: brief.bootPins,
    };
    if (brief.isMono) bootleg = { ...bootleg, tone: "mono" };
  }

  const state: GeneratorState = { ...base, style: brief.style, brutal, bootleg };
  return brief.placement ? withPlacement(state, brief.placement) : state;
}

export function createOptions(brief: Brief): GeneratorState[] {
  // Turnos seguidos: nenhuma composicao se repete entre as opcoes.
  const start = randomSeed();
  return Array.from({ length: OPTION_COUNT }, (_, index) =>
    createDesign(brief, randomSeed(), start + index),
  );
}
