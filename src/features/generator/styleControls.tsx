import { type ReactNode } from "react";
import { OptionGroup } from "./controls";
import { PinButton } from "./panelParts";
import { type Designs, type StyleId } from "./types";
import { type GeneratorController } from "./useGeneratorState";
import { WEAR_OPTIONS } from "./wearOptions";

interface StylePinProps<K extends StyleId> {
  generator: GeneratorController;
  style: K;
  /** O que fica guardado ao embaralhar. */
  pin: Designs[K]["pinned"][number];
  name: string;
}

/** Cadeado de uma escolha do estilo. */
export function StylePin<K extends StyleId>({
  generator,
  style,
  pin,
  name,
}: StylePinProps<K>) {
  const { design, togglePin } = generator.getStyle(style);
  const pinned: string[] = design.pinned;
  return (
    <PinButton
      name={name}
      isPinned={pinned.includes(pin)}
      onToggle={() => togglePin(pin)}
    />
  );
}

/** Tipos de frase: cada clique troca o texto por outro do mesmo tipo. */
export function SuggestOptions<T extends string>({
  label = "Sugerir frase",
  options,
  value,
  onPick,
}: {
  label?: string;
  options: { value: T; label: string }[];
  value: T;
  onPick: (tone: T) => void;
}) {
  return (
    <>
      <OptionGroup
        label={label}
        columns={options.length === 3 ? 3 : undefined}
        options={options}
        value={value}
        onChange={onPick}
      />
      <p className="hint">
        Clique de novo para ver outra. “Embaralhar” segue o tipo escolhido.
      </p>
    </>
  );
}

/** Acabamento da estampa e a volta ao visual sorteado. */
export function FinishOptions({
  generator,
  wear,
  onWearChange,
  children,
}: {
  generator: GeneratorController;
  wear?: number;
  onWearChange?: (wear: number) => void;
  children?: ReactNode;
}) {
  return (
    <>
      {children}
      {wear !== undefined && onWearChange && (
        <OptionGroup
          label="Desgaste"
          options={WEAR_OPTIONS}
          value={wear}
          onChange={onWearChange}
        />
      )}
      <button
        type="button"
        className="btn"
        title="Desfaz as escolhas de cor, letra e composição desta arte"
        onClick={generator.resetVisualState}
      >
        Voltar ao visual sorteado
      </button>
    </>
  );
}

/** Composicao sem figura: diz o que fazer em vez de sumir com a secao. */
export function NoFigure() {
  return (
    <p className="hint">
      Esta composição não tem figura. Escolha outra em Modelos ou coloque uma
      solta, logo abaixo.
    </p>
  );
}
