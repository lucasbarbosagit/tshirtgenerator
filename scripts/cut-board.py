"""Separa o tabuleiro espirita em tintas, sem o titulo: quem escreve e o gerador.

Saida (public/figures): board-light e board-tone (tabuleiro inteiro), e
planchette-shape, -tone e -light (so o ponteiro), em .webp, com copias "-thumb".

Uso: python scripts/cut-board.py tabuleiro.jpeg
As areas abaixo estao em pontos da imagem de 864 x 1152.
"""

import sys
from pathlib import Path

import cv2
import numpy as np

OUT = Path(__file__).resolve().parent.parent / "public" / "figures"
BOARD = (38, 36, 826, 1116)
POINTER = (296, 274, 568, 598)
TITLE = [(246, 184), (330, 152), (535, 152), (616, 180), (616, 284), (455, 284), (432, 270), (409, 284), (246, 284)]
# Sol, lua, pentagramas e mariposa levam a cor da arte.
COLORED = [
    [(102, 130), (128, 104), (200, 104), (226, 200), (200, 240), (126, 236), (102, 200)],
    [(628, 150), (664, 100), (730, 97), (752, 120), (770, 150), (770, 200), (730, 246), (664, 246), (628, 200)],
    [(104, 930), (192, 930), (192, 1018), (104, 1018)],
    [(672, 930), (760, 930), (760, 1018), (672, 1018)],
    [(334, 1006), (420, 1006), (432, 1012), (444, 1006), (530, 1006), (530, 1086), (334, 1086)],
    [(405, 1070), (460, 1070), (460, 1112), (405, 1112)],
]
EYE = [(379, 508), (403, 485), (432, 477), (461, 485), (484, 508), (461, 530), (432, 535), (403, 530)]


def smooth(edge0, edge1, value):
    t = np.clip((value - edge0) / (edge1 - edge0), 0, 1)
    return t * t * (3 - 2 * t)


def area(shape, *polygons):
    mask = np.zeros(shape, np.uint8)
    for points in polygons:
        cv2.fillPoly(mask, [np.array(points, np.int32)], 1)
    return mask.astype(np.float32)


def save(name, mask, box, scale):
    x0, y0, x1, y1 = box
    crop = cv2.resize(mask[y0:y1, x0:x1], None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
    # Ampliada, a borda amolece: volta a ficar firme.
    crop = (smooth(0.14, 0.82, crop) * 255).astype(np.uint8)
    small = cv2.resize(crop, None, fx=0.2, fy=0.2, interpolation=cv2.INTER_AREA)
    for suffix, picture in (("", crop), ("-thumb", small)):
        ok, data = cv2.imencode(".webp", picture, [cv2.IMWRITE_WEBP_QUALITY, 78])
        assert ok
        data.tofile(str(OUT / f"{name}{suffix}.webp"))
    print(name, f"{crop.shape[1]}x{crop.shape[0]}")


def main(source):
    gray = cv2.imdecode(np.fromfile(source, np.uint8), cv2.IMREAD_GRAYSCALE)
    light = np.clip(gray.astype(np.float32) / 232, 0, 1)
    colored = area(light.shape, *COLORED)
    board = light * (1 - area(light.shape, TITLE))
    save("board-light", board * (1 - colored), BOARD, 2.4)
    save("board-tone", board * colored, BOARD, 2.4)

    # O ponteiro e a maior mancha clara da area dele, com os vaos fechados.
    x0, y0, x1, y1 = POINTER
    solid = np.zeros(light.shape, np.uint8)
    solid[y0:y1, x0:x1] = light[y0:y1, x0:x1] > 0.3
    contours, _ = cv2.findContours(solid, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    shape = cv2.drawContours(np.zeros_like(solid), [max(contours, key=cv2.contourArea)], -1, 1, cv2.FILLED)
    shape = cv2.morphologyEx(shape, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    rim = cv2.dilate(shape, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))).astype(np.float32)
    rim = cv2.GaussianBlur(rim, (0, 0), 1.6)
    eye = area(light.shape, EYE)
    box = (x0 - 6, y0 - 4, x1 + 6, y1 + 6)
    save("planchette-shape", rim, box, 5)
    save("planchette-tone", light * eye * shape, box, 5)
    save("planchette-light", light * (1 - eye) * shape, box, 5)


main(sys.argv[1])
