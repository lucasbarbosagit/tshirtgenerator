import { randomSeed } from "../presets";
import { type GeneratorState, type StyleId } from "../types";
import { createOption } from "./createOptions";
import { createDiscovery, drawMood, type Discovery, type MoodId } from "./moods";
import { createBrief, type Brief } from "./parsePrompt";
import {
  drawFirst,
  getFacts,
  getSignature,
  NO_LOCKS,
  shuffle,
  type Locks,
} from "./shuffle";

/** De onde vem as artes da galeria. */
export type Source =
  | { kind: "brief"; brief: Brief; /** Pedido escrito pela pessoa. */ prompt: string }
  | { kind: "discover"; discovery: Discovery }
  | { kind: "mood"; mood: MoodId }
  | { kind: "alike"; like: GeneratorState }
  | { kind: "mine" };

export interface Wall {
  source: Source;
  start: number;
  /** Quantas opcoes ja foram tentadas, com as repetidas. */
  turn: number;
  items: GeneratorState[];
  isDone: boolean;
}

/** Fica no App, para a home continuar igual quando a pessoa volta do editor. */
export interface HomeSession {
  id: number;
  /** Estilo escolhido no topo; null mistura todos. */
  style: StyleId | null;
  /** Artes que passaram pelo embaralhador; `position` e a que esta na tela. */
  deck: GeneratorState[];
  position: number;
  locks: Locks;
  wall: Wall;
  scroll: number;
}

const WALL_PAGE = 12;
const DECK_LIMIT = 30;

/** Soma uma leva de artes, sem repetir nenhuma que ja esteja na parede. */
export function growWall(wall: Wall): Wall {
  const { source } = wall;
  if (wall.isDone || source.kind === "mine" || source.kind === "discover") return { ...wall, isDone: true };
  const items = [...wall.items];
  const used = new Set(items.map((state) => getSignature(getFacts(state))));
  const goal = items.length + WALL_PAGE;
  const end = wall.turn + WALL_PAGE * 6;
  let { turn } = wall;
  for (; items.length < goal && turn < end; turn++) {
    const state =
      source.kind === "brief"
        ? createOption(source.brief, wall.start, turn)
        : source.kind === "mood"
          ? drawMood(source.mood, turn)
          : shuffle(source.like, { ...NO_LOCKS, style: true, subject: true }, items);
    if (!state) break;
    const signature = getSignature(getFacts(state));
    if (used.has(signature)) continue;
    used.add(signature);
    items.push(state);
  }
  return { ...wall, items, turn, isDone: items.length < goal };
}

export const createWall = (source: Source): Wall =>
  growWall({
    source,
    start: randomSeed(),
    turn: 0,
    items: [],
    isDone: false,
  });

/** O estilo vale para tudo na home: as camisetas do topo e a galeria. */
export const createSession = (style: StyleId | null = null): HomeSession => ({
  id: randomSeed(),
  style,
  deck: [drawFirst(style)],
  position: 0,
  locks: NO_LOCKS,
  wall: createWall(
    style
      ? { kind: "brief", brief: createBrief(style), prompt: "" }
      : { kind: "discover", discovery: createDiscovery() },
  ),
  scroll: 0,
});

/** Poe a arte na tela; as que estavam a frente dela saem da fila. */
export function addToDeck(session: HomeSession, state: GeneratorState): HomeSession {
  const deck = [...session.deck.slice(0, session.position + 1), state].slice(-DECK_LIMIT);
  return { ...session, deck, position: deck.length - 1 };
}
