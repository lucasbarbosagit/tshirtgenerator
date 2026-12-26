import { isCustomColor } from "./customColor";
import { type Offset } from "./types";

// Leitura cuidadosa do que estava salvo: campo estranho vira o padrao.

export type Raw = Record<string, unknown>;

export function isRecord(value: unknown): value is Raw {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function num(value: unknown, fallback: number, min: number, max: number) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(min, Math.min(max, value))
    : fallback;
}

export function oneOf<T>(value: unknown, options: readonly T[], fallback: T): T {
  return options.includes(value as T) ? (value as T) : fallback;
}

export function text(value: unknown, fallback: string, maxLength: number) {
  return typeof value === "string" ? value.slice(0, maxLength) : fallback;
}

export const ids = <T extends string>(items: readonly { id: T }[]) =>
  items.map((item) => item.id);

/** Uma das cores prontas ou a que a pessoa escolheu. */
export const reviveColor = (
  raw: unknown,
  items: readonly { id: string }[],
  fallback: string,
) =>
  typeof raw === "string" && isCustomColor(raw)
    ? raw
    : oneOf(raw, ids(items), fallback);

/** Foto enviada pela pessoa, ou null. */
export const revivePhotoId = (raw: unknown) => text(raw, "", 60) || null;

function reviveParts(raw: unknown): Record<string, Offset> {
  if (!isRecord(raw)) return {};
  return Object.fromEntries(
    Object.entries(raw)
      .filter((entry): entry is [string, Raw] => isRecord(entry[1]))
      .map(([part, offset]) => [
        part,
        { x: num(offset.x, 0, -400, 400), y: num(offset.y, 0, -480, 480) },
      ]),
  );
}

/** Posicoes das pecas arrastadas em cada composicao. */
export function reviveOffsets<T extends string>(
  raw: unknown,
  layouts: readonly { id: T }[],
) {
  const saved = isRecord(raw) ? raw : {};
  return Object.fromEntries(
    ids(layouts).map((id) => [id, reviveParts(saved[id])]),
  ) as Partial<Record<T, Record<string, Offset>>>;
}

export function revivePins<T extends string>(raw: unknown, keys: readonly T[]) {
  const pinned: unknown[] = Array.isArray(raw) ? raw : [];
  return keys.filter((key) => pinned.includes(key));
}
