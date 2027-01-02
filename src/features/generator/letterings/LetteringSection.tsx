import { useState } from "react";
import { OptionGroup, Section } from "../controls";
import { ACCENT_INK } from "../layers/inks";
import { createLetteringLayer, isTitleLayer, type Layer } from "../layers/layer";
import { getFabric } from "../mockups";
import { type PanelProps } from "../stylePanel";
import { readArtTitle } from "./artTitle";
import { LetteringGrid } from "./LetteringGrid";
import { findLettering, moveLines, splitTitle, type LetteringId } from "./presets";

const PLACES = [
  { value: "title", label: "Trocar o título" },
  { value: "loose", label: "Adicionar solto" },
] as const;

interface LetteringSectionProps extends PanelProps {
  onAddLayer: (layer: Layer) => void;
}

/** Letreiros prontos, no lugar do titulo da arte ou soltos. */
export function LetteringSection({ generator, onAddLayer }: LetteringSectionProps) {
  const { state, patchLayer } = generator;
  const title = readArtTitle(state);
  const [place, setPlace] = useState<"title" | "loose">("title");
  const isTitle = title !== null && place === "title";
  // Ja ha um letreiro no titulo: escolher outro muda o modelo dele.
  const current = isTitle ? state.layers.find(isTitleLayer) : undefined;

  const getLines = (id: LetteringId) => {
    if (current) return moveLines(current.preset, id, current.lines);
    return isTitle && title.trim() ? splitTitle(id, title) : findLettering(id).lines;
  };

  const pick = (preset: LetteringId) => {
    const lines = getLines(preset);
    if (current) patchLayer(current.id, { preset, lines: [...lines] });
    else onAddLayer(createLetteringLayer(preset, lines, isTitle));
  };

  return (
    <Section title="Letreiros prontos">
      {title !== null && (
        <OptionGroup
          label="Ao escolher"
          options={PLACES}
          value={place}
          onChange={setPlace}
        />
      )}
      <LetteringGrid
        prefix="new"
        fabric={getFabric(state)}
        accent={current?.accent ?? ACCENT_INK}
        value={current?.preset}
        getLines={getLines}
        onPick={pick}
      />
    </Section>
  );
}
