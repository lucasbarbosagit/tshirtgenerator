/** Menu da esquerda: o que da para colocar na estampa, e a camiseta. */
export const STEPS = [
  { id: "models", label: "Modelos", icon: "all" },
  { id: "text", label: "Texto", icon: "text" },
  { id: "figures", label: "Figuras", icon: "shapes" },
  { id: "upload", label: "Enviar", icon: "upload" },
  { id: "shirt", label: "Camiseta", icon: "shirt" },
  // No computador os ajustes ficam sempre a vista, na direita.
  { id: "adjust", label: "Ajustar", icon: "sliders", isNarrowOnly: true },
] as const;
export type StepId = (typeof STEPS)[number]["id"];
