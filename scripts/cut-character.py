"""Separa uma personagem em tres tintas: silhueta, cor e claro.

Entrada: desenho em preto, branco e uma cor, sobre fundo preto liso ou
transparente.
Saida (public/figures): <nome>-shape, <nome>-tone e <nome>-light, em .webp,
cada uma com uma copia pequena "-thumb".
Pintar nessa ordem; assim a cor muda sem mexer no desenho.

Uso: python scripts/cut-character.py entrada.webp nome "#c8321a" [fundo] [barra] [brilhos] [luz]
"fundo" (0 a 1, padrao 0.045): brilho maximo do preto do fundo.
"barra" (padrao 141): tamanho das falhas fechadas da cintura para baixo; menor
para quem tem asa ou manga perto da saia.
"brilhos" ("x,y,raio;x,y,raio", em pontos da entrada): so ali entra a cor, para
desenho sem cor nenhuma acender os olhos.
"luz" (padrao 1): quanto clarear, para bicho preto nao sumir na camiseta preta.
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


def main(source, name, color, ground="0.045", hem="141", glows="", gain="1"):
    data = np.fromfile(source, np.uint8)
    image = cv2.imdecode(data, cv2.IMREAD_UNCHANGED)
    cutout = None
    if image.shape[2] == 4:
        cutout = image[:, :, 3].astype(np.float32) / 255
        image = (image[:, :, :3] * cutout[:, :, None]).astype(np.uint8)
        cutout = cv2.resize(cutout, None, fx=SCALE, fy=SCALE, interpolation=cv2.INTER_CUBIC)
    image = image[:, :, ::-1]
    image = cv2.resize(image, None, fx=SCALE, fy=SCALE, interpolation=cv2.INTER_LANCZOS4)
    pixels = image.astype(np.float32) / 255
    ink = np.array([int(color[i : i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
    paper = np.array([0.97, 0.94, 0.9], np.float32)

    # Cada ponto = a * cor + b * claro; o que falta e preto.
    basis = np.stack([ink, paper], axis=1)
    solve = np.linalg.pinv(basis)
    tone, light = np.moveaxis(pixels @ solve.T, 2, 0)
    only_tone = pixels @ ink / (ink @ ink)
    only_light = pixels @ paper / (paper @ paper)
    light, tone = (
        np.where(tone < 0, only_light, np.where(light < 0, 0, light)),
        np.where(light < 0, only_tone, np.where(tone < 0, 0, tone)),
    )
    light = np.clip(light, 0, 1)
    tone = np.clip(tone, 0, 1)

    # Fundo: preto ligado a borda da imagem.
    value = cv2.GaussianBlur(pixels.max(axis=2), (0, 0), 2.2)
    solid = (value > float(ground)).astype(np.uint8)
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))
    solid = cv2.morphologyEx(solid, cv2.MORPH_CLOSE, kernel)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(solid)
    solid = (labels == 1 + stats[1:, cv2.CC_STAT_AREA].argmax()).astype(np.uint8)
    # Roupa preta some no fundo: fecha as falhas, mais da cintura para baixo.
    def fill(mask, size):
        reach = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (size, size))
        padded = cv2.copyMakeBorder(mask, size, size, size, size, cv2.BORDER_CONSTANT)
        closed = cv2.morphologyEx(padded, cv2.MORPH_CLOSE, reach)[size:-size, size:-size]
        contours, _ = cv2.findContours(closed, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        return cv2.drawContours(np.zeros_like(mask), contours, -1, 1, cv2.FILLED)

    rows = np.where(solid.any(axis=1))[0]
    waist = rows[0] + (rows[-1] - rows[0]) * 62 // 100
    body = fill(solid, 31)
    body[waist:] = fill(solid, int(hem))[waist:]
    # Furinho perdido na emenda vira um ponto claro na estampa.
    _, labels, stats, _ = cv2.connectedComponentsWithStats(1 - body, connectivity=4)
    body[np.isin(labels, np.flatnonzero(stats[:, cv2.CC_STAT_AREA] < 1500))] = 1
    # Recorte pronto: a transparencia ja diz o que e personagem.
    solid = body if cutout is None else (cutout > 0.5).astype(np.uint8)
    # Uma borda preta solta a personagem do que estiver atras.
    rim = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19))
    shape = cv2.GaussianBlur(cv2.dilate(solid, rim).astype(np.float32), (0, 0), 2)
    shape = smooth(0.3, 0.7, shape)
    inside = cv2.GaussianBlur(cv2.dilate(solid, kernel).astype(np.float32), (0, 0), 1.5)

    # A cor vai por baixo do claro: desconta o que ele cobre.
    light = smooth(0.1, 0.92, light)
    tone = smooth(0.06, 0.8, np.clip(tone / np.maximum(0.12, 1 - light * 0.95), 0, 1))

    if glows:
        light = only_light = smooth(0.1, 0.8, np.clip(only_light * float(gain), 0, 1))
        spots = np.zeros(light.shape, np.float32)
        for spot in glows.split(";"):
            x, y, r = (round(float(n) * SCALE) for n in spot.split(","))
            cv2.circle(spots, (x, y), r, 1, cv2.FILLED)
        spots = cv2.GaussianBlur(spots, (0, 0), 3)
        tone = spots * smooth(0.35, 0.8, only_light)
        light = light * (1 - tone)

    ys, xs = np.where(shape > 0.02)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    print(name, x1 - x0, y1 - y0)
    for part, mask in (("shape", shape), ("tone", tone * inside), ("light", light * inside)):
        crop = (np.clip(mask[y0:y1, x0:x1], 0, 1) * 255).astype(np.uint8)
        # A versao pequena e a das miniaturas do painel.
        small = cv2.resize(crop, None, fx=0.16, fy=0.16, interpolation=cv2.INTER_AREA)
        for suffix, mask_image in (("", crop), ("-thumb", small)):
            target = OUT / f"{name}-{part}{suffix}.webp"
            ok, buffer = cv2.imencode(".webp", mask_image, [cv2.IMWRITE_WEBP_QUALITY, 74])
            assert ok
            buffer.tofile(str(target))


main(*sys.argv[1:8])
