import { type Side } from "../types";

/** Foto de alguem vestindo uma camiseta branca lisa, pronta para tingir. */
export interface Look {
  id: string;
  label: string;
  side: Side;
  /** Estampa no tamanho padrao, em pixels da foto. */
  print: {
    /** Meio da estampa e altura em que ela comeca. */
    x: number;
    top: number;
    width: number;
    /** Inclinacao do corpo, em graus. */
    angle: number;
  };
  /** Quanto reforcar as dobras: luz chapada pede mais. */
  relief: number;
}

export const LOOK_WIDTH = 1200;
export const LOOK_HEIGHT = 1600;

// Para somar um look: `<id>.webp` e `<id>-mask.webp` (branco onde e camiseta)
// em public/looks, os dois em 1200 x 1600, e uma linha aqui.
export const LOOKS: Look[] = [
  {
    id: "street-front",
    label: "Na rua",
    side: "front",
    print: { x: 592, top: 398, width: 500, angle: 0 },
    relief: 1.7,
  },
  {
    id: "look-front",
    label: "Corpo inteiro",
    side: "front",
    print: { x: 611, top: 108, width: 290, angle: 0 },
    relief: 2.6,
  },
  {
    id: "oversized-front",
    label: "Oversized",
    side: "front",
    print: { x: 600, top: 262, width: 470, angle: 0 },
    relief: 2,
  },
  {
    id: "street-back",
    label: "Na rua",
    side: "back",
    print: { x: 588, top: 372, width: 232, angle: -2 },
    relief: 1.5,
  },
];
