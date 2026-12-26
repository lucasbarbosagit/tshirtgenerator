export const CUT_MODES = ["person", "object", "none"] as const;
export type CutMode = (typeof CUT_MODES)[number];

export const CUT_OPTIONS: { value: CutMode; label: string }[] = [
  { value: "person", label: "Pessoa" },
  { value: "object", label: "Pet ou objeto" },
  { value: "none", label: "Sem recorte" },
];
