import { useState } from "react";
import { OptionGroup, Section } from "./controls";
import {
  exportArtAsPng,
  exportArtAsSvg,
  PNG_WIDTHS,
  type ExportResult,
  type PngWidth,
} from "./exporters";
import { type GeneratorState } from "./types";

const SIZES = PNG_WIDTHS.map((value) => ({ value, label: `${value}px` }));

interface ExportSectionProps {
  state: GeneratorState;
  onMessage: (message: string) => void;
}

export function ExportSection({ state, onMessage }: ExportSectionProps) {
  const [transparent, setTransparent] = useState(true);
  const [width, setWidth] = useState<PngWidth>(2400);
  const [busy, setBusy] = useState(false);

  const run = async (format: string, task: () => Promise<ExportResult>) => {
    setBusy(true);
    try {
      const { fontsEmbedded } = await task();
      onMessage(
        fontsEmbedded
          ? `${format} exportado`
          : `${format} exportado sem as fontes: verifique a internet`,
      );
    } catch (error) {
      console.error(error);
      onMessage(`Não foi possível exportar o ${format}`);
    }
    setBusy(false);
  };

  return (
    <Section title="Exportar">
      <OptionGroup
        label="Largura do PNG"
        columns={3}
        options={SIZES}
        value={width}
        onChange={setWidth}
      />
      <label className="check-row">
        <input
          type="checkbox"
          checked={transparent}
          onChange={(event) => setTransparent(event.target.checked)}
        />
        Sem fundo (transparente)
      </label>
      {transparent && state.style === "bootleg" && (
        <p className="hint">
          No PNG, os brilhos viram pontinhos para não mancharem na impressão.
        </p>
      )}
      <div className="button-row">
        <button
          type="button"
          className="btn"
          disabled={busy}
          onClick={() => run("SVG", () => exportArtAsSvg(state, { transparent }))}
        >
          SVG
        </button>
        <button
          type="button"
          className="btn"
          disabled={busy}
          onClick={() =>
            run("PNG", () => exportArtAsPng(state, { transparent, width }))
          }
        >
          PNG
        </button>
      </div>
    </Section>
  );
}
