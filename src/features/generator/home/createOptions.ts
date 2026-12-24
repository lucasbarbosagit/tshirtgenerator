import {
  BACKDROPS,
  BOOT_PALETTES,
  LAYOUTS,
  pickBootDesign,
  SHAPES,
} from "../bootleg/design";
import {
  COMPOSITIONS,
  PALETTES,
  pickCopy,
  pickDesign,
} from "../brutal/design";
import { createInitialState, randomSeed, withPlacement } from "../presets";
import {
  METAL_LAYOUTS,
  METAL_PALETTES,
  pickMetalCopy,
  pickMetalDesign,
} from "../metal/design";
import {
  pickRetroCopy,
  pickRetroDesign,
  RETRO_LAYOUTS,
  RETRO_PALETTES,
} from "../retro/design";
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

  let { brutal, bootleg, retro, metal } = base;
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
    if (!brief.title) {
      brutal = { ...brutal, ...pickCopy(brutal.image, seed) };
    }
  } else if (brief.style === "retro") {
    if (brief.title) {
      retro = pickRetroDesign(seed, {
        ...retro,
        headline: brief.title,
        tagline: brief.phrase ?? "",
        footnote: "",
        pinned: ["text"],
      });
    }
    retro = {
      ...retro,
      layout: brief.retroLayout ?? at(RETRO_LAYOUTS).id,
      palette: brief.color ?? at(RETRO_PALETTES).id,
      scene: brief.scene ?? retro.scene,
      pinned: brief.retroPins,
    };
    if (!brief.title) {
      retro = { ...retro, ...pickRetroCopy(retro.scene, seed) };
    }
  } else if (brief.style === "metal") {
    if (brief.title) {
      metal = pickMetalDesign(seed, {
        ...metal,
        band: brief.title,
        verse: brief.phrase ?? "",
        pinned: ["text"],
      });
    }
    metal = {
      ...metal,
      layout: brief.metalLayout ?? at(METAL_LAYOUTS).id,
      palette: brief.color ?? at(METAL_PALETTES).id,
      subject: brief.subject ?? metal.subject,
      wings: brief.hasWings || metal.wings,
      pinned: brief.metalPins,
    };
    if (!brief.title) {
      metal = { ...metal, ...pickMetalCopy(metal.subject, seed) };
    }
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

  const state: GeneratorState = {
    ...base,
    style: brief.style,
    brutal,
    bootleg,
    retro,
    metal,
  };
  return brief.placement ? withPlacement(state, brief.placement) : state;
}

export function createOptions(brief: Brief): GeneratorState[] {
  // Turnos seguidos: nenhuma composicao se repete entre as opcoes.
  const start = randomSeed();
  return Array.from({ length: OPTION_COUNT }, (_, index) =>
    createDesign(brief, randomSeed(), start + index),
  );
}
