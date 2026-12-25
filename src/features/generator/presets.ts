import { pickBootDesign } from "./bootleg/design";
import { pickDesign } from "./brutal/design";
import { pickMetalDesign } from "./metal/design";
import { pickRetroDesign } from "./retro/design";
import { pickStreetDesign } from "./street/design";
import { pickTypoDesign } from "./typo/design";
import {
  type GeneratorState,
  type Side,
  type SideDesign,
  type StyleId,
} from "./types";

export const PLACEMENTS = [
  { id: "front", label: "Só frente" },
  { id: "back", label: "Só costas" },
  { id: "logo", label: "Costas + logo" },
  { id: "both", label: "Frente e costas" },
] as const;
export type Placement = (typeof PLACEMENTS)[number]["id"];

export const ART_PLACEMENT = { scale: 50, posX: 0, posY: 0 };
/** Peito esquerdo de quem veste. */
export const LOGO_PLACEMENT = { scale: 14, posX: 78, posY: 28 };

export function createDesignId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function randomSeed() {
  return Math.floor(Math.random() * 90000) + 10000;
}

export function createSide(
  seed: number,
  kind: SideDesign["kind"] = "art",
  style: StyleId = "brutal",
): SideDesign {
  return {
    kind,
    style,
    seed,
    brutal: pickDesign(seed),
    bootleg: pickBootDesign(seed),
    retro: pickRetroDesign(seed),
    metal: pickMetalDesign(seed),
    typo: pickTypoDesign(seed),
    street: pickStreetDesign(seed),
    ...(kind === "logo" ? LOGO_PLACEMENT : ART_PLACEMENT),
  };
}

export function createInitialState(seed = 20371): GeneratorState {
  return {
    ...createSide(seed),
    designId: createDesignId(),
    side: "front",
    other: createSide(seed, "none"),
    brand: "ESTAMPAÍ",
    noBrand: false,
    shirtColor: "black",
    fit: "regular",
  };
}

function toSideDesign(state: SideDesign): SideDesign {
  const { kind, style, seed, brutal, bootleg, retro, metal, typo, street } = state;
  const { scale, posX, posY } = state;
  return {
    kind,
    style,
    seed,
    brutal,
    bootleg,
    retro,
    metal,
    typo,
    street,
    scale,
    posX,
    posY,
  };
}

export const oppositeSide = (side: Side): Side =>
  side === "front" ? "back" : "front";

/** Coloca o outro lado em edicao. */
export function flipState(state: GeneratorState): GeneratorState {
  return {
    ...state,
    ...state.other,
    side: oppositeSide(state.side),
    other: toSideDesign(state),
  };
}

export function showSide(state: GeneratorState, side: Side): GeneratorState {
  return state.side === side ? state : flipState(state);
}

/** O lado que representa a camiseta: o que tem a arte principal. */
export function showMainArt(state: GeneratorState): GeneratorState {
  const front = showSide(state, "front");
  return front.kind === "art" ? front : showSide(state, "back");
}

export function getPlacement(state: GeneratorState): Placement {
  const front = showSide(state, "front");
  if (front.kind === "logo") return "logo";
  if (front.kind === "none") return "back";
  return front.other.kind === "art" ? "both" : "front";
}

/** Distribui a arte pelos lados sem perder o que ja foi criado. */
export function withPlacement(
  state: GeneratorState,
  placement: Placement,
): GeneratorState {
  if (getPlacement(state) === placement) return state;
  const front = showSide(state, "front");
  const [main, spare] =
    front.kind === "art" ? [front, front.other] : [front.other, front];
  const mainArt = { ...toSideDesign(main), ...ART_PLACEMENT };
  const empty: SideDesign = { ...toSideDesign(spare), kind: "none" };
  const logo: SideDesign = { ...mainArt, kind: "logo", ...LOGO_PLACEMENT };

  // A segunda arte nasce com os mesmos textos e fotos, em outro visual.
  const seed = (main.seed + 7919) % 100000;
  const second: SideDesign =
    spare.kind === "art"
      ? toSideDesign(spare)
      : {
          ...mainArt,
          seed,
          brutal: pickDesign(seed, main.brutal),
          bootleg: pickBootDesign(seed, main.bootleg),
          retro: pickRetroDesign(seed, main.retro),
          metal: pickMetalDesign(seed, main.metal),
          typo: pickTypoDesign(seed, main.typo),
          street: pickStreetDesign(seed, main.street),
        };

  const build = (a: SideDesign, b: SideDesign, side: Side) => {
    const next: GeneratorState = { ...state, ...a, side: "front", other: b };
    return showSide(next, side);
  };
  switch (placement) {
    case "front":
      return build(mainArt, empty, "front");
    case "back":
      return build(empty, mainArt, "back");
    case "logo":
      return build(logo, mainArt, "back");
    case "both":
      return build(mainArt, second, "back");
  }
}
