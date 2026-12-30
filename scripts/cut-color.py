# Recorta uma prancha colorida em papel claro para `public/figures`.
# uso: python scripts/cut-color.py <origem> <saida.webp> <lado maior> "x,y x,y ..." [corte=0.1] [vao=60] [guardar="x,y x,y ..."] [tirar="..."] [limpar="..."] [branco=0.92]
# O contorno, em fracoes da imagem, isola o desenho das legendas. O papel sai
# por fora e tambem nos vaos entre galhos; "guardar" protege o que e claro como
# o papel (petalas) e "tirar" apaga uma area
# e "limpar" apaga nela so os fios soltos. "branco" trata como
# papel tudo que for mais claro que isso fora do que esta guardado. A borda troca a cor do papel pela
# do desenho, para nao sobrar aro claro. Precisa de Pillow, numpy e scipy.
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

src, out, side = sys.argv[1], sys.argv[2], int(sys.argv[3])
im = Image.open(src).convert("RGB")
W, H = im.size


def area(text):
    mask = Image.new("L", (W, H), 0)
    points = [(float(x) * W, float(y) * H) for x, y in (p.split(",") for p in text.split())]
    ImageDraw.Draw(mask).polygon(points, fill=255)
    return np.asarray(mask) > 0


inside = area(sys.argv[4])
keep = np.zeros((H, W), bool)
comb = np.zeros((H, W), bool)
cut, gap, white = 0.1, 60, 2.0
for key, value in (arg.split("=", 1) for arg in sys.argv[5:]):
    if key == "corte":
        cut = float(value)
    if key == "branco":
        white = float(value)
    if key == "vao":
        gap = int(value)
    if key == "tirar":
        inside &= ~area(value)
    if key == "guardar":
        keep |= area(value)
    if key == "limpar":
        comb |= area(value)

a = np.asarray(im).astype(np.float32) / 255
# papel local: a prancha amarela e escurece aos poucos
step = max(1, W // 160)
small = a[::step, ::step]
light = small.sum(2)
reach = max(5, small.shape[1] // 7) | 1
is_paper = light > nd.maximum_filter(nd.gaussian_filter(light, 1.5), reach) - 0.22
weight = nd.gaussian_filter(is_paper.astype(np.float32), reach / 2) + 1e-4
paper = np.dstack([
    np.asarray(Image.fromarray(nd.gaussian_filter(small[..., c] * is_paper, reach / 2) / weight).resize((W, H), Image.BILINEAR))
    for c in range(3)
])
soft = np.dstack([nd.gaussian_filter(a[..., c], W / 2600) for c in range(3)])
dist = np.abs(soft - paper).max(2)
ink = nd.binary_closing(dist > cut, iterations=max(1, round(W / 1500)))

# vao de papel e grande e liso; miolo claro do desenho tem textura e fica
lab, num = nd.label(~ink | ~inside)
size = np.bincount(lab.ravel())
edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
mean = nd.mean(dist, lab, np.arange(num + 1))
outer = np.zeros(num + 1, bool)
outer[edge] = True
outer[0] = False
empty = outer | ((size > gap * (W / 1400) ** 2) & (mean < cut * 0.8))
empty[0] = False
free = np.where(keep, outer[lab], empty[lab])
# media dos vizinhos, porque o papel digitalizado tem grao
blank = nd.gaussian_filter(a.min(2), W / 700) > white
# e segue pelo cinza claro ate encontrar cor
pale = (soft.min(2) > white - 0.24) & (soft.max(2) - soft.min(2) < 0.13)
blank = nd.binary_propagation(blank & ~keep, mask=pale & ~keep)
free |= ~keep & nd.binary_dilation(blank, iterations=max(1, round(W / 900)))
solid = ~free & inside
if comb.any():
    solid &= ~comb | nd.binary_opening(solid, iterations=max(2, round(W / 400)))
lab, num = nd.label(solid)
size = np.bincount(lab.ravel())
size[0] = 0
solid = (size > size.max() * 0.004)[lab]

# borda macia de poucos pixels, com a cor do vizinho de dentro
width = max(1.0, W / 1500)
depth = nd.distance_transform_edt(solid)
alpha = np.clip(depth / (width * 2), 0, 1)
core = depth > width * 2.2
away, index = nd.distance_transform_edt(~core, return_indices=True)
rim = ~core & (away <= width * 4)
a = np.where(rim[..., None], a[index[0], index[1]], a)

ys, xs = np.nonzero(alpha > 0.05)
box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
art = Image.fromarray((np.dstack([a, alpha]) * 255).round().astype("uint8"), "RGBA").crop(box)
# encolhe com a cor multiplicada pelo alfa
ratio = min(1, side / max(art.size))
art = art.convert("RGBa").resize((round(art.width * ratio), round(art.height * ratio)), Image.LANCZOS).convert("RGBA")
art.save(out, quality=88, method=6)
print(out, art.size)
