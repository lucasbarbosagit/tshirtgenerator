import {
  CanvasTexture,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from "three";
import { PATTERN } from "./shirtGeometry";

function createCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D indisponivel");
  return { canvas, context };
}

export const RAGLAN_TRIM = "#18181b";

/** Costuras e pespontos desenhados sobre o molde plano. */
export function createStitchTexture(isRaglan: boolean): Texture {
  const scale = 20;
  const { canvas, context } = createCanvas(
    PATTERN.width * scale,
    PATTERN.height * scale,
  );
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.translate(-PATTERN.left * scale, canvas.height + PATTERN.bottom * scale);
  context.scale(scale, -scale);
  context.lineCap = "round";

  if (isRaglan) {
    // Da gola ate a cava, nas medidas do molde.
    context.fillStyle = RAGLAN_TRIM;
    for (const sign of [-1, 1]) {
      context.beginPath();
      context.moveTo(sign * 7.5, 78);
      context.quadraticCurveTo(sign * 16, 56, sign * 27.2, 38);
      context.lineTo(sign * 49, 30);
      context.lineTo(sign * 49, 78);
      context.fill();
    }
  }

  const draw = (
    path: (sign: number) => void,
    style: { color: string; width: number; dash?: number[] },
  ) => {
    context.strokeStyle = style.color;
    context.lineWidth = style.width;
    context.setLineDash(style.dash ?? []);
    for (const sign of [-1, 1]) {
      context.beginPath();
      path(sign);
      context.stroke();
    }
  };
  const thread = { color: "rgba(0,0,0,.42)", width: 0.09, dash: [0.26, 0.12] };
  for (const gap of [2.1, 2.6]) {
    draw((sign) => {
      context.moveTo(0, gap);
      context.lineTo(sign * 28, gap + 0.5);
    }, thread);
    draw((sign) => {
      const dx = gap * 0.875;
      const dy = gap * -0.482;
      context.moveTo(sign * (38.5 - dx), 40.6 - dy);
      context.lineTo(sign * (47.2 - dx), 56.4 - dy);
    }, thread);
  }
  // Cava: a emenda da manga afunda de leve no tecido.
  if (!isRaglan) draw((sign) => {
    context.moveTo(sign * 24.6, 72);
    context.bezierCurveTo(sign * 21.6, 64, sign * 22.4, 55, sign * 27.3, 49.3);
  }, { color: "rgba(0,0,0,.5)", width: 0.2 });

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Relevo repetido, a partir de uma altura entre 0 e 1. */
function createBump(
  size: number,
  heightAt: (x: number, y: number) => number,
): Texture {
  const { canvas, context } = createCanvas(size, size);
  const image = context.createImageData(size, size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const value = Math.round(heightAt(x / size, y / size) * 255);
      image.data.set([value, value, value, 255], (y * size + x) * 4);
    }
  }
  context.putImageData(image, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

/** Malha de algodao: colunas de pontos em V. */
export function createKnitBump(): Texture {
  const columns = 16;
  const texture = createBump(256, (x, y) => {
    const column = (x * columns) % 1;
    const slope = Math.abs(column - 0.5);
    const loop = (y * columns * 1.3 + slope * 1.1) % 1;
    const groove = Math.sin(column * Math.PI);
    return 0.25 + 0.5 * groove * Math.sin(loop * Math.PI) + Math.random() * 0.2;
  });
  texture.repeat.set(26, 21);
  return texture;
}

/** Ribana: nervuras finas atravessando a gola. */
export function createRibBump(): Texture {
  const texture = createBump(64, (x) => 0.5 + 0.5 * Math.sin(x * Math.PI * 8));
  texture.repeat.set(44, 1);
  return texture;
}
