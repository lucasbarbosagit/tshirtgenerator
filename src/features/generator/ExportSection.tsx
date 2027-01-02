import { useMemo, useState } from "react";
import { OptionGroup, Section } from "./controls";
import { Icon } from "./Icon";
import {
  exportArtAsPng,
  exportArtAsSvg,
  getPrintedSides,
  getPrintWidth,
  PNG_WIDTHS,
  type PngWidth,
} from "./exporters";
import { exportShirtPhoto } from "./looks/drawShirt";
import { formatWidth, getDpi, getSheetWidth } from "./printSize";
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
  /** Cada arquivo na camiseta: largura em cm e pontos para imprimir. */
  const files = useMemo(
    () =>
      sides.map((side) => {
        const { frame } = measureArt(side);
        return {
          side,
          name: side.side === "front" ? "frente" : "costas",
          cm: (getSheetWidth(side.scale) * frame.w) / ART_WIDTH,
          width: getPrintWidth(side, frame),
        };
      }),
    [sides],
  );
  const hasTwo = files.length > 1;
  const hasGlow = sides.some(
    (side) => side.kind === "art" && STYLES[side.style].hasGlow,
  );

  const run = async (
    done: string,
    task: (file: (typeof files)[number]) => Promise<{ fontsEmbedded: boolean } | void>,
  ) => {
    setBusy(true);
    try {
      let hasFonts = true;
      for (const file of files) {
        const result = await task(file);
        if (result && !result.fontsEmbedded) hasFonts = false;
      }
      onMessage(hasFonts ? done : `${done}, mas sem as fontes: verifique a internet`);
    } catch (error) {
      console.error(error);
      onMessage("Não foi possível baixar. Tente de novo.");
    }
    setBusy(false);
  };

  const sizes = files
    .map(({ name, cm }) => (hasTwo ? `${name} com ${formatWidth(cm)}` : formatWidth(cm)))
    .join(" e ");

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
      <button
        type="button"
        className="download-option"
        disabled={busy}
        onClick={() =>
          run("Arte para imprimir baixada", ({ side, width: pixels }) =>
            exportArtAsPng(side, { transparent: true, width: pixels }),
          )
        }
      >
        <Icon name="shirt" />
        <span>
          <strong>Para imprimir</strong>
          Só a arte, sem fundo e em alta qualidade
        </span>
      </button>
      <button
        type="button"
        className="download-option"
        disabled={busy}
        onClick={() => run("Foto baixada", ({ side }) => exportShirtPhoto(side))}
      >
        <Icon name="image" />
        <span>
          <strong>Para postar</strong>
          Foto da camiseta vestida, com a sua arte
        </span>
      </button>
      {hasTwo && (
        <p className="hint">Sai um arquivo para a frente e outro para as costas.</p>
      )}
      <div className="print-help">
        <h3>Como virar camiseta</h3>
        <p>
          Mande o arquivo “Para imprimir” a uma estamparia que trabalhe com DTF e
          peça a largura certa: {sizes}.
        </p>
      </div>
      <details className="more-options">
        <summary>Outros formatos</summary>
        <div className="more-options-body">
          <OptionGroup
            label="Largura do PNG"
            columns={3}
            options={SIZES}
            value={width}
            onChange={setWidth}
          />
          <p className="hint">
            {files
              .map(({ side, name }) => `${getDpi(side, width)} DPI na ${name}`)
              .join(", ")
              .replace("na costas", "nas costas")}
            .
          </p>
          <label className="check-row">
            <input
              type="checkbox"
              checked={transparent}
              onChange={(event) => setTransparent(event.target.checked)}
            />
            Sem fundo (transparente)
          </label>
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
              onClick={() =>
                run("SVG baixado", ({ side }) => exportArtAsSvg(side, { transparent }))
              }
            >
              SVG
            </button>
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={() =>
                run("PNG baixado", ({ side }) =>
                  exportArtAsPng(side, { transparent, width }),
                )
              }
            >
              PNG
            </button>
          </div>
        </div>
      </details>
    </Section>
  );
}
