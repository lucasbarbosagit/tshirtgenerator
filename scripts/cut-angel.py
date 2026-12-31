"""Prepara um arcanjo pintado em cinza e ouro para o streetwear.

Uso: python scripts/cut-angel.py entrada nome [tirar="x,y x,y x,y"] [chao=y] [guardar="x,y"]
A entrada e solta do fundo (PNG) ou em fundo branco liso. Em pixels da entrada:
"tirar" apaga uma area, "chao" apaga a sombra sob os pes dali para baixo e
"guardar" aponta uma luz do corpo que seria confundida com o papel.
Saida em public/figures: <nome>-free.webp, em cinza, com um filete preto em
volta para se destacar na camiseta clara; e <nome>-free-accent.webp, a mascara
do ouro, que o gerador pinta com a cor da arte. Precisa de opencv e numpy.
"""

import sys
from pathlib import Path

import cv2
import numpy as np

SCALE = 2
OUT = Path(__file__).resolve().parent.parent / "public" / "figures"


def smooth(edge0, edge1, value):
    t = np.clip((value - edge0) / (edge1 - edge0), 0, 1)
    return t * t * (3 - 2 * t)


def disc(size):
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (size, size))


def grow(image):
    return cv2.resize(image, None, fx=SCALE, fy=SCALE, interpolation=cv2.INTER_LANCZOS4)


def cut_white(color, keep):
    """Papel branco vira vazio, por fora e nos vaos; a luz do corpo fica."""
    white = (color.min(2) > 0.965).astype(np.uint8)
    white = cv2.morphologyEx(white, cv2.MORPH_OPEN, disc(3))
    _, labels, stats, _ = cv2.connectedComponentsWithStats(white, connectivity=4)
    large = np.flatnonzero(stats[:, cv2.CC_STAT_AREA] > 260)
    large = [i for i in large if i and not any(labels[y, x] == i for x, y in keep)]
    paper = np.isin(labels, large).astype(np.uint8)
    # Perto do papel, o quanto falta para o branco e o quanto ha de tinta.
    near = cv2.dilate(paper, disc(15)) > 0
    ink = np.where(near, np.clip((1 - color.min(2)) / 0.4, 0, 1), 1)
    alpha = np.where(paper > 0, 0, ink)
    clean = (color - (1 - ink[..., None])) / np.maximum(ink[..., None], 0.05)
    return np.clip(clean, 0, 1).astype(np.float32), alpha.astype(np.float32)


def save(name, image):
    ok, data = cv2.imencode(".webp", image, [cv2.IMWRITE_WEBP_QUALITY, 86])
    assert ok
    data.tofile(str(OUT / f"{name}.webp"))
    print(name, image.shape[1], image.shape[0], len(data) // 1024, "KB")


def main(source, name, *options):
    image = cv2.imdecode(np.fromfile(source, np.uint8), cv2.IMREAD_UNCHANGED)
    image = image.astype(np.float32) / 255
    color = image[..., :3]
    points = {"tirar": [], "guardar": [], "chao": []}
    for option in options:
        key, text = option.split("=")
        points[key].append([[int(v) for v in p.split(",")] for p in text.split()])
    if image.shape[2] == 4:
        alpha = image[..., 3].copy()
    else:
        color, alpha = cut_white(color, [p for group in points["guardar"] for p in group])
    for polygon in points["tirar"]:
        cv2.fillPoly(alpha, [np.array(polygon, np.int32)], 0)
    for ((line,),) in points["chao"]:
        # Sombra no chao e preta; pe, espada e cajado tem luz.
        lit = ((color.max(2) > 0.3) & (alpha > 0.6)).astype(np.uint8)
        lit = cv2.morphologyEx(lit, cv2.MORPH_CLOSE, disc(9))
        lit = cv2.morphologyEx(lit, cv2.MORPH_OPEN, disc(5))
        _, labels, stats, _ = cv2.connectedComponentsWithStats(lit)
        body = np.isin(labels, 1 + np.flatnonzero(stats[1:, cv2.CC_STAT_AREA] > 350))
        body = cv2.dilate(body.astype(np.uint8), disc(7))
        alpha[line:] *= body[line:]

    # Brilho difuso vira mancha na estampa: fica so o que e desenho de verdade.
    alpha = np.clip(grow(alpha), 0, 1)
    solid = (alpha > 0.62).astype(np.uint8)
    solid = cv2.morphologyEx(solid, cv2.MORPH_OPEN, disc(3))
    _, labels, stats, _ = cv2.connectedComponentsWithStats(solid)
    keep = np.flatnonzero(stats[:, cv2.CC_STAT_AREA] > 700)
    solid = np.isin(labels, keep[keep > 0]).astype(np.uint8)
    core = cv2.GaussianBlur(solid.astype(np.float32), (0, 0), 1.1)
    shape = smooth(0.25, 0.75, cv2.GaussianBlur(cv2.dilate(solid, disc(7)).astype(np.float32), (0, 0), 1.4))

    color = np.clip(grow(color), 0, 1)
    color = np.clip(color + 0.7 * (color - cv2.GaussianBlur(color, (0, 0), 2)), 0, 1)
    value = color.max(2)
    gold = smooth(0.12, 0.62, (value - color.min(2)) / np.maximum(value, 0.12))
    gold *= smooth(0.0, 0.1, color[..., 2] - color[..., 0])
    # O manto escuro sumiria no tecido preto: cada regiao clareia ate a luz dela
    # chegar perto do branco, e so o traco continua preto.
    light = cv2.GaussianBlur(cv2.dilate(value * core, disc(25)), (0, 0), 8.4)
    lifted = np.clip(value * np.clip(0.95 / np.maximum(light, 0.05), 1, 3.9), 0, 1) ** 0.65
    # O ouro mais claro do desenho vira a cor cheia; a luz continua branca.
    tone = np.clip(smooth(0.16, 0.86, lifted) * (1 + 0.2 * gold), 0, 1) * core
    mask = tone * gold
    base = tone * (1 - gold) / np.maximum(1 - mask, 1e-3)

    paper = np.array([227, 238, 242], np.float32)
    art = np.dstack([np.clip(base, 0, 1)[..., None] * paper, shape * 255])
    ys, xs = np.where(shape > 0.02)
    box = np.s_[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
    save(f"{name}-free", art[box].round().astype(np.uint8))
    save(f"{name}-free-accent", (mask[box] * 255).round().astype(np.uint8))
    print("corte", xs.min() / SCALE, ys.min() / SCALE, xs.max() / SCALE, ys.max() / SCALE)


main(*sys.argv[1:])
