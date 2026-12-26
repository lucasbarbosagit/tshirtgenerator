import { wearMask } from "./print/wearMask";
import { type PartEdit } from "./types";

/** Peca da arte: uma camada que pode ser movida, editada ou escondida. */
export interface ArtPart {
  id: string;
  label: string;
  /** Textos editados com um clique na peca; os nomes estao em `fields` do estilo. */
  fields?: string[];
  x: number;
  y: number;
  w: number;
  h: number;
  markup: string;
  /** Pecas que passam na frente e abrem espaco nesta. */
  cutBy?: { id: string; halo: string }[];
  /** Cobre a arte toda: so se escolhe pela lista de camadas. */
  isBackdrop?: boolean;
}

export type Box = Pick<ArtPart, "x" | "y" | "w" | "h">;

/** O que um estilo devolve; quem junta as pecas e `composeArt`. */
export interface StyleArt {
  parts: ArtPart[];
  /** Degrades e filtros usados pelas pecas. */
  defs?: string;
  /** Desgaste da estampa, de 0 a 3. */
  wear?: number;
}

export type GetEdit = (id: string) => PartEdit | undefined;

/** Coleta as pecas na ordem em que sao desenhadas. */
export function collectParts() {
  const parts: ArtPart[] = [];
  const add = (
    id: string,
    label: string,
    box: Box,
    markup: string,
    fields?: string[],
    extra?: Pick<ArtPart, "cutBy" | "isBackdrop">,
  ) => {
    if (markup) parts.push({ id, label, ...box, markup, fields, ...extra });
  };
  return { parts, add };
}
export type AddPart = ReturnType<typeof collectParts>["add"];

const f = (value: number) => String(Math.round(value * 100) / 100);

/** Leva a peca para onde a pessoa pos, girando e crescendo pelo centro. */
function place(box: Box, edit: PartEdit | undefined, content: string) {
  if (!edit) return content;
  const { x, y, scale = 1, rotate = 0 } = edit;
  if (x === 0 && y === 0 && scale === 1 && rotate === 0) return content;
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const turn =
    scale === 1 && rotate === 0
      ? ""
      : ` translate(${f(cx)},${f(cy)}) rotate(${f(rotate)}) scale(${f(scale)}) translate(${f(-cx)},${f(-cy)})`;
  return `<g transform="translate(${f(x)},${f(y)})${turn}">${content}</g>`;
}

const HEX = /#[0-9a-f]{6}\b/gi;

/** Cores de tinta de uma peca, na ordem em que aparecem. */
export const listColors = (markup: string) => [
  ...new Set((markup.match(HEX) ?? []).map((color) => color.toLowerCase())),
];

function recolor(markup: string, colors: PartEdit["colors"]) {
  if (!colors || Object.keys(colors).length === 0) return markup;
  return markup.replace(HEX, (color) => colors[color.toLowerCase()] ?? color);
}

/** Ordem salva pela pessoa; peca nova entra logo acima da vizinha de baixo. */
export function arrange(parts: ArtPart[], order: string[] = []): ArtPart[] {
  if (order.length === 0) return parts;
  const byId = new Map(parts.map((part) => [part.id, part]));
  const result = order.flatMap((id) => byId.get(id) ?? []);
  parts.forEach((part, i) => {
    if (order.includes(part.id)) return;
    const below = i > 0 ? result.indexOf(parts[i - 1]) : -1;
    result.splice(below + 1, 0, part);
  });
  return result;
}

const EVERYWHERE = 'x="-400" y="-480" width="1200" height="1440"';

/** Junta as pecas em um desenho so, com os ajustes da pessoa. */
export function composeArt(
  { parts, defs = "", wear = 0 }: StyleArt,
  getEdit: GetEdit,
  seed: number,
): string {
  const level = new Map(parts.map((part, i) => [part.id, i]));
  let masks = "";
  let markup = "";
  for (const [i, part] of parts.entries()) {
    const edit = getEdit(part.id);
    if (edit?.isHidden) continue;
    let content = place(part, edit, recolor(part.markup, edit?.colors));
    const cuts = (part.cutBy ?? []).filter(
      ({ id }) => (level.get(id) ?? -1) > i && !getEdit(id)?.isHidden,
    );
    if (cuts.length > 0) {
      const halos = cuts.map(({ id, halo }) =>
        place(parts[level.get(id) ?? i], getEdit(id), halo),
      );
      masks += `<mask id="cut-${part.id}" maskUnits="userSpaceOnUse" ${EVERYWHERE}><rect ${EVERYWHERE} fill="#fff"/>${halos.join("")}</mask>`;
      content = `<g mask="url(#cut-${part.id})">${content}</g>`;
    }
    markup += content;
  }
  if (wear > 0) {
    masks += wearMask("artWear", wear, seed);
    markup = `<g mask="url(#artWear)">${markup}</g>`;
  }
  return defs + (masks ? `<defs>${masks}</defs>` : "") + markup;
}
