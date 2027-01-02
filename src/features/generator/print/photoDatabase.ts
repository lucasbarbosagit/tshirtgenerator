// Fotos ficam apenas neste navegador. O design guarda so o id de cada uma.

export const MAX_FILE_BYTES = 25 * 1024 * 1024;

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("estampai", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("photos");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function withStore<T>(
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

/** Foto da pessoa; os arquivos do gerador sao caminhos. */
export const isPhotoId = (id: string) => /^foto-[a-z0-9-]+$/.test(id);

export function createPhotoId() {
  return `foto-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Lanca um erro com texto pronto para mostrar a pessoa. */
export function assertPhotoFile(file: File) {
  if (!file.type.startsWith("image/")) {
    throw new Error("Escolha um arquivo de imagem");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("A foto passa de 25 MB");
  }
}
