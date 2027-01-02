import { randomSeed } from "../presets";
import { type GeneratorState, type StyleId } from "../types";
import { createDesign } from "./createOptions";
import { createBrief } from "./parsePrompt";
import { getFacts, type ArtFacts } from "./shuffle";

// Entradas para quem nao conhece o nome dos estilos. Como os cadeados, um gosto
// filtra o sorteio de cada estilo; nunca forca uma combinacao nova.

interface Pick {
  style: StyleId;
  /** Ids das figuras; sem `subjects` nem `titles`, vale o estilo inteiro. */
  subjects?: readonly string[];
  titles?: readonly string[];
}

interface Mood {
  id: string;
  label: string;
  line: string;
  color: string;
  /** O primeiro e o mais tipico: faz a capa. */
  picks: readonly Pick[];
}

export const MOODS = [
  {
    id: "dark",
    label: "Sombrio",
    line: "Corvo, caveira e anjo caído",
    color: "#9a6bff",
    picks: [
      { style: "metal", subjects: ["raven", "fallen", "skull", "gargoyle"] },
      { style: "glitch", subjects: ["skull"] },
      { style: "metal" },
      { style: "brutal", titles: ["Memento mori", "Vanitas", "Dust to dust"] },
      { style: "street", titles: ["Noturna", "Átropos"] },
    ],
  },
  {
    id: "funny",
    label: "Engraçado",
    line: "Aviso, desculpa e piada seca",
    color: "#ffc61a",
    picks: [
      { style: "brutal", subjects: ["computer"] },
      {
        style: "typo",
        titles: [
          "Fiado só amanhã",
          "Volto já",
          "Hoje não",
          "Só mais cinco minutos",
          "Gambiarra",
          "Perrengue",
          "Overthinking",
          "Preguiça",
          "Empurre",
        ],
      },
      {
        style: "brutal",
        titles: ["Segunda-feira", "Finados", "Dead tired", "Sorria", "Jardim"],
      },
      { style: "glitch", titles: ["Unread", "Blocked", "Incognito"] },
    ],
  },
  {
    id: "museum",
    label: "De museu",
    line: "Estátua, flor e gravura antiga",
    color: "#3fbf7f",
    picks: [
      { style: "street", subjects: ["peony", "hands", "moth"] },
      { style: "metal", subjects: ["youth"] },
      { style: "brutal", subjects: ["verus", "goddess", "hands"] },
      { style: "street", subjects: ["michael", "raphael", "uriel", "peony"] },
      { style: "glitch", subjects: ["verus", "goddess"] },
    ],
  },
  {
    id: "summer",
    label: "Verão sem fim",
    line: "Praia, palmeira e neon",
    color: "#ff74b5",
    picks: [
      { style: "eighties" },
      { style: "eighties" },
      { style: "typo", titles: ["Maresia", "Feriado"] },
    ],
  },
  {
    id: "broken",
    label: "Tela travada",
    line: "Erro, sinal ruim e arquivo perdido",
    color: "#2fb5c9",
    picks: [{ style: "glitch" }, { style: "brutal", subjects: ["computer"] }],
  },
  {
    id: "words",
    label: "Só a palavra",
    line: "Nenhum desenho, a letra faz tudo",
    color: "#ff7a1a",
    picks: [
      { style: "typo" },
      { style: "metal", subjects: ["logo"] },
      { style: "typo" },
      { style: "street", subjects: ["stack"] },
    ],
  },
] as const satisfies readonly Mood[];
export type MoodId = (typeof MOODS)[number]["id"];

export const getMood = (id: MoodId): Mood =>
  MOODS.find((mood) => mood.id === id) ?? MOODS[0];

const fits = ({ subject, title }: ArtFacts, { subjects, titles }: Pick) =>
  (!subjects || subjects.includes(subject.id)) && (!titles || titles.includes(title));

/** Um gosto raro em um estilo aparece bem antes disso. */
const TRIES = 400;

const draw = (style: StyleId) =>
  createDesign(createBrief(style), randomSeed(), randomSeed());

