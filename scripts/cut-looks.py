"""Prepara as fotos do Look: mockups/shirt_*_look.jpeg -> public/looks.

As fotos tem a mesma pose e o mesmo fundo; so a camiseta muda. O que difere
entre duas delas e camiseta, e disso sai a mascara, sem recorte a mao.

Uso: python scripts/cut-looks.py
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "looks"

# Cada foto e a que serve de comparacao, de cor bem diferente.
PAIRS = {
    "black": "white",
    "white": "black",
    "washed": "white",
    "oversized_washed": "white",
}


def load(name, side):
    path = ROOT / "mockups" / f"shirt_{name}_{side}_look.jpeg"
    return Image.open(path).convert("RGB")


def keep_blob(mask, seed):
    """So a mancha ligada ao meio do peito, com os buracos fechados."""
    blob = mask.copy()
    ImageDraw.floodfill(blob, seed, 128)
    blob = blob.point(lambda value: 255 if value == 128 else 0)
    framed = Image.new("L", (blob.width + 2, blob.height + 2), 0)
    framed.paste(blob, (1, 1))
    ImageDraw.floodfill(framed, (0, 0), 128)
    filled = framed.point(lambda value: 0 if value == 128 else 255)
    return filled.crop((1, 1, blob.width + 1, blob.height + 1))


def cut(name, side):
    photo, other = load(name, side), load(PAIRS[name], side)
    soft = [
        np.asarray(image.filter(ImageFilter.GaussianBlur(1)), dtype=float)
        for image in (photo, other)
    ]
    difference = np.abs(soft[0] - soft[1]).max(axis=2)
    shirt = difference > 34
    if name != "white":
        # Braco e calcada mudam um pouco entre as fotos, mas puxam para o
        # quente; a malha e cinza ou azulada.
        own = soft[0]
        shirt &= (own.max(axis=2) < 175) & (own[..., 0] - own[..., 2] < 14)
    mask = Image.fromarray((shirt * 255).astype(np.uint8))
    # Abre para soltar fiapos do fundo e fecha para juntar as dobras.
    mask = mask.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))
    mask = keep_blob(mask, (photo.width // 2, photo.height // 2))
    return photo, mask.filter(ImageFilter.GaussianBlur(1))


for name in PAIRS:
    for side in ("front", "back"):
        photo, mask = cut(name, side)
        target = f"city-{name.replace('_', '-')}-{side}"
        photo.save(OUT / f"{target}.webp", quality=88, method=6)
        mask.save(OUT / f"{target}-mask.webp", quality=80, method=6)
        print(target, photo.size)
