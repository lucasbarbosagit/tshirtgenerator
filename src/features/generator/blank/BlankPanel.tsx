import { OptionGroup } from "../controls";
import { type PanelProps } from "../stylePanel";
import { TextFields } from "../TextFields";
import { WEAR_OPTIONS } from "../wearOptions";

export function BlankModels() {
  return (
    <p className="hint">
      Aqui a arte é montada por você: adicione textos, figuras e as suas imagens
      pelo menu ao lado.
    </p>
  );
}

export function BlankWords({ generator }: PanelProps) {
  return (
    <>
      <TextFields generator={generator} fields={["brand"]} />
      <p className="hint">A assinatura aparece no logo do peito.</p>
    </>
  );
}

export function BlankWhole({ generator }: PanelProps) {
  const { design, patch } = generator.getStyle("blank");
  return (
    <OptionGroup
      label="Desgaste"
      options={WEAR_OPTIONS}
      value={design.wear}
      onChange={(wear) => patch({ wear })}
    />
  );
}
