export const CUT_MODES = ["person", "object", "none"] as const;
export type CutMode = (typeof CUT_MODES)[number];
