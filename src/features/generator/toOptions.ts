/** Catalogo do estilo no formato dos botoes de escolha. */
export const toOptions = <T extends string>(
  items: readonly { id: T; label: string }[],
) => items.map(({ id, label }) => ({ value: id, label }));
