import { OptionGroup, Slider } from "./controls";
import { showSide } from "./presets";
import { fitScale, formatCm, getPrintSize, isTooBig, type PrintSize } from "./printSize";
import { renderArt } from "./renderArt";
import { type GeneratorState, type PrintArea } from "./types";
import { type GeneratorController } from "./useGeneratorState";

// 29 x 42 e o limite da Dimona para camiseta adulta, igual ao de quem imprime
// DTF em folha A3. 32 x 46 e comum em serigrafia e DTG.
const AREAS: { value: string; label: string; area: PrintArea | null }[] = [
  { value: "free", label: "Livre", area: null },
  { value: "a4", label: "A4 · 21 × 29,7", area: { w: 21, h: 29.7 } },
  { value: "a3", label: "A3 · 29 × 42", area: { w: 29, h: 42 } },
  { value: "large", label: "32 × 46", area: { w: 32, h: 46 } },
];

const NO_ASSETS = { photo: null, cutouts: [], layerImages: {} };

/** O lado que nao esta na tela tambem precisa caber. */
function fitOther(state: GeneratorState, area: PrintArea) {
  const other = showSide(state, state.side === "front" ? "back" : "front");
  const size = getPrintSize(
    other,
    renderArt(other, { ...NO_ASSETS, background: false, draft: true }),
  );
  return size ? fitScale(other.scale, size, area) : other.scale;
}

interface PrintAreaSectionProps {
  generator: GeneratorController;
  size: PrintSize | null;
}

/** Limite da estamparia e tamanho real da estampa. */
export function PrintAreaSection({ generator, size }: PrintAreaSectionProps) {
  const { state, patch } = generator;
  const { printArea } = state;

  const choose = (area: PrintArea | null) =>
    patch({
      printArea: area,
      ...(area && {
        ...(size && { scale: fitScale(state.scale, size, area) }),
        other: { ...state.other, scale: fitOther(state, area) },
      }),
    });

  return (
    <>
      <OptionGroup
        label="Área máxima de impressão"
        options={AREAS}
        value={
          AREAS.find(
            ({ area }) => area?.w === printArea?.w && area?.h === printArea?.h,
          )?.value ?? null
        }
        onChange={(value) =>
          choose(AREAS.find((item) => item.value === value)?.area ?? null)
        }
      />
      {printArea && (
        <>
          <Slider
            label="Largura máxima"
            min={5}
            max={60}
            step={0.5}
            unit=" cm"
            value={printArea.w}
            onChange={(w) => patch({ printArea: { ...printArea, w } }, "areaW")}
          />
          <Slider
            label="Altura máxima"
            min={5}
            max={80}
            step={0.5}
            unit=" cm"
            value={printArea.h}
            onChange={(h) => patch({ printArea: { ...printArea, h } }, "areaH")}
          />
        </>
      )}
      {size && (
        <p className="hint">
          Tamanho da estampa: cerca de {formatCm(size)}.
          {!printArea && " Cada estamparia tem um limite: confira com a sua."}
        </p>
      )}
      {size && printArea && isTooBig(size, printArea) && (
        <button type="button" className="btn" onClick={() => choose(printArea)}>
          Ajustar à área
        </button>
      )}
    </>
  );
}
