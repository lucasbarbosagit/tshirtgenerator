"""Prepara uma figura recortada (PNG com transparencia) para o estilo Glitch.

Uso: python scripts/make-glitch.py figura.png nome

Gera em public/figures, cada um com a versao -thumb:
  <nome>-glitch-light.webp  tinta clara, para tecido escuro (o branco imprime)
  <nome>-glitch-dark.webp   tinta escura, para tecido branco
  <nome>-glitch-shape.webp  silhueta, para esconder o que esta atras
Os cortes e o desvio de cor sao feitos na hora, em glitch/tear.ts.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "public" / "figures"
MAX_SIDE = 1750
THUMB_SIDE = 420


def main(source: str, name: str) -> None:
    image = Image.open(source).convert("RGBA")
    image = image.crop(image.getchannel("A").point(lambda v: 255 * (v > 20)).getbbox())
    image.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
    alpha = np.asarray(image.getchannel("A"), np.float32) / 255
    gray = np.asarray(image.convert("RGB").convert("L"), np.float32) / 255
    low, high = np.percentile(gray[alpha > 0.6], [1, 99])
    tone = np.clip((gray - low) / (high - low), 0, 1)
    layers = {"light": tone * alpha, "dark": (1 - tone) * alpha, "shape": alpha}
    for kind, values in layers.items():
        # Quase preto vira preto: sem poeira de tinta no tecido.
        values = np.clip((values - 0.03) / 0.97, 0, 1)
        full = Image.fromarray((values * 255).round().astype(np.uint8))
        base = OUT / f"{name}-glitch-{kind}"
        full.save(f"{base}.webp", quality=50 if kind == "shape" else 82, method=6)
        full.thumbnail((THUMB_SIDE, THUMB_SIDE), Image.LANCZOS)
        full.save(f"{base}-thumb.webp", quality=70, method=6)
    print(name, f"ratio: {image.width} / {image.height}")


if __name__ == "__main__":
    main(*sys.argv[1:3])
