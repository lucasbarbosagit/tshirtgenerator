import { useEffect, useSyncExternalStore } from "react";
import {
  assertPhotoFile,
  createPhotoId,
  withStore,
} from "./photoDatabase";
import { type ToneMap } from "./tone";
import { balanceTones } from "./toneBalance";

// Fotos ficam apenas neste navegador (IndexedDB). O design guarda so o id.

const MAX_SIDE = 560;
const THUMB_SIDE = 220;

const loaded = new Map<string, ToneMap>();
const pending = new Map<string, Promise<ToneMap | null>>();
const listeners = new Set<() => void>();

export async function toToneMap(file: Blob): Promise<ToneMap> {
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
  for (let i = 0; i < gray.length; i += 1) {
    gray[i] =
      (data[i * 4] * 0.299 + data[i * 4 + 1] * 0.587 + data[i * 4 + 2] * 0.114) /
      255;
    alpha[i] = data[i * 4 + 3] / 255;
  }

  const tone = balanceTones(gray, alpha, width, height);
  const thumb = document.createElement("canvas");
  const shrink = Math.min(1, THUMB_SIDE / Math.max(width, height));
  thumb.width = Math.max(1, Math.round(width * shrink));
  thumb.height = Math.max(1, Math.round(height * shrink));
  thumb.getContext("2d")?.drawImage(canvas, 0, 0, thumb.width, thumb.height);
  const source = {
    href: URL.createObjectURL(file),
    thumb: thumb.toDataURL("image/png"),
  };
  return { width, height, tone, alpha, source };
}

function publish(id: string, map: ToneMap) {
  loaded.set(id, map);
  listeners.forEach((listener) => listener());
}

export async function addPhoto(file: File): Promise<string> {
  assertPhotoFile(file);
  const map = await toToneMap(file).catch(() => {
    throw new Error("Não foi possível abrir essa imagem");
  });
  const id = createPhotoId();
  publish(id, map);
  try {
    await withStore("readwrite", (store) => store.put(file, id));
  } catch (error) {
    console.warn("Foto disponivel so ate fechar a pagina", error);
  }
  return id;
}

/** Caminho do site (figuras prontas) ou id de uma foto da pessoa. */
async function readFile(id: string): Promise<unknown> {
  if (!id.startsWith("/")) {
    return withStore<unknown>("readonly", (store) => store.get(id));
  }
  const response = await fetch(id);
  if (!response.ok) throw new Error(`Figura indisponivel: ${id}`);
  return response.blob();
}

export function loadPhoto(id: string): Promise<ToneMap | null> {
  const ready = loaded.get(id);
  if (ready) return Promise.resolve(ready);
  let task = pending.get(id);
  if (!task) {
    task = readFile(id)
      .then(async (file) => {
        if (!(file instanceof Blob)) return null;
        const map = await toToneMap(file);
        publish(id, map);
        return map;
      })
      .catch((error: unknown) => {
        console.warn("Foto nao encontrada", error);
        // Falha de rede: permite tentar de novo.
        if (id.startsWith("/")) pending.delete(id);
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
