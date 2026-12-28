import { type StyleId } from "../types";

interface HomeStyle {
  id: StyleId;
  name: string;
  about: string;
  /** Pedido que traz seis opcoes do estilo. */
  prompt: string;
  /** Camiseta da vitrine, escolhida a dedo. */
  example: { prompt: string; seed: number };
}

/** Vitrine da home, na ordem em que aparece. */
export const HOME_STYLES: HomeStyle[] = [
  {
    id: "brutal",
    name: "Neo-brutalism",
    about: "Letra pesada, imagem em pontos e cor chapada",
    prompt: "neo-brutalism",
    example: { prompt: "Neo-brutalism vermelho com caveira, escrito “Memento mori”", seed: 20376 },
  },
  {
    id: "street",
    name: "Streetwear",
    about: "Anjos, flores e estátuas com título grande nas costas",
    prompt: "streetwear",
    example: { prompt: "Streetwear com São Miguel vermelho, camiseta oversized lavada", seed: 20376 },
  },
  {
    id: "metal",
    name: "Gótico",
    about: "Letra de banda com anjos de cemitério, rosas e morcegos",
    prompt: "gótico",
    example: { prompt: "Gótico branco com anjo chorando, camiseta oversized preta", seed: 28440 },
  },
  {
    id: "typo",
    name: "Só texto",
    about: "Palavras com significado, repetidas ou cruzadas por uma cursiva",
    prompt: "só texto",
    example: { prompt: "Só texto dicionário vermelho", seed: 12 },
  },
  {
    id: "retro",
    name: "Anos 70",
    about: "Carro antigo, sol listrado, praia e estrada",
    prompt: "retrô anos 70",
    example: { prompt: "Retrô anos 70 com fusca, camiseta preta", seed: 72 },
  },
  {
    id: "eighties",
    name: "Anos 80",
    about: "Carro neon, coqueiros, cromado e pôr do sol",
    prompt: "retrô anos 80",
    example: { prompt: "Retrô anos 80 colorido com carro, escrito “Copacabana” e “Verão de 1986”", seed: 40000 },
  },
  {
    id: "bootleg",
    name: "Bootleg",
    about: "Homenagem com foto, como nas camisetas de rap dos anos 90",
    prompt: "bootleg",
    example: { prompt: "Homenagem dourada para minha mãe Pérola, com raios", seed: 51304 },
  },
];
