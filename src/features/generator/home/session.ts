import { type GeneratorState } from "../types";
import { type Brief } from "./parsePrompt";

export interface HomeSession {
  prompt: string;
  brief: Brief | null;
  options: GeneratorState[];
}

export const EMPTY_SESSION: HomeSession = {
  prompt: "",
  brief: null,
  options: [],
};
