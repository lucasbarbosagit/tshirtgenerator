"""Figuras do neo-brutalism, em tons de cinza com transparencia.

Uso: python scripts/make-brutal.py [chain|tower|glitch]

chain e tower sao modelos 3D calculados aqui (precisa de numba); glitch junta
de novo os arquivos limpos do estilo Glitch. Gera public/figures/brutal-*.webp.
"""

import sys
from pathlib import Path

import numpy as np
from numba import njit, prange
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "public" / "figures"
SIDE = 1000
SAMPLES = 2


def normal(v):
    v = np.asarray(v, np.float64)
    return v / np.linalg.norm(v)


@njit(fastmath=True)
def link(x, y, z, half, radius, wire):
    """Elo: um tubo em volta de uma pista de corrida."""
    y = max(abs(y) - half, 0.0)
    ring = np.sqrt(x * x + y * y) - radius
    return np.sqrt(ring * ring + z * z) - wire


@njit(fastmath=True)
def chain_map(x, y, z):
    best = 1e9
    for i in range(-1, 2):
        ly = y - i * 2.42
        # Elos alternados, cada um um quarto de volta em relacao ao vizinho.
        a = 0.62 if i % 2 == 0 else 0.62 + 1.5708
        c, s = np.cos(a), np.sin(a)
        best = min(best, link(c * x + s * z, ly, -s * x + c * z, 0.72, 0.8, 0.32))
    return best


@njit(fastmath=True)
def box(x, y, z, a, b, c):
    dx, dy, dz = abs(x) - a, abs(y) - b, abs(z) - c
    out = np.sqrt(max(dx, 0.0) ** 2 + max(dy, 0.0) ** 2 + max(dz, 0.0) ** 2)
    return out + min(max(dx, max(dy, dz)), 0.0)


@njit(fastmath=True)
def facade(x, y, z, a, b, c, nx, ny, nz):
    """Bloco de concreto com janelas fundas nos quatro lados."""
    solid = box(x, y, z, a, b, c)
    if solid > 0.25:
        return solid
    sx, sy, sz = 2 * a / nx, 2 * b / ny, 2 * c / nz
    wx = (x + a) % sx - sx / 2
    wy = (y + b) % sy - sy / 2
    wz = (z + c) % sz - sz / 2
    deep = 0.24
    front = max(max(abs(wx) - sx * 0.36, abs(wy) - sy * 0.33), c - deep - abs(z))
    side = max(max(abs(wz) - sz * 0.36, abs(wy) - sy * 0.33), a - deep - abs(x))
    return max(solid, -min(front, side))


@njit(fastmath=True)
def tower_map(x, y, z):
    d = facade(x, y - 4.4, z, 1.15, 4.4, 1.15, 4, 14, 4)
    d = min(d, facade(x + 1.75, y - 2.9, z + 0.25, 0.75, 2.9, 0.95, 2, 9, 3))
    d = min(d, facade(x - 1.8, y - 3.5, z - 0.1, 0.75, 3.5, 0.9, 2, 11, 3))
    # Torre de escada, lisa, e casa de maquinas no topo.
    d = min(d, box(x - 0.55, y - 4.9, z - 1.3, 0.3, 4.9, 0.3))
    d = min(d, box(x + 0.2, y - 9.1, z, 0.6, 0.4, 0.6))
    return d


@njit(fastmath=True)
def scene(kind, x, y, z):
    return chain_map(x, y, z) if kind == 0 else tower_map(x, y, z)


@njit(fastmath=True)
def sky(kind, x, y, z):
    """Estudio refletido no metal: duas luzes compridas e um chao escuro."""
    v = 0.16 + 0.25 * max(y, 0.0)
    v += 1.1 * np.exp(-(((x + 0.55) / 0.22) ** 2)) * (z > -0.2)
    v += 0.7 * np.exp(-(((x - 0.8) / 0.13) ** 2))
    v += 0.55 * np.exp(-(((y - 0.75) / 0.16) ** 2))
    return v


