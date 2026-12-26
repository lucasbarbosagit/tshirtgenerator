import { STYLES } from "./styles";
import { type Designs, type SideDesign, type StyleId } from "./types";
import { textRatio, warpText } from "./letters/warpText";
import { type ArtPart } from "./art";
import { type Fabric } from "./shirtColors";

export const LOGO_HEIGHT = 120;

const getLogoInks = <K extends StyleId>(design: Designs, id: K, fabric: Fabric) =>
  STYLES[id].getLogoInks(design[id], fabric);

/** Assinatura pequena para o peito, com o numero da arte. */
export function renderLogo(
  design: SideDesign,
  brand: string,
  fabric: Fabric,
) {
  const { text, accent } = getLogoInks(design, design.style, fabric);
  const code = `Nº ${String(design.seed).padStart(5, "0")}`;
  const name = brand.trim().toUpperCase() || code;
  const flat = (value: string, x: number, y: number, h: number, w: number) => {
    const ratio = textRatio(value, "impact", 20);
    const width = Math.min(w, h * ratio * 1.25);
    const height = Math.min(h, (width / ratio) * 1.25);
    return {
      width,
      path: warpText(
        value,
        "impact",
        { x, width, top: () => y, bottom: () => y + height },
        20,
      ),
    };
  };
  const word = flat(name, 10, 22, 62, 380);
  const small = brand.trim() ? flat(code.replace("º", "o"), 0, 0, 13, 120) : null;
  const markup =
    `<path d="${word.path}" fill="${text}"/>` +
    `<rect x="10" y="97" width="${Math.max(20, word.width - (small ? small.width + 12 : 0)).toFixed(1)}" height="9" fill="${accent}"/>` +
    (small
      ? `<path transform="translate(${(10 + word.width - small.width).toFixed(1)},95)" d="${small.path}" fill="${text}"/>`
      : "");
  const parts: ArtPart[] = [
    {
      markup,
      id: "logo",
      label: "Logo",
      x: 6,
      y: 6,
      w: 388,
      h: LOGO_HEIGHT - 10,
      fields: ["brand"],
    },
  ];
  return { parts };
}
