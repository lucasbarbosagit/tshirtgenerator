// So tons escuros: as artes usam tinta clara e sumiriam em tecido claro.
export const SHIRT_COLORS = [
  { id: "black", label: "Preta", hex: "#17171a" },
  { id: "graphite", label: "Grafite", hex: "#3c3e43" },
  { id: "navy", label: "Marinho", hex: "#1a2440" },
  { id: "wine", label: "Vinho", hex: "#481822" },
  { id: "forest", label: "Verde", hex: "#1f3a2c" },
  { id: "brown", label: "Marrom", hex: "#3d2b20" },
] as const;
export type ShirtColorId = (typeof SHIRT_COLORS)[number]["id"];

export const getShirtHex = (id: ShirtColorId) =>
  SHIRT_COLORS.find((color) => color.id === id)?.hex ?? SHIRT_COLORS[0].hex;
