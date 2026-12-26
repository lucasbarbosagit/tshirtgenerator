import { type PartEdit } from "../types";

export const BLANK_LAYOUTS = [{ id: "livre", label: "" }] as const;

/** A arte vem toda das camadas; aqui fica so o acabamento. */
export interface BlankDesign {
  palette: string;
  wear: number;
  pinned: string[];
  offsets: Partial<Record<string, Partial<Record<string, PartEdit>>>>;
}

export const pickBlankDesign = (
  _seed: number,
  current?: BlankDesign,
): BlankDesign =>
  current ?? { palette: "", wear: 0, pinned: [], offsets: {} };
