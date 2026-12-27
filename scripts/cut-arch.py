# Separa o arco de uma gravura feita em duas versoes alinhadas: a completa e a
# so com o personagem. A diferenca entre as duas e o que esta atras dele.
# uso: python scripts/cut-arch.py <completa> <personagem> <nome> <pasta> ["x,y x,y ..."]
# O contorno opcional (em pixels da origem) corta o que estiver acima dele, como
# um titulo. Rode antes o cut-engraving.py: a posicao sai em fracoes da figura.
# Gera <nome>-arch.webp (tracos) e <nome>-arch-accent.webp (dourado), em mascara.
import sys
import numpy as np
from PIL import Image, ImageFilter

full, alone, name, out = sys.argv[1:5]
K = 2.2


def load(path):
    im = Image.open(path).convert("RGB")
    return im.resize((round(im.width * K), round(im.height * K)), Image.LANCZOS)


def blur(a, r):
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype("uint8"))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255


sharp = load(full).filter(ImageFilter.UnsharpMask(3, 130, 2))
f = np.asarray(sharp).astype(np.float32) / 255
soft_f = np.asarray(load(full)).astype(np.float32) / 255
soft_a = np.asarray(load(alone)).astype(np.float32) / 255
H, W = f.shape[:2]

# So vale onde a versao completa e mais clara que a do personagem.
where = np.clip((blur((soft_f - soft_a).max(2), 3) - 0.05) / 0.08, 0, 1)
if len(sys.argv) > 5:
    line = np.array([[float(v) for v in p.split(",")] for p in sys.argv[5].split()]) * K
    top = np.interp(np.arange(W), line[:, 0], line[:, 1])
    where *= np.arange(H)[:, None] > top[None, :]
    where[:, : int(line[0, 0])] = 0
    where[:, int(line[-1, 0]) :] = 0
    where[int(H * 0.72) :] = 0

value = np.clip((f.max(2) - 0.2) / 0.5, 0, 1) * where
# Saturacao pesada pelo brilho: num raio fino, o preto em volta nao conta.
bright = np.where(soft_f.max(2) > 0.2, soft_f.max(2), 0)
low = soft_f.min(2) / np.maximum(soft_f.max(2), 0.02)
gold = blur((1 - low) * bright, 4) / np.maximum(blur(bright, 4), 0.02)
gold = np.clip((gold - 0.3) / 0.12, 0, 1)
ink, accent = value * (1 - gold), value * gold

solid = blur(value, 4) > 0.12
ys, xs = np.nonzero(solid)
x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
for suffix, mask in (("arch", ink), ("arch-accent", accent)):
    alpha = (mask[y0:y1, x0:x1] * 255).astype("uint8")
    white = np.full(alpha.shape, 255, "uint8")
    Image.fromarray(np.dstack([white] * 3 + [alpha]), "RGBA").save(
        f"{out}/{name}-{suffix}.webp", quality=70, alpha_quality=80, method=6
    )

# Onde a figura recortada estava na origem: procura em baixa resolucao e afina.
fig = Image.open(f"{out}/{name}.webp")
source = load(alone)


def fit(q, xs, ys):
    size = (fig.width // q, fig.height // q)
    t = np.asarray(fig.resize(size, Image.BOX)).astype(np.float32) / 255
    a = np.asarray(source.resize((W // q, H // q), Image.BOX)).astype(np.float32) / 255
    h, w = t.shape[:2]
    return min(
        (float((np.abs(a[y : y + h, x : x + w] - t[..., :3]) * t[..., 3:]).mean()), x, y)
        for y in ys
        for x in xs
        if x >= 0 and y >= 0 and y + h <= a.shape[0] and x + w <= a.shape[1]
    )


_, cx, cy = fit(8, range((W - fig.width) // 8 + 1), range((H - fig.height) // 8 + 1))
best = fit(2, range(cx * 4 - 5, cx * 4 + 6), range(cy * 4 - 5, cy * 4 + 6))
fx, fy = best[1] * 2, best[2] * 2
print("encaixe", best)
print(
    f"x: {(x0 - fx) / fig.width:.4f}, y: {(y0 - fy) / fig.height:.4f}, "
    f"w: {(x1 - x0) / fig.width:.4f}, h: {(y1 - y0) / fig.height:.4f}"
)
