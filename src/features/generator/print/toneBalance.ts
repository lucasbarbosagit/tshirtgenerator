/** Media de uma janela quadrada, usada para comparar o ponto com a vizinhanca. */
function boxBlur(source: Float32Array, width: number, height: number, r: number) {
  const pass = (input: Float32Array, horizontal: boolean) => {
    const output = new Float32Array(input.length);
    const length = horizontal ? width : height;
    const lanes = horizontal ? height : width;
    const at = (lane: number, i: number) =>
      horizontal ? lane * width + i : i * width + lane;
    for (let lane = 0; lane < lanes; lane += 1) {
      let sum = 0;
      let count = 0;
      for (let i = -r; i < length; i += 1) {
        if (i + r < length) {
          sum += input[at(lane, i + r)];
          count += 1;
        }
        if (i - r - 1 >= 0) {
          sum -= input[at(lane, i - r - 1)];
          count -= 1;
        }
        if (i >= 0) output[at(lane, i)] = sum / count;
      }
    }
    return output;
  };
  return pass(pass(source, true), false);
}

function median(values: Float32Array, alpha: Float32Array) {
  const visible = values.filter((_, i) => alpha[i] >= 0.5).sort();
  return visible[Math.floor(visible.length / 2)] ?? 0.5;
}

/** Tom medio que uma area precisa ter para sobreviver a reticula. */
const TARGET = 0.31;

/**
 * Foto escura: cada regiao recebe a propria correcao, para um rosto na sombra
 * aparecer sem estourar o que ja esta claro. Preto e branco puros nao mudam, e
 * foto bem exposta passa intacta.
 */
function liftShadows(
  tone: Float32Array,
  alpha: Float32Array,
  width: number,
  height: number,
) {
  const strength = Math.max(0, Math.min(1, (0.42 - median(tone, alpha)) / 0.17));
  if (strength === 0) return tone;
  const around = boxBlur(tone, width, height, Math.round(Math.max(width, height) / 11));
  return tone.map((value, i) => {
    const local = Math.max(0.04, Math.min(0.96, around[i]));
    const power = Math.max(0.42, Math.min(1, Math.log(TARGET) / Math.log(local)));
    // Fundo quase preto continua preto: clarear ali so levanta granulado.
    const toe = Math.max(0, Math.min(1, (value - 0.03) / 0.09));
    return value ** (1 + (power - 1) * strength * toe);
  });
}

/** Prepara a foto para uma cor so: niveis, contraste local e sombras. */
export function balanceTones(
  gray: Float32Array,
  alpha: Float32Array,
  width: number,
  height: number,
): Float32Array {
  // Niveis automaticos: reticula precisa de preto e branco de verdade.
  const visible = gray.filter((_, i) => alpha[i] >= 0.5).sort();
  const low = visible[Math.floor(visible.length * 0.02)] ?? 0;
  const high = visible[Math.floor(visible.length * 0.98)] ?? 1;
  const range = Math.max(0.05, high - low);
  const blurred = boxBlur(gray, width, height, 20);
  const tone = gray.map((value, i) => {
    const boosted = value + (value - blurred[i]) * 0.6;
    const level = Math.max(0, Math.min(1, (boosted - low) / range));
    return level * level * (3 - 2 * level) * 0.55 + level * 0.45;
  });
  return liftShadows(tone, alpha, width, height);
}
