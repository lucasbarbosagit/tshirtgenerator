import { type Rect } from "../print/tone";

/** Tinta clara e tinta escura (ou tecido) usadas no desenho. */
interface Inks {
  light: string;
  dark: string;
}

/**
 * Computador dos anos 90 em blocos chapados: monitor, gabinete deitado e
 * teclado. Desenhado em 300 x 250 e apoiado em `floor`.
 */
export function drawComputer(cx: number, floor: number, scale: number, { light, dark }: Inks) {
  const left = cx - 150 * scale;
  const top = floor - 250 * scale;
  const at = (x: number, y: number, w: number, h: number): Rect => ({
    x: left + x * scale,
    y: top + y * scale,
    w: w * scale,
    h: h * scale,
  });
  const box = (x: number, y: number, w: number, h: number, fill: string, rx = 0) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
  const face = (points: string, fill: string) =>
    `<path d="M${points}z" fill="${fill}" stroke="${light}" stroke-width="2.6" stroke-linejoin="round"/>`;
  const slots = (x: number, y: number, count: number, w: number, slope: number) =>
    Array.from(
      { length: count },
      (_, i) => `M${x} ${y + i * 9}l${w} ${slope}`,
    ).join("");
  let speckle = "";
  for (let row = 0; row < 15; row += 1) {
    for (let col = 0; col < 5; col += 1) {
      speckle += `M${50 + col * 7 + (row % 2) * 3.5} ${22 + row * 9.4 + col * -2.2}h0`;
    }
  }
  // Teclas em perspectiva: cada fileira de baixo e mais larga.
  let keys = "";
  for (let row = 0; row < 4; row += 1) {
    const y = 214 + row * 8;
    const start = 44 - row * 5;
    const width = (228 + row * 9) / 13;
    for (let key = 0; key < 13; key += 1) {
      const isSpace = row === 3 && key > 3 && key < 9;
      if (isSpace && key > 4) continue;
      keys += box(
        Number((start + key * width + 1).toFixed(1)),
        y,
        Number((width * (isSpace ? 5 : 1) - 2.4).toFixed(1)),
        5.6,
        dark,
        1,
      );
    }
  }
  const drawing =
    // Lateral e frente do monitor.
    face("82 6L46 24V136L82 150", dark) +
    `<path d="${speckle}" stroke="${light}" stroke-width="1.8" stroke-linecap="round" fill="none"/>` +
    `<path d="${slots(53, 92, 4, 22, 6)}" stroke="${light}" stroke-width="3" fill="none"/>` +
    box(82, 4, 170, 146, light, 5) +
    box(93, 14, 148, 112, dark, 6) +
    box(94, 135, 26, 5, dark) +
    `<circle cx="222" cy="137.500" r="2.600" fill="${dark}"/><circle cx="234" cy="137.500" r="2.600" fill="${dark}"/>` +
    // Pe e gabinete.
    box(118, 150, 98, 8, dark) +
    `<path d="M118 151H216" stroke="${light}" stroke-width="2.600"/>` +
    face("60 158L30 166V200L60 204", dark) +
    box(60, 157, 214, 47, light, 3) +
    box(74, 167, 74, 11, dark) +
    box(80, 171, 62, 3, light) +
    box(74, 184, 74, 11, dark) +
    box(80, 188, 62, 3, light) +
    `<path d="M166 168V194M175 168V194M184 168V194M193 168V194M202 168V194" stroke="${dark}" stroke-width="3.400"/>` +
    box(228, 168, 30, 12, dark, 2) +
    `<circle cx="253" cy="191" r="3" fill="${dark}"/><circle cx="241" cy="191" r="3" fill="${dark}"/>` +
    // Teclado.
    `<path d="M40 209H280L300 250H18z" fill="${light}" stroke="${dark}" stroke-width="3" stroke-linejoin="round"/>` +
    keys;
  return {
    box: at(18, 2, 282, 248),
    screen: at(100, 21, 134, 98),
    markup: `<g transform="translate(${left.toFixed(1)},${top.toFixed(1)}) scale(${scale.toFixed(3)})">${drawing}</g>`,
  };
}
