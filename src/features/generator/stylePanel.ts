import { type ComponentType } from "react";
import { type GeneratorController } from "./useGeneratorState";

export interface PanelProps {
  generator: GeneratorController;
}

export interface MessagePanelProps extends PanelProps {
  onMessage: (message: string) => void;
}

export interface PartPanelProps extends MessagePanelProps {
  /** A peca escolhida na estampa. */
  partId: string;
}

/**
 * O que cada estilo mostra no editor. A esquerda serve para colocar coisas na
 * estampa; a direita, para ajustar o que esta escolhido.
 */
export interface StylePanel {
  /** Composicoes do estilo, com a arte da pessoa. */
  Models: ComponentType<PanelProps>;
  /** Textos da estampa e sugestoes de frase. */
  Words: ComponentType<PanelProps>;
  /** O que pode ficar no lugar da figura. */
  Figures?: ComponentType<MessagePanelProps>;
  /** Fotos da pessoa, no estilo que e feito delas. */
  Photos?: ComponentType<MessagePanelProps>;
  /** Cores e acabamento, quando nada esta escolhido. */
  Whole: ComponentType<PanelProps>;
  /** Letra, efeito ou recorte da peca escolhida. */
  Part?: ComponentType<PartPanelProps>;
  /** Pecas que a pessoa troca por outra figura ou foto. */
  figureParts?: RegExp;
}
