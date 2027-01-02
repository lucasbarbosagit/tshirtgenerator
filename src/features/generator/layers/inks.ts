import { type Fabric } from "../shirtColors";

/** Tinta que aparece em qualquer camiseta. */
export const AUTO_INK: Record<Fabric, string> = {
  dark: "#f2eee3",
  light: "#17171a",
};

/** Segunda cor de um letreiro novo; le bem no claro e no escuro. */
export const ACCENT_INK = "#f0432a";

/** Cores a mao para as camadas da pessoa. */
export const INKS = [
  { id: "#f2eee3", label: "Creme" },
  { id: "#17171a", label: "Preto" },
  { id: "#e0261d", label: "Vermelho" },
  { id: "#ffc931", label: "Amarelo" },
  { id: "#2f6bff", label: "Azul" },
].map((ink) => ({ ...ink, background: ink.id }));
