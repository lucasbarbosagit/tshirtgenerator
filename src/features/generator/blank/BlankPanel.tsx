import { OptionGroup, Section } from "../controls";
import { TextFields } from "../TextFields";
import { type GeneratorController } from "../useGeneratorState";
import { WEAR_OPTIONS } from "../wearOptions";

interface PanelProps {
  generator: GeneratorController;
}

export function BlankArt({ generator }: PanelProps) {
  const { design, patch } = generator.getStyle("blank");
  return (
    <Section title="Do zero">
      <p className="hint">
        Monte a arte com textos, imagens e ícones no painel Camadas. Você também
        pode soltar um arquivo de imagem em cima da camiseta.
      </p>
      <OptionGroup
        label="Desgaste"
        options={WEAR_OPTIONS}
        value={design.wear}
        onChange={(wear) => patch({ wear })}
      />
    </Section>
  );
}

export function BlankText({ generator }: PanelProps) {
  return (
    <Section title="Texto">
      <p className="hint">
        Cada texto é uma camada: clique nele na estampa para escrever. A
        assinatura aparece no logo do peito.
      </p>
      <TextFields generator={generator} fields={["brand"]} />
    </Section>
  );
}
