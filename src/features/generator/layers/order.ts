import { type ArtPart } from "../art";
import { type GeneratorController } from "../useGeneratorState";

/** Camadas da frente para tras, como a lista mostra; sem as removidas. */
export const listRows = (generator: GeneratorController, parts: ArtPart[]) =>
  parts.filter(({ id }) => !generator.getEdit(id).isRemoved).reverse();

/** Leva uma camada para outra linha da lista. */
export function moveRow(
  generator: GeneratorController,
  parts: ArtPart[],
  from: number,
  to: number,
) {
  if (from === to) return;
  const ids = listRows(generator, parts).map(({ id }) => id);
  ids.splice(to, 0, ...ids.splice(from, 1));
  ids.reverse();
  // As removidas guardam o lugar, para voltarem onde estavam.
  generator.setOrder(
    parts.map(({ id }) =>
      generator.getEdit(id).isRemoved ? id : (ids.shift() ?? id),
    ),
  );
}
