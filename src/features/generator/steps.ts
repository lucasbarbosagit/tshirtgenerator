export const STEPS = [
  { id: "art", label: "Arte" },
  { id: "text", label: "Texto" },
  { id: "shirt", label: "Camiseta" },
] as const;
export type StepId = (typeof STEPS)[number]["id"];
