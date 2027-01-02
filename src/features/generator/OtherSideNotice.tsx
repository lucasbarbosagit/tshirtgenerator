import { Section } from "./controls";
import { type GeneratorController } from "./useGeneratorState";

/** Lado sem arte: leva a pessoa para o lado que tem. */
export function OtherSideNotice({ generator }: { generator: GeneratorController }) {
  const { state, showSide } = generator;
  const isFront = state.side === "front";
  return (
    <Section title={state.kind === "logo" ? "Logo no peito" : "Lado vazio"}>
      <p className="hint">
        A arte principal está {isFront ? "nas costas" : "na frente"}.
      </p>
      <button
        type="button"
        className="btn"
        onClick={() => showSide(isFront ? "back" : "front")}
      >
        {isFront ? "Ir para as costas" : "Ir para a frente"}
      </button>
    </Section>
  );
}
