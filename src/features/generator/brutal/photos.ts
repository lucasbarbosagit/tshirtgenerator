import { useEffect, useSyncExternalStore } from "react";
import { type ToneMap } from "./tone";

// Fotos ficam apenas neste navegador (IndexedDB). O design guarda so o id.

const MAX_SIDE = 560;
const MAX_FILE_BYTES = 25 * 1024 * 1024;

const loaded = new Map<string, ToneMap>();
const pending = new Map<string, Promise<ToneMap | null>>();
const listeners = new Set<() => void>();

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("estampai", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("photos");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
) {
  const database = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction("photos", mode);
      const request = run(transaction.objectStore("photos"));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

/** Media de uma janela quadrada, usada para realcar o contraste local. */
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

async function toToneMap(file: Blob): Promise<ToneMap> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(2, Math.round(bitmap.width * scale));
  const height = Math.max(2, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas 2D indisponivel");
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const { data } = context.getImageData(0, 0, width, height);
  const gray = new Float32Array(width * height);
  const alpha = new Float32Array(width * height);
  const visible: number[] = [];
  for (let i = 0; i < gray.length; i += 1) {
    gray[i] =
      (data[i * 4] * 0.299 + data[i * 4 + 1] * 0.587 + data[i * 4 + 2] * 0.114) /
      255;
    alpha[i] = data[i * 4 + 3] / 255;
    if (alpha[i] >= 0.5) visible.push(gray[i]);
  }

  // Niveis automaticos: reticula precisa de preto e branco de verdade.
  visible.sort((a, b) => a - b);
  const low = visible[Math.floor(visible.length * 0.02)] ?? 0;
  const high = visible[Math.floor(visible.length * 0.98)] ?? 1;
  const range = Math.max(0.05, high - low);
  const blurred = boxBlur(gray, width, height, Math.round(MAX_SIDE / 28));
  const tone = gray.map((value, i) => {
    const boosted = value + (value - blurred[i]) * 0.6;
    const level = Math.max(0, Math.min(1, (boosted - low) / range));
    return level * level * (3 - 2 * level) * 0.55 + level * 0.45;
  });
  return { width, height, tone, alpha };
}

function publish(id: string, map: ToneMap) {
  loaded.set(id, map);
  listeners.forEach((listener) => listener());
}

export async function addPhoto(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Escolha um arquivo de imagem");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("A foto passa de 25 MB");
  }
  const map = await toToneMap(file).catch(() => {
    throw new Error("Não foi possível abrir essa imagem");
  });
  const id = `foto-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  publish(id, map);
  try {
    await withStore("readwrite", (store) => store.put(file, id));
  } catch (error) {
    console.warn("Foto disponivel so ate fechar a pagina", error);
  }
  return id;
}

export function loadPhoto(id: string): Promise<ToneMap | null> {
  const ready = loaded.get(id);
  if (ready) return Promise.resolve(ready);
  let task = pending.get(id);
  if (!task) {
    task = withStore<unknown>("readonly", (store) => store.get(id))
      .then(async (file) => {
        if (!(file instanceof Blob)) return null;
        const map = await toToneMap(file);
        publish(id, map);
        return map;
      })
      .catch((error: unknown) => {
        console.warn("Foto nao encontrada", error);
        return null;
      });
    pending.set(id, task);
  }
  return task;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function usePhoto(id: string | null): ToneMap | null {
  useEffect(() => {
    if (id) void loadPhoto(id);
  }, [id]);
  return useSyncExternalStore(subscribe, () =>
    id ? (loaded.get(id) ?? null) : null,
  );
}
