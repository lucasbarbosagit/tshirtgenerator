import {
  assertPhotoFile,
  createPhotoId,
  withStore,
} from "../print/photoDatabase";
import { type CutMode } from "./cutModes";
import { type BootPhoto } from "./design";
import { type CutoutImage } from "./renderBootleg";

// Lado maximo guardado: suficiente para a foto principal em 300 DPI.
const MAX_SIDE = 2000;
const THUMB_SIDE = 220;
const SAMPLE_URL = "/samples/perola.webp";

interface Cutout {
  width: number;
  height: number;
  cuts: CutoutImage["cuts"];
  /** Onde o recorte fica na foto inteira. */
  frame: { x: number; y: number };
  blob: Blob;
  previewUrl: string;
  thumbUrl: string;
}

const ready = new Map<string, Cutout>();
const pending = new Map<string, Promise<Cutout | null>>();
const listeners = new Set<() => void>();
let version = 0;

export const subscribeCutouts = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export const getCutoutVersion = () => version;

const keyOf = ({ id, mode, edit }: BootPhoto) => edit ?? `${id}:${mode}`;

function drawToCanvas(
  source: CanvasImageSource,
  crop: { x: number; y: number; w: number; h: number },
  scale: number,
) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(crop.w * scale));
  canvas.height = Math.max(1, Math.round(crop.h * scale));
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas 2D indisponivel");
  context.imageSmoothingQuality = "high";
  context.drawImage(
    source,
    crop.x,
    crop.y,
    crop.w,
    crop.h,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  return canvas;
}

function toBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("Falha ao gerar recorte")),
      "image/png",
    );
  });
}

function readAsDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Falha ao ler recorte"));
    reader.readAsDataURL(blob);
  });
}

function findSubject(canvas: HTMLCanvasElement) {
  const { width, height } = canvas;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas 2D indisponivel");
  const { data } = context.getImageData(0, 0, width, height);
  let left = width;
  let right = -1;
  let top = height;
  let bottom = -1;
  let clear = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (alpha < 250) clear += 1;
      if (alpha < 24) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  return {
    isEmpty: right < 0,
    hasTransparency: clear > width * height * 0.02,
    box: { x: left, y: top, w: right - left + 1, h: bottom - top + 1 },
    cuts: {
      left: left <= 2,
      right: right >= width - 3,
      bottom: bottom >= height - 3,
    },
  };
}

async function decode(file: Blob) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = drawToCanvas(
    bitmap,
    { x: 0, y: 0, w: bitmap.width, h: bitmap.height },
    scale,
  );
  bitmap.close();
  return canvas;
}

async function createCutout(file: Blob, mode: CutMode): Promise<Cutout> {
  let canvas = await decode(file);

  let subject = findSubject(canvas);
  // Arquivo que ja chega recortado nao passa pelo modelo.
  if (mode !== "none" && !subject.hasTransparency) {
    const { removeBackground } = await import("./segmentation");
    canvas = await removeBackground(canvas, mode);
    subject = findSubject(canvas);
  }
  if (subject.isEmpty) {
    throw new Error("Não encontrei ninguém nessa foto. Tente outro recorte");
  }
  const cropped = drawToCanvas(canvas, subject.box, 1);
  const blob = await toBlob(cropped);
  const thumb = drawToCanvas(
    cropped,
    { x: 0, y: 0, w: cropped.width, h: cropped.height },
    Math.min(1, THUMB_SIDE / Math.max(cropped.width, cropped.height)),
  );
  return {
    width: cropped.width,
    height: cropped.height,
    cuts: subject.cuts,
    frame: { x: subject.box.x, y: subject.box.y },
    blob,
    previewUrl: URL.createObjectURL(blob),
    thumbUrl: thumb.toDataURL("image/png"),
  };
}

function publish(key: string, cutout: Cutout) {
  ready.set(key, cutout);
  version += 1;
  listeners.forEach((listener) => listener());
}

function load(key: string, create: () => Promise<Cutout | null>) {
  const cutout = ready.get(key);
  if (cutout) return Promise.resolve(cutout);
  let task = pending.get(key);
  if (!task) {
    task = create()
      .then((result) => {
        if (result) publish(key, result);
        return result;
      })
      .finally(() => pending.delete(key));
    pending.set(key, task);
  }
  return task;
}

