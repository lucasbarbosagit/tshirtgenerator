import { useMemo, useState } from "react";
import { OptionGroup, Section } from "./controls";
import { Icon } from "./Icon";
import {
  exportArtAsPng,
  exportArtAsSvg,
  getPrintedSides,
  PNG_WIDTHS,
  type ExportResult,
  type PngWidth,
} from "./exporters";
import { formatWidth, getSheetWidth } from "./printSize";
import { ART_WIDTH, measureArt } from "./renderArt";
import { STYLES } from "./styles";
import { type GeneratorState } from "./types";

const SIZES = PNG_WIDTHS.map((value) => ({ value, label: `${value}px` }));

interface ExportSectionProps {
  state: GeneratorState;
  onMessage: (message: string) => void;
  onClose: () => void;
}

export function ExportSection({ state, onMessage, onClose }: ExportSectionProps) {
  const [transparent, setTransparent] = useState(true);
  const [width, setWidth] = useState<PngWidth>(2400);
  const [busy, setBusy] = useState(false);

  const sides = useMemo(() => getPrintedSides(state), [state]);
  /** Largura de cada arquivo na camiseta, em cm. */
  const sheets = useMemo(
    () =>
      sides.map(
        (side) =>
          (getSheetWidth(side.scale) * measureArt(side).frame.w) / ART_WIDTH,
      ),
    [sides],
  );
  const hasGlow = sides.some(
    (side) => side.kind === "art" && STYLES[side.style].hasGlow,
  );

  const run = async (
    format: string,
    task: (side: GeneratorState) => Promise<ExportResult>,
  ) => {
    setBusy(true);
    try {
      let fontsEmbedded = true;
      for (const side of sides) {
        const result = await task(side);
        fontsEmbedded = fontsEmbedded && result.fontsEmbedded;
      }
      const done =
        sides.length > 1
          ? `${format} da frente e das costas exportados`
          : `${format} exportado`;
      onMessage(
        fontsEmbedded ? done : `${done} sem as fontes: verifique a internet`,
      );
    } catch (error) {
      console.error(error);
      onMessage(`Não foi possível exportar o ${format}`);
    }
    setBusy(false);
  };

  return (
    <Section
      title="Baixar"
      action={
        <button
          type="button"
          className="icon-btn"
          aria-label="Fechar"
          title="Voltar aos ajustes (Esc)"
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
      }
    >
      <OptionGroup
        label="Largura do PNG"
        columns={3}
        options={SIZES}
        value={width}
        onChange={setWidth}
      />
      <p className="hint">
        {sides
          .map(({ side, scale }, i) => {
            const sheet = sheets[i];
            const dpi = Math.round(width / (getSheetWidth(scale) / 2.54));
            const name = side === "front" ? "Frente" : "Costas";
            return `${name}: imprima o PNG com ${formatWidth(sheet)} de largura (${dpi} DPI).`;
          })
          .join(" ")}
      </p>
      <label className="check-row">
        <input
          type="checkbox"
          checked={transparent}
          onChange={(event) => setTransparent(event.target.checked)}
        />
        Sem fundo (transparente)
      </label>
      {sides.length > 1 && (
        <p className="hint">Sai um arquivo para a frente e outro para as costas.</p>
      )}
      {transparent && hasGlow && (
        <p className="hint">
          No PNG, os brilhos viram pontinhos para não mancharem na impressão.
        </p>
      )}
      <div className="button-row">
        <button
          type="button"
          className="btn"
          disabled={busy}
          onClick={() => run("SVG", (side) => exportArtAsSvg(side, { transparent }))}
        >
          SVG
        </button>
        <button
          type="button"
          className="btn"
          disabled={busy}
          onClick={() =>
            run("PNG", (side) =>
              exportArtAsPng(side, { transparent, width }),
            )
          }
        >
          PNG
        </button>
      </div>
    </Section>
  );
}
