import { type SideDesign } from "./types";
import { BOOT_PALETTES } from "./bootleg/design";
import { textRatio, warpText } from "./bootleg/warpText";
import { PALETTES } from "./brutal/design";
import { type ArtPart } from "./brutal/renderBrutal";
import { METAL_PALETTES } from "./metal/design";
import { RETRO_PALETTES } from "./retro/design";
import { type Fabric } from "./shirtColors";
import { STREET_PALETTES } from "./street/design";
import { getTypoInks } from "./typo/design";

export const LOGO_HEIGHT = 120;

function logoColors(design: SideDesign, fabric: Fabric) {
  if (design.style === "bootleg") {
    const palette =
      BOOT_PALETTES.find((item) => item.id === design.bootleg.palette) ??
      BOOT_PALETTES[0];
    return { text: palette.script, accent: palette.glow };
  }
  if (design.style === "metal") {
    const palette =
      METAL_PALETTES.find((item) => item.id === design.metal.palette) ??
      METAL_PALETTES[0];
    return { text: palette.bone, accent: palette.logo };
  }
  if (design.style === "typo") {
    const { main, accent } = getTypoInks(design.typo.palette, fabric);
    return { text: main, accent };
  }
  if (design.style === "street") {
    const palette =
      STREET_PALETTES.find((item) => item.id === design.street.palette) ??
      STREET_PALETTES[0];
    return { text: palette[fabric].main, accent: palette[fabric].accent };
  }
  if (design.style === "retro") {
    const { tones } =
      RETRO_PALETTES.find((item) => item.id === design.retro.palette) ??
      RETRO_PALETTES[0];
    return { text: tones[0], accent: tones[2] };
  }
  const palette =
    PALETTES.find((item) => item.id === design.brutal.palette) ?? PALETTES[0];
  if (fabric === "dark") return { text: palette.light, accent: palette.accent };
  return {
    text: palette.dark,
    accent: palette.accent === palette.light ? palette.dark : palette.accent,
  };
}

/** Assinatura pequena para o peito, com o numero da arte. */
export function renderLogo(
  design: SideDesign,
  brand: string,
  fabric: Fabric,
) {
  const { text, accent } = logoColors(design, fabric);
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
      id: "logo",
      label: "Logo",
      x: 6,
      y: 6,
      w: 388,
      h: LOGO_HEIGHT - 10,
      fields: ["brand"],
    },
  ];
  return { markup, parts };
}