@njit(parallel=True, fastmath=True)
def render(kind, w, h, eye, right, up, ahead, lens, sun):
    tone = np.zeros((h, w))
    alpha = np.zeros((h, w))
    e = 0.0015
    for row in prange(h):
        for col in range(w):
            u, v = (col + 0.5 - w / 2) / h * lens, (h / 2 - row - 0.5) / h * lens
            dx = ahead[0] + right[0] * u + up[0] * v
            dy = ahead[1] + right[1] * u + up[1] * v
            dz = ahead[2] + right[2] * u + up[2] * v
            size = np.sqrt(dx * dx + dy * dy + dz * dz)
            dx, dy, dz = dx / size, dy / size, dz / size
            t, hit = 0.0, False
            for _ in range(260):
                d = scene(kind, eye[0] + dx * t, eye[1] + dy * t, eye[2] + dz * t)
                if d < 0.0008:
                    hit = True
                    break
                t += d * 0.8
                if t > 60:
                    break
            if not hit:
                continue
            x, y, z = eye[0] + dx * t, eye[1] + dy * t, eye[2] + dz * t
            if kind == 1 and y < 0:
                continue
            nx = scene(kind, x + e, y, z) - scene(kind, x - e, y, z)
            ny = scene(kind, x, y + e, z) - scene(kind, x, y - e, z)
            nz = scene(kind, x, y, z + e) - scene(kind, x, y, z - e)
            size = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-12
            nx, ny, nz = nx / size, ny / size, nz / size
            shade, s = 1.0, 0.03
            for _ in range(70):
                d = scene(kind, x + nx * 0.01 + sun[0] * s, y + ny * 0.01 + sun[1] * s, z + nz * 0.01 + sun[2] * s)
                shade = min(shade, 14 * d / s)
                if shade < 0.01 or s > 14:
                    break
                s += max(d, 0.012)
            shade = max(shade, 0.0)
            open_ = 0.0
            for k in range(1, 6):
                step = 0.07 * k
                open_ += (step - scene(kind, x + nx * step, y + ny * step, z + nz * step)) / 2**k
            open_ = min(max(1 - 2.6 * open_, 0.0), 1.0)
            facing = max(nx * sun[0] + ny * sun[1] + nz * sun[2], 0.0)
            if kind == 0:
                dot = dx * nx + dy * ny + dz * nz
                rx, ry, rz = dx - 2 * dot * nx, dy - 2 * dot * ny, dz - 2 * dot * nz
                rim = (1 + dot) ** 3
                value = sky(kind, rx, ry, rz) * (0.6 + 0.4 * shade) + 0.38 * facing * shade
                # Borda escura: o contorno nao some sobre papel claro.
                value *= (0.25 + 0.75 * open_) * max(1 - 1.7 * rim, 0.0)
            else:
                value = (0.3 + 0.1 * max(ny, 0.0)) * open_ + 0.95 * facing * shade
            tone[row, col] = value
            alpha[row, col] = 1
    return tone, alpha


def shoot(kind, w, h, eye, target, lens, sun, roll=0.0):
    ahead = normal(np.subtract(target, eye))
    side = normal(np.cross(ahead, (0.0, 1.0, 0.0)))
    top = np.cross(side, ahead)
    c, s = np.cos(roll), np.sin(roll)
    return render(kind, w, h, np.asarray(eye, np.float64), c * side + s * top, c * top - s * side, ahead, lens, normal(sun))


def save(name, tone, alpha):
    low, high = np.percentile(tone[alpha > 0.5], [1, 98.5])
    tone = np.clip((tone - low) / (high - low), 0, 1)
    image = Image.fromarray((np.dstack([tone, tone, tone, alpha]) * 255).round().astype(np.uint8), "RGBA")
    image = image.crop(image.getchannel("A").point(lambda v: 255 * (v > 20)).getbbox())
    image.thumbnail((SIDE, SIDE), Image.LANCZOS)
    image.save(OUT / f"brutal-{name}.webp", quality=84, method=6)
    print(name, image.size)


def chain():
    size = SIDE * SAMPLES
    tone, alpha = shoot(0, size, size, (0, 0, 13), (0, 0, 0), 0.62, (-0.5, 0.8, 0.7), roll=0.62)
    save("chain", tone**0.85, alpha)


def tower():
    w, h = 900 * SAMPLES, 1100 * SAMPLES
    tone, alpha = shoot(1, w, h, (-5.2, 0.7, 8.4), (0.0, 4.9, 0), 1.25, (-0.75, 0.75, 0.42))
    rng = np.random.default_rng(3)
    save("tower", tone * (0.95 + 0.1 * rng.random(tone.shape)), alpha)


def glitch():
    for name in ("verus", "goddess", "heart"):
        shape = Image.open(OUT / f"{name}-glitch-shape.webp").convert("L")
        light = np.asarray(Image.open(OUT / f"{name}-glitch-light.webp").convert("L"), np.float64) / 255
        alpha = np.asarray(shape.resize((light.shape[1], light.shape[0]), Image.LANCZOS), np.float64) / 255
        save(name, light / np.maximum(alpha, 0.25), alpha)


if __name__ == "__main__":
    jobs = {"chain": chain, "tower": tower, "glitch": glitch}
    for job in sys.argv[1:] or jobs:
        jobs[job]()
