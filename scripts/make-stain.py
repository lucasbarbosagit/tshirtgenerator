"""Transforma uma figura em mancha de tinta: so luz e sombra, com granulado,
falhas e respingos, para imprimir em uma cor.

Saida (public/figures): <nome>-stain-light e <nome>-stain-dark, em .webp, cada
uma com uma copia "-thumb". A clara pinta as luzes, para camiseta escura; a
escura pinta as sombras, para camiseta branca.

Uso: python scripts/make-stain.py figura.webp nome [semente] [base|lados]
"base" ou "lados": onde a foto corta a figura em linha reta; ali ela se desfaz.
"""

import sys
from pathlib import Path

import cv2
import numpy as np

HEIGHT = 1700
MARGIN = 0.07
OUT = Path(__file__).resolve().parent.parent / "public" / "figures"


def smooth(edge0, edge1, value):
    t = np.clip((value - edge0) / (edge1 - edge0), 0, 1)
    return t * t * (3 - 2 * t)


def main(source, name, seed="1", cut=""):
    rng = np.random.default_rng(int(seed))
    image = cv2.imdecode(np.fromfile(source, np.uint8), cv2.IMREAD_UNCHANGED)
    if image.shape[2] == 3:
        image = cv2.cvtColor(image, cv2.COLOR_BGR2BGRA)
    alpha = image[:, :, 3].astype(np.float32) / 255
    gray = cv2.cvtColor(image[:, :, :3], cv2.COLOR_BGR2GRAY).astype(np.float32) / 255

    scale = HEIGHT / max(image.shape[0], image.shape[1] * 0.9)
    size = (round(image.shape[1] * scale), round(image.shape[0] * scale))
    pad = round(max(size) * MARGIN)
    grow = lambda part: cv2.copyMakeBorder(
        cv2.resize(part, size, interpolation=cv2.INTER_CUBIC), pad, pad, pad, pad, cv2.BORDER_CONSTANT
    )
    gray, alpha = grow(gray * alpha), np.clip(grow(alpha), 0, 1)
    h, w = gray.shape

    def cloud(blob):
        """Ruido macio, de 0 a 1, com manchas do tamanho pedido."""
        small = rng.random((max(2, h // blob + 2), max(2, w // blob + 2)), np.float32)
        return cv2.resize(small, (w, h), interpolation=cv2.INTER_CUBIC)

    # Tira a luz geral da foto e fica com o relevo.
    body = np.maximum(cv2.GaussianBlur(alpha, (0, 0), 60), 0.02)
    mean = cv2.GaussianBlur(gray * alpha, (0, 0), 60) / body
    spread = np.sqrt(cv2.GaussianBlur(((gray - mean) ** 2) * alpha, (0, 0), 60) / body)
    relief = 0.5 + (gray - mean) / np.maximum(spread, 0.06) * 0.26
    level = 0.62 * relief + 0.38 * smooth(0.05, 0.95, gray)
    level = cv2.GaussianBlur(level, (0, 0), 1.6)

    grain = cv2.GaussianBlur(rng.random((h, w)).astype(np.float32), (0, 0), 1.15)
    grain = (grain - 0.5) / grain.std() * 0.085
    worn = (cloud(150) - 0.5) * 0.16 + (cloud(28) - 0.5) * 0.12
    edge = smooth(0.35, 0.75, cv2.GaussianBlur(alpha, (0, 0), 3) + (cloud(14) - 0.5) * 0.5)

    if cut:
        # O corte reto some em falhas, como tinta que acabou.
        if cut == "base":
            last = np.where((alpha > 0.5).any(axis=1))[0][-1]
            rest = (last - np.arange(h, dtype=np.float32))[:, None] / h
        else:
            columns = np.arange(w, dtype=np.float32)
            rest = (np.minimum(columns, w - 1 - columns) - pad)[None, :] / h
        edge *= smooth(0, 0.35, rest * 9 + (cloud(40) - 0.55) * 1.1 + (cloud(9) - 0.5) * 0.5)

    # Respingos: gotas que saem da borda da figura e somem para fora.
    spots = np.zeros((h, w), np.uint8)
    border = np.argwhere(cv2.morphologyEx((alpha > 0.5).astype(np.uint8), cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)))
    center = np.array([h / 2, w / 2])
    for _ in range(26):
        origin = border[rng.integers(len(border))].astype(np.float64)
        away = (origin - center) / max(1, np.linalg.norm(origin - center))
        for _ in range(rng.integers(5, 26)):
            angle = rng.normal(0, 0.55)
            turn = np.array([[np.cos(angle), -np.sin(angle)], [np.sin(angle), np.cos(angle)]])
            y, x = origin + turn @ away * rng.exponential(pad * 0.42)
            r = min(15, 1.5 + rng.exponential(2.6))
            cv2.ellipse(spots, (int(x), int(y)), (int(r + 0.5), max(1, int(r * rng.uniform(0.6, 1)))), rng.uniform(0, 180), 0, 360, 255, -1, cv2.LINE_AA)
    spots = spots.astype(np.float32) / 255
    fade = np.minimum(np.minimum(*np.meshgrid(np.arange(w), np.arange(h))), np.minimum(*np.meshgrid(np.arange(w)[::-1], np.arange(h)[::-1])))
    spots *= fade > 10

    for part, sign in (("light", 1), ("dark", -1)):
        ink = sign * (level + worn - 0.5) + grain
        mask = np.maximum(smooth(-0.03, 0.03, ink) * edge, spots)
        out = (np.clip(mask, 0, 1) * 255).astype(np.uint8)
        small = cv2.resize(out, None, fx=0.24, fy=0.24, interpolation=cv2.INTER_AREA)
        for suffix, picture in (("", out), ("-thumb", small)):
            target = OUT / f"{name}-stain-{part}{suffix}.webp"
            ok, data = cv2.imencode(".webp", picture, [cv2.IMWRITE_WEBP_QUALITY, 60])
            assert ok
            data.tofile(str(target))
            print(target.name, f"{picture.shape[1]}x{picture.shape[0]}", f"{len(data) // 1024} KB")


main(*sys.argv[1:5])