async function readBlob(id: string) {
  const file = await withStore<unknown>("readonly", (store) => store.get(id));
  return file instanceof Blob ? file : null;
}

export function loadCutout(photo: BootPhoto) {
  return load(keyOf(photo), async () => {
    const edited = photo.edit ? await readBlob(photo.edit) : null;
    if (edited) return createCutout(edited, "none");
    const file = await readBlob(photo.id);
    return file ? createCutout(file, photo.mode) : null;
  });
}

export interface EditableCutout {
  original: HTMLCanvasElement;
  /** Opaca onde a foto aparece. */
  mask: HTMLCanvasElement;
}

export async function openForEditing(
  photo: BootPhoto,
): Promise<EditableCutout> {
  const [file, cutout] = await Promise.all([
    readBlob(photo.id),
    loadCutout(photo),
  ]);
  if (!file || !cutout) throw new Error("Foto nao encontrada");
  const original = await decode(file);
  const mask = document.createElement("canvas");
  mask.width = original.width;
  mask.height = original.height;
  const bitmap = await createImageBitmap(cutout.blob);
  mask.getContext("2d")?.drawImage(bitmap, cutout.frame.x, cutout.frame.y);
  bitmap.close();
  return { original, mask };
}

/** Guarda a correcao como um recorte novo, para o desfazer continuar valendo. */
export async function saveEdit(
  photo: BootPhoto,
  { original, mask }: EditableCutout,
): Promise<BootPhoto> {
  const canvas = document.createElement("canvas");
  canvas.width = original.width;
  canvas.height = original.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D indisponivel");
  context.drawImage(mask, 0, 0);
  context.globalCompositeOperation = "source-in";
  context.drawImage(original, 0, 0);
  const blob = await toBlob(canvas);
  const edited: BootPhoto = { ...photo, edit: `${createPhotoId()}-corte` };
  const key = keyOf(edited);
  await load(key, () => createCutout(blob, "none"));
  await withStore("readwrite", (store) => store.put(blob, key));
  return edited;
}

/** Exemplo exibido enquanto nenhuma foto foi enviada. */
function loadSample() {
  return load("sample", async () => {
    const response = await fetch(SAMPLE_URL);
    if (!response.ok) throw new Error("Exemplo indisponivel");
    const sample = await createCutout(await response.blob(), "none");
    return { ...sample, cuts: { left: false, right: false, bottom: true } };
  });
}

export async function addCutoutPhoto(file: File): Promise<BootPhoto> {
  assertPhotoFile(file);
  const photo: BootPhoto = { id: createPhotoId(), mode: "person" };
  await load(keyOf(photo), () => createCutout(file, photo.mode));
  try {
    await withStore("readwrite", (store) => store.put(file, photo.id));
  } catch (error) {
    console.warn("Foto disponivel so ate fechar a pagina", error);
  }
  return photo;
}

export type CutoutSize = "preview" | "thumb";

/** Recortes ja prontos, na ordem do design; dispara os que faltam. */
export function requestCutouts(photos: BootPhoto[]) {
  const tasks =
    photos.length === 0 ? [loadSample()] : photos.map(loadCutout);
  return Promise.allSettled(tasks);
}

function findCutouts(photos: BootPhoto[]) {
  const keys = photos.length === 0 ? ["sample"] : photos.map(keyOf);
  return keys.flatMap((key) => ready.get(key) ?? []);
}

export function getCutouts(photos: BootPhoto[], size: CutoutSize) {
  return findCutouts(photos).map(
    ({ width, height, cuts, previewUrl, thumbUrl }): CutoutImage => ({
      width,
      height,
      cuts,
      href: size === "thumb" ? thumbUrl : previewUrl,
    }),
  );
}

/** Versao em data URI: o arquivo exportado nao pode depender da pagina. */
export async function getCutoutsForExport(photos: BootPhoto[]) {
  await requestCutouts(photos);
  return Promise.all(
    findCutouts(photos).map(
      async ({ width, height, cuts, blob }): Promise<CutoutImage> => ({
        width,
        height,
        cuts,
        href: await readAsDataUrl(blob),
      }),
    ),
  );
}

export const getCutout = (photo: BootPhoto) => ready.get(keyOf(photo));
