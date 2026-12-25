// Os tons escuros recebem tinta clara; o branco pede a versao de tinta escura.
export const SHIRT_COLORS = [
  { id: "black", label: "Preta", hex: "#17171a" },
  { id: "white", label: "Branca", hex: "#eeece8" },
  { id: "washed", label: "Preta lavada", hex: "#45464a" },
  { id: "graphite", label: "Grafite", hex: "#3c3e43" },
  { id: "navy", label: "Marinho", hex: "#1a2440" },
  { id: "red", label: "Vermelha", hex: "#a81c1e" },
  { id: "wine", label: "Vinho", hex: "#481822" },
  { id: "forest", label: "Verde", hex: "#1f3a2c" },
  { id: "brown", label: "Marrom", hex: "#3d2b20" },
] as const;
export type ShirtColorId = (typeof SHIRT_COLORS)[number]["id"];

export const getShirtHex = (id: ShirtColorId) =>
  SHIRT_COLORS.find((color) => color.id === id)?.hex ?? SHIRT_COLORS[0].hex;

export const SHIRT_FITS = [
  { id: "regular", label: "Normal" },
  { id: "oversized", label: "Oversized" },
  { id: "raglan", label: "Raglan" },
] as const;
export type ShirtFit = (typeof SHIRT_FITS)[number]["id"];

/** Tecido escuro leva tinta clara, e o contrario. */
export type Fabric = "dark" | "light";
