// O canvas salva o PNG sem dizer a medida, e a estamparia abriria a arte com
// mais de um metro. O bloco pHYs grava os pontos por metro logo apos o inicio.

/** Assinatura do PNG e o bloco IHDR, que vem sempre primeiro. */
const HEADER_BYTES = 33;

function getCrc(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/** Faz o PNG abrir na medida certa, em cm. */
export function setPngDensity(png: Blob, pixelsPerCm: number): Blob {
  const chunk = new DataView(new ArrayBuffer(21));
  const perMeter = Math.round(pixelsPerCm * 100);
  chunk.setUint32(0, 9);
  [..."pHYs"].forEach((char, i) => chunk.setUint8(4 + i, char.charCodeAt(0)));
  chunk.setUint32(8, perMeter);
  chunk.setUint32(12, perMeter);
  chunk.setUint8(16, 1);
  chunk.setUint32(17, getCrc(new Uint8Array(chunk.buffer, 4, 13)));
  return new Blob([png.slice(0, HEADER_BYTES), chunk, png.slice(HEADER_BYTES)], {
    type: "image/png",
  });
}
