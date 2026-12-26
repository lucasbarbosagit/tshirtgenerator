/** Agrupa pontos vizinhos que passam no teste e devolve o tamanho de cada grupo. */
export function labelRegions(
  width: number,
  height: number,
  test: (index: number) => boolean,
) {
  const labels = new Int32Array(width * height);
  const regions: { size: number; touchesEdge: boolean; indexes: number[] }[] = [
    { size: 0, touchesEdge: false, indexes: [] },
  ];
  for (let start = 0; start < labels.length; start += 1) {
    if (labels[start] !== 0 || !test(start)) continue;
    const id = regions.length;
    const region = { size: 0, touchesEdge: false, indexes: [] as number[] };
    regions.push(region);
    const stack = [start];
    labels[start] = id;
    while (stack.length > 0) {
      const index = stack.pop() as number;
      const x = index % width;
      const y = (index - x) / width;
      region.size += 1;
      region.indexes.push(index);
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
        region.touchesEdge = true;
      }
      const visit = (next: number) => {
        if (labels[next] === 0 && test(next)) {
          labels[next] = id;
          stack.push(next);
        }
      };
      if (x > 0) visit(index - 1);
      if (x < width - 1) visit(index + 1);
      if (y > 0) visit(index - width);
      if (y < height - 1) visit(index + width);
    }
  }
  return { labels, regions };
}
