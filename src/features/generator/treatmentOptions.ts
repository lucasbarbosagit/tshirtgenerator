import { type Treatment } from "./print/tone";

export const TREATMENT_OPTIONS: { value: Treatment; label: string }[] = [
  { value: "dots", label: "Pontos" },
  { value: "lines", label: "Linhas" },
  { value: "pixels", label: "Xerox" },
  { value: "none", label: "Nenhum" },
];
