import { fbm, noise, smooth } from "../print/imagery";
import { type ToneMap } from "../print/tone";

const cache = new WeakMap<ToneMap, ToneMap>();

/** So luz e sombra, com granulado e bordas gastas, para imprimir em uma cor. */
export function stainMap(map: ToneMap): ToneMap {
  const ready = cache.get(map);
  if (ready) return ready;
  const { width, height } = map;
  const tone = new Float32Array(width * height);
  const alpha = new Float32Array(width * height);
  const rim = Math.min(width, height) * 0.09;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = y * width + x;
      const grain = (noise(x * 0.9, y * 0.9) - 0.5) * 0.2;
      const cloud = (fbm(x / 46, y / 46, 3) - 0.44) * 0.4;
      tone[i] = smooth(0.4, 0.56, map.tone[i] + grain + cloud);
      // A foto retangular perde os cantos retos.
      const edge = Math.min(x, y, width - 1 - x, height - 1 - y) / rim;
      const torn = edge + (fbm(x / 13, y / 13, 4) - 0.5) * 2.2;
      alpha[i] = torn > 0.45 ? map.alpha[i] : 0;
    }
  }
  const result: ToneMap = { width, height, tone, alpha, fit: map.fit };
  cache.set(map, result);
  return result;
}
