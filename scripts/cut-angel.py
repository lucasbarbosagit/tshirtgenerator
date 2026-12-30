"""Solta do fundo preto um arcanjo em gravura preto e branco.

Uso: python scripts/cut-angel.py entrada.jpeg nome [leve]
"leve" fecha menos as sombras: para quem tem muito fogo em volta.
Saida: public/figures/<nome>-free.webp, com um filete preto em volta para o
desenho se destacar tambem na camiseta clara. Precisa de opencv e numpy.
"""

import sys
from pathlib import Path

import cv2
import numpy as np

SCALE = 2.4
OUT = Path(__file__).resolve().parent.parent / "public" / "figures"


def smooth(edge0, edge1, value):
    t = np.clip((value - edge0) / (edge1 - edge0), 0, 1)
    return t * t * (3 - 2 * t)


def disc(size):
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (size, size))


def main(source, name, mode=""):
    close, dark, hole = (17, 0.2, 0.0012) if mode == "leve" else (45, 0.11, 0.0035)
    gray = cv2.imdecode(np.fromfile(source, np.uint8), cv2.IMREAD_GRAYSCALE)
    gray = cv2.resize(gray, None, fx=SCALE, fy=SCALE, interpolation=cv2.INTER_LANCZOS4)
    gray = gray.astype(np.float32) / 255
    # Ampliar amolece o traco: realca e volta a separar tinta de fundo.
    sharp = np.clip(gray + 1.1 * (gray - cv2.GaussianBlur(gray, (0, 0), 2.4)), 0, 1)
    tone = smooth(0.1, 0.86, sharp)

    solid = (cv2.GaussianBlur(gray, (0, 0), 1.6) > dark).astype(np.uint8)
    solid = cv2.morphologyEx(solid, cv2.MORPH_CLOSE, disc(close))
    solid = cv2.morphologyEx(solid, cv2.MORPH_OPEN, disc(5))
    # A sombra da capa e tao preta quanto o fundo: fechar bem evita borda rasgada.
    # Fagulha solta vira sujeira na estampa: fica so a figura.
    _, labels, stats, _ = cv2.connectedComponentsWithStats(solid)
    solid = (labels == 1 + stats[1:, cv2.CC_STAT_AREA].argmax()).astype(np.uint8)
    # Vao pequeno e sombra do desenho; o grande e fundo de verdade.
    _, labels, stats, _ = cv2.connectedComponentsWithStats(1 - solid, connectivity=4)
    small = np.flatnonzero(stats[:, cv2.CC_STAT_AREA] < solid.size * hole)
    solid[np.isin(labels, small)] = 1
    shape = cv2.dilate(solid, disc(7)).astype(np.float32)
    alpha = smooth(0.3, 0.7, cv2.GaussianBlur(shape, (0, 0), 1.8))

    paper = np.array([242, 238, 227], np.float32)
    art = np.dstack([tone[..., None] * paper[::-1], alpha * 255]).round().astype(np.uint8)
    ys, xs = np.where(alpha > 0.02)
    art = art[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
    ok, data = cv2.imencode(".webp", art, [cv2.IMWRITE_WEBP_QUALITY, 84])
    assert ok
    data.tofile(str(OUT / f"{name}-free.webp"))
    print(name, art.shape[1], art.shape[0], len(data) // 1024, "KB")


main(*sys.argv[1:4])