/** Arte na posicao `turn` de um gosto: os estilos dele se revezam. */
export function drawMood(id: MoodId, turn: number): GeneratorState | null {
  const { picks } = getMood(id);
  const pick = picks[turn % picks.length];
  for (let i = 0; i < TRIES; i++) {
    const state = draw(pick.style);
    if (fits(getFacts(state), pick)) return state;
  }
  return null;
}

interface StyleStory {
  style: StyleId;
  color: string;
  /** O que e e de onde vem, para quem nunca ouviu o nome. */
  story: string;
}

export const STORIES: readonly StyleStory[] = [
  {
    style: "metal",
    color: "#9a6bff",
    story:
      "Letra medieval, corvo, anjo caído e verso de Poe. Vem das capas de disco e das camisetas de turnê.",
  },
  {
    style: "brutal",
    color: "#ffc61a",
    story:
      "Letra enorme, foto granulada e uma cor só. O nome vem dos prédios de concreto aparente dos anos 50.",
  },
  {
    style: "glitch",
    color: "#2fb5c9",
    story:
      "A imagem falha no meio do caminho. Nasceu do defeito: fita gasta, sinal ruim, arquivo corrompido.",
  },
  {
    style: "street",
    color: "#ff7a1a",
    story:
      "Flor, mãos e arcanjo em traço fino, como nos livros antigos, com a letra grande das marcas de rua.",
  },
  {
    style: "eighties",
    color: "#ff74b5",
    story:
      "Sol em faixas, palmeira e letra de pincel. É o verão dos fliperamas e das capas de fita cassete.",
  },
  {
    style: "typo",
    color: "#3fbf7f",
    story:
      "Placa de bar, aviso de porta e verbete de dicionário. A frase é o desenho inteiro.",
  },
  {
    style: "bootleg",
    color: "#e5391f",
    story:
      "Fotos recortadas e nome cromado. Vem das camisetas de rap vendidas na porta dos shows nos anos 90.",
  },
];

/** Sorteios para achar exemplos diferentes entre si. */
const SAMPLE = 60;

interface Example {
  state: GeneratorState;
  facts: ArtFacts;
}

/** Quantas coisas a arte tem de novo em relacao as ja escolhidas. */
function getNovelty(example: Example, chosen: readonly Example[]) {
  const isNew = (read: (item: Example) => string) =>
    chosen.every((item) => read(item) !== read(example));
  return (
    (isNew(({ facts }) => facts.subject.id) ? 4 : 0) +
    (isNew(({ state }) => state.shirtColor) ? 3 : 0) +
    (isNew(({ facts }) => facts.layout) ? 2 : 0) +
    (isNew(({ facts }) => facts.palette) ? 2 : 0) +
    (isNew(({ facts }) => facts.title) ? 1 : 0)
  );
}

/** Exemplos que mostram o quanto um estilo varia. */
export function drawExamples(style: StyleId, count: number): GeneratorState[] {
  const pool = Array.from({ length: SAMPLE }, (): Example => {
    const state = draw(style);
    return { state, facts: getFacts(state) };
  });
  const chosen = [pool[0]];
  while (chosen.length < count) {
    chosen.push(
      pool.reduce((best, item) =>
        getNovelty(item, chosen) > getNovelty(best, chosen) ? item : best,
      ),
    );
  }
  return chosen.map(({ state }) => state);
}

/** Tudo que a pagina de descoberta mostra, sorteado de uma vez. */
export interface Discovery {
  moods: { id: MoodId; state: GeneratorState }[];
  chapters: (StyleStory & { examples: GeneratorState[] })[];
}

export function createDiscovery(): Discovery {
  const moods: Discovery["moods"] = [];
  const used = new Set<string>();
  for (const { id } of MOODS) {
    // Seis capas com a mesma figura diriam que tudo e igual.
    for (let i = 0; i < 12; i++) {
      const state = drawMood(id, 0);
      if (!state) continue;
      const { subject } = getFacts(state);
      if (used.has(subject.id) && i < 11) continue;
      used.add(subject.id);
      moods.push({ id, state });
      break;
    }
  }
  return {
    moods,
    chapters: STORIES.map((story) => ({
      ...story,
      examples: drawExamples(story.style, 4),
    })),
  };
}
