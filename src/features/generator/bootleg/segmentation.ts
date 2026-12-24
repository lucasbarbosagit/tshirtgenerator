import * as ort from "onnxruntime-web/wasm";
import wasmModuleUrl from "onnxruntime-web/ort-wasm-simd-threaded.mjs?url";
import wasmBinaryUrl from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";
import { type CutMode } from "./cutModes";

// Recorte de fundo no proprio navegador: a foto nunca sai do aparelho.
// MODNet e U-2-Netp tem licenca Apache 2.0 (ver public/models/README.md).

interface ModelSpec {
  url: string;
  mean: [number, number, number];
  std: [number, number, number];
  size: (width: number, height: number) => [number, number];
}

const MODELS: Record<Exclude<CutMode, "none">, ModelSpec> = {
  person: {
    url: "/models/modnet.onnx",
    mean: [0.5, 0.5, 0.5],
    std: [0.5, 0.5, 0.5],
    size: (width, height) => {
      // Lado menor em 512, em multiplos de 32, como no treino do modelo.
      const scale = 512 / Math.min(width, height);
      const fit = (side: number) =>
        Math.max(32, Math.min(1024, Math.round((side * scale) / 32) * 32));
      return [fit(width), fit(height)];
    },
  },
  object: {
    url: "/models/u2netp.onnx",
    mean: [0.485, 0.456, 0.406],
    std: [0.229, 0.224, 0.225],
    size: () => [320, 320],
  },
};

ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = { mjs: wasmModuleUrl, wasm: wasmBinaryUrl };

const sessions = new Map<string, Promise<ort.InferenceSession>>();

function getSession(url: string) {
  let session = sessions.get(url);
  if (!session) {
    session = ort.InferenceSession.create(url, {
      executionProviders: ["wasm"],
    });
    session.catch(() => sessions.delete(url));
    sessions.set(url, session);
  }
  return session;
}

function createCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas 2D indisponivel");
  context.imageSmoothingQuality = "high";
  return { canvas, context };
}

/** Agrupa pontos vizinhos que passam no teste e devolve o tamanho de cada grupo. */
function labelRegions(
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

/** Tapa furos dentro do assunto e apaga manchas soltas do fundo. */
function cleanMatte(matte: Float32Array, width: number, height: number) {
  const inside = labelRegions(width, height, (i) => matte[i] > 0.4);
  const largest = Math.max(...inside.regions.map((region) => region.size));
  for (let i = 0; i < matte.length; i += 1) {
    const { size } = inside.regions[inside.labels[i]];
    if (inside.labels[i] !== 0 && size < largest * 0.08) matte[i] = 0;
  }
  const outside = labelRegions(width, height, (i) => matte[i] <= 0.85);
  for (const { size, touchesEdge, indexes } of outside.regions) {
    if (size === 0 || touchesEdge) continue;
    const doubt =
      indexes.reduce((sum, index) => sum + matte[index], 0) / size;
    // Vaos grandes e vazios costumam ser reais, como entre o braco e o corpo.
    // Roupa muito clara deixa o modelo em duvida, sem chegar a zero.
    if (size < largest * 0.02 || (size < largest * 0.1 && doubt > 0.2)) {
      for (const index of indexes) matte[index] = 1;
    }
  }
}

/** Devolve a foto com transparencia, no mesmo tamanho da entrada. */
export async function removeBackground(
  source: HTMLCanvasElement,
  mode: Exclude<CutMode, "none">,
): Promise<HTMLCanvasElement> {
  const model = MODELS[mode];
  const session = await getSession(model.url);
  const [width, height] = model.size(source.width, source.height);

  const input = createCanvas(width, height);
  input.context.drawImage(source, 0, 0, width, height);
  const { data } = input.context.getImageData(0, 0, width, height);
  const area = width * height;
  const pixels = new Float32Array(area * 3);
  for (let i = 0; i < area; i += 1) {
    for (let channel = 0; channel < 3; channel += 1) {
      pixels[channel * area + i] =
        (data[i * 4 + channel] / 255 - model.mean[channel]) /
        model.std[channel];
    }
  }

  const result = await session.run({
    [session.inputNames[0]]: new ort.Tensor("float32", pixels, [
      1,
      3,
      height,
      width,
    ]),
  });
  const matte = new Float32Array(
    result[session.outputNames[0]].data as Float32Array,
  );
  if (mode === "object") {
    let low = Infinity;
    let high = -Infinity;
    for (const value of matte) {
      low = Math.min(low, value);
      high = Math.max(high, value);
    }
    const range = Math.max(1e-6, high - low);
    for (let i = 0; i < area; i += 1) matte[i] = (matte[i] - low) / range;
  }
  cleanMatte(matte, width, height);
  const mask = input.context.createImageData(width, height);
  for (let i = 0; i < area; i += 1) {
    // Limpa a nevoa do fundo sem endurecer cabelo e pelo.
    const t = Math.max(0, Math.min(1, (matte[i] - 0.12) / 0.76));
    mask.data[i * 4 + 3] = Math.round(t * t * (3 - 2 * t) * 255);
  }
  input.context.putImageData(mask, 0, 0);

  const output = createCanvas(source.width, source.height);
  output.context.drawImage(source, 0, 0);
  output.context.globalCompositeOperation = "destination-in";
  output.context.drawImage(input.canvas, 0, 0, source.width, source.height);
  return output.canvas;
}
