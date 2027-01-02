import { usesOwnPhoto } from "../assets";
import { reviveState } from "../persistence";
import { isPhotoId } from "../print/photoDatabase";
import { showMainArt } from "../presets";
import { getOrderKey } from "../renderArt";
import { type StyleDesign } from "../styleModule";
import { STYLES } from "../styles";
import {
  type Designs,
  type GeneratorState,
  type SideDesign,
  type StyleId,
} from "../types";

// A arte inteira vai no endereco, depois do #: nao ha servidor, e essa parte
// do endereco nem sai do navegador de quem abre.

export const SHARE_PREFIX = "#arte=";

/** Limites de leitura: um link estranho nao pode travar a pagina. */
const MAX_LINK = 60_000;
const MAX_JSON = 400_000;

/** So o desenho em uso, com os ajustes da composicao que aparece. */
function packDesign<K extends StyleId>(designs: Designs, id: K) {
  const design: StyleDesign = designs[id];
  const layout = STYLES[id].getLayout(designs[id]);
  return { ...design, offsets: { [layout]: design.offsets[layout] } };
}

function packSide(side: SideDesign) {
  const { kind, style, seed, scale, posX, posY, layers } = side;
  const key = getOrderKey(side);
  return {
    kind,
    style,
    seed,
    scale,
    posX,
    posY,
    layers,
    orders: { [key]: side.orders[key] },
    [style]: packDesign(side, style),
  };
}

/** O que `reviveState` precisa para montar a mesma camiseta. */
function packState(state: GeneratorState) {
  const main = showMainArt(state);
  const { side, other, brand, noBrand, shirtColor, fit } = main;
  return {
    ...packSide(main),
    side,
    brand,
    noBrand,
    shirtColor,
    fit,
    other: other.kind === "none" ? undefined : packSide(other),
  };
}

const pipe = (bytes: Uint8Array<ArrayBuffer>, through: GenericTransformStream) =>
  new Blob([bytes])
    .stream()
    .pipeThrough(through as ReadableWritablePair<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>);

const toBase64Url = (bytes: Uint8Array) =>
  btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");

const fromBase64Url = (code: string) =>
  Uint8Array.from(
    atob(code.replaceAll("-", "+").replaceAll("_", "/")),
    (char) => char.charCodeAt(0),
  );

/** A foto fica no navegador da pessoa e nao cabe no endereco. */
export const canShare = (state: GeneratorState) =>
  !usesOwnPhoto(state) && !usesOwnPhoto({ ...state, ...state.other });

export async function createShareLink(state: GeneratorState): Promise<string> {
  const json = JSON.stringify(packState(state), (_key, value: unknown) =>
    // Foto guardada em uma composicao que nao aparece.
    typeof value === "string" && isPhotoId(value) ? null : value,
  );
  const packed = pipe(new TextEncoder().encode(json), new CompressionStream("deflate-raw"));
  const bytes = new Uint8Array(await new Response(packed).arrayBuffer());
  const { origin, pathname } = window.location;
  return `${origin}${pathname}${SHARE_PREFIX}${toBase64Url(bytes)}`;
}

/** null quando o link esta cortado ou estragado. */
export async function readShareLink(hash: string): Promise<GeneratorState | null> {
  const code = hash.slice(SHARE_PREFIX.length);
  if (code.length > MAX_LINK) return null;
  try {
    const reader = pipe(
      fromBase64Url(code),
      new DecompressionStream("deflate-raw"),
    ).getReader();
    const decoder = new TextDecoder();
    let json = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      json += decoder.decode(value, { stream: true });
      if (json.length > MAX_JSON) {
        await reader.cancel();
        return null;
      }
    }
    return reviveState(JSON.parse(json));
  } catch {
    return null;
  }
}
