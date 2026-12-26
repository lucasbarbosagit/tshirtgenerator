export const CUT_MODES = ["person", "object", "none"] as const;
/** Os recortes feitos por um modelo. */
export type ModelMode = "person" | "object";
/** "auto": fundo liso sai direto; o resto passa pelo modelo de pessoa. */
export type CutMode = (typeof CUT_MODES)[number] | "auto";

export const CUT_OPTIONS: { value: CutMode; label: string }[] = [
  { value: "person", label: "Pessoa" },
  { value: "object", label: "Pet ou objeto" },
  { value: "none", label: "Sem recorte" },
];
