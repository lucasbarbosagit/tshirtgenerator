import { FIGURE_FILES } from "./print/figures";

/** Figuras sem fundo que entram em qualquer estilo, como peca solta. */
export const LOOSE_FIGURES = [
  { label: "São Miguel", file: FIGURE_FILES.michael },
  { label: "São Rafael", file: FIGURE_FILES.raphael },
  { label: "Uriel", file: FIGURE_FILES.uriel },
  { label: "Anjo com livro", file: FIGURE_FILES.scribe },
  { label: "Busto", file: FIGURE_FILES.youth },
  { label: "Deusa", file: "/figures/brutal-goddess.webp" },
  { label: "Imperador", file: "/figures/brutal-verus.webp" },
  { label: "Mãos em oração", file: FIGURE_FILES.hands },
  { label: "Peônia", file: FIGURE_FILES.peony },
  { label: "Rosas", file: FIGURE_FILES.roses },
  { label: "Rosa", file: "/figures/rose.webp" },
  { label: "Mariposa", file: FIGURE_FILES.moth },
  { label: "Morcego", file: "/figures/bat.webp" },
  { label: "Coração", file: "/figures/brutal-heart.webp" },
  { label: "Corrente", file: "/figures/brutal-chain.webp" },
  { label: "Prédio", file: "/figures/brutal-tower.webp" },
];

/** Baixa a figura do site no formato de um arquivo enviado. */
export async function fetchFigure(file: string) {
  const response = await fetch(file);
  if (!response.ok) throw new Error("Não foi possível abrir a figura");
  const blob = await response.blob();
  return new File([blob], file.split("/").pop() ?? "figura", { type: "image/webp" });
}
