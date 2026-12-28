/** Molduras atras da gravura, na composicao Emblema. */
export const STREET_FRAMES = [
  { id: "gothic", label: "Arco gótico" },
  { id: "none", label: "Nenhuma" },
] as const;
export type StreetFrame = (typeof STREET_FRAMES)[number]["id"];
