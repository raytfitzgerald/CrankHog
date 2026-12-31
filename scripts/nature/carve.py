"""Ridges and gullies for a country's land: what ice and water cut into a steep face, finer than any public elevation has.

First water is let run over the whole land, a little unevenly, and cuts where it gathers: buttresses, couloirs and the
fans under them, no two faces alike. Then every steep place gets fluting straight down it, side by side, at three sizes,
the small ones branching off the large. Last the crests are broken into teeth.
"""
import math

import numpy as np
from numba import njit, prange
from scipy import ndimage as nd


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


@njit(inline="always")
def _pick(i, j, s):
    h = (i * 374761393 + j * 668265263 + s * 1442695041) & 0xFFFFFFFF
    h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
    h = ((h ^ (h >> 16)) * 2246822519) & 0xFFFFFFFF
    return (h ^ (h >> 15)) / 4294967296.0


@njit(parallel=True, fastmath=True, cache=True)
def channels(gx, gy, cell, lam, seed):
    """-1 in the bed of a channel to 1 on the rib between two, for channels `lam` m apart running down the slope (gx, gy)."""
    n = gx.shape[0]
    out = np.zeros((n, n), np.float32)
    pitch = lam * 0.85
    for y in prange(n):
        for x in range(n):
            a, b = gx[y, x], gy[y, x]
            g = math.sqrt(a * a + b * b)
            if g < 0.12:
                continue
            # across the slope
            ax, ay = -b / g, a / g
            px, py = x * cell / pitch, y * cell / pitch
            i0, j0 = math.floor(px), math.floor(py)
            c = s = w = 0.0
            for j in range(j0 - 1, j0 + 3):
                for i in range(i0 - 1, i0 + 3):
                    vx = px - (i + 0.15 + 0.7 * _pick(i, j, seed))
                    vy = py - (j + 0.15 + 0.7 * _pick(i, j, seed + 7))
                    k = math.exp(-(vx * vx + vy * vy) * 2.2)
                    t = (vx * ax + vy * ay) * pitch / lam * 2 * math.pi + 6.2832 * _pick(i, j, seed + 13) * 0.35
                    c += k * math.cos(t)
                    s += k * math.sin(t)
                    w += k
            m = math.sqrt(c * c + s * s)
            # a sharp rib and a rounder bed, weaker where neighbours don't agree
            r = c / max(m, 1e-6)
            rib = 1 - abs(math.sin(0.5 * math.atan2(s, c))) * 2
            out[y, x] = (0.35 * r + 0.65 * rib) * min(1.0, m / w * 1.7)
    return out


@njit(parallel=True, fastmath=True, cache=True)
def _value(n, cell, size, seed):
    out = np.zeros((n, n), np.float32)
    for y in prange(n):
        for x in range(n):
            px, py = x * cell / size, y * cell / size
            i, j = math.floor(px), math.floor(py)
            u, v = px - i, py - j
            u = u * u * (3 - 2 * u)
            v = v * v * (3 - 2 * v)
            a, b, c, d = _pick(i, j, seed), _pick(i + 1, j, seed), _pick(i, j + 1, seed), _pick(i + 1, j + 1, seed)
            out[y, x] = (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v
    return out


@njit(cache=True, fastmath=True)
def _water(h, where, cell, steps, cut, area_max, deepest, seed):
    n = h.shape[0]
    N = n * n
    H = h.copy().ravel()
    W = where.ravel()
    first = H.copy()
    off = np.array([1, -1, n, -n, n + 1, n - 1, -n + 1, -n - 1])
    far = np.array([1, 1, 1, 1, 1.41421, 1.41421, 1.41421, 1.41421]) * cell
    to = np.zeros(N, np.int32)
    dist = np.zeros(N, np.float32)
    area = np.zeros(N, np.float32)
    np.random.seed(seed)
    odd = np.random.random(N).astype(np.float32)
    for t in range(steps):
        for i in range(N):
            x, y = i % n, i // n
            to[i] = i
            dist[i] = cell
            if x == 0 or y == 0 or x == n - 1 or y == n - 1:
                continue
            best = 0.0
            for k in range(8):
                j = i + off[k]
                # the odd share keeps it from running along the grid
                s = (H[i] - H[j]) / far[k] * (0.8 + 0.4 * odd[(i * 7 + k * 131 + t * 977) % N])
                if s > best:
                    best = s
                    to[i] = j
                    dist[i] = far[k]
        order = np.argsort(H)
        area[:] = cell * cell
        for q in range(N - 1, -1, -1):
            i = order[q]
            if to[i] != i:
                area[to[i]] += area[i]
        for q in range(N):
            i = order[q]
            r = to[i]
            w = W[i]
            if r == i or w <= 0:
                continue
            f = cut * w * min(area[i], area_max) ** 0.45 / dist[i]
            z = (H[i] + f * H[r]) / (1 + f)
            # what's too steep to stand comes down: 48 to 69 degrees, by how hard the rock is there
            stands = H[r] + dist[i] * (1.1 + 1.5 * odd[(i * 3) % N])
            if z > stands:
                z += (stands - z) * w * 0.7
            z = max(z, first[i] - deepest)
            if z < H[i]:
                H[i] = max(z, H[r] + 0.01)
    return H.reshape(n, n)


def worn(h, cell, where):
    """What water takes off (and the uneven rock it starts from puts on), m, worked out on a grid half as fine."""
    n = h.shape[0] // 2
    c = cell * 2
    half = h.reshape(n, 2, n, 2).mean((1, 3))
    w = where[::2, ::2]
    # single wrong points in the public elevation
    mid = nd.median_filter(half, 7)
    bad = nd.binary_dilation(np.abs(half - mid) > 90, iterations=2)
    start = np.where(bad, nd.gaussian_filter(mid, 1.5), half)
    g = np.hypot(*slope_of(start, c, 90))
    rock = sum((_value(n, c, size, seed) - 0.5) * tall for size, tall, seed in ROCK)
    start = (start + rock * w * smooth(0.3, 0.75, g)).astype(np.float32)
    hard = 0.35 + 1.3 * smooth(0.3, 0.7, _value(n, c, 1500, 21))
    let = np.clip(w * hard * (0.12 + 0.88 * smooth(0.12, 0.4, g)), 0, 1.6).astype(np.float32)
    done = _water(start, let, c, 7, 0.03, 4e5, 95.0, 1)
    return nd.zoom(done - half, 2, order=1, grid_mode=True, mode="nearest").astype(np.float32)


# metres across, metres tall: the uneven rock water starts from
ROCK = [(620, 150, 3), (300, 80, 4), (140, 36, 5), (60, 14, 6), (28, 5, 9)]
# metres apart, metres deep, and how steep the land is before they're cut
FLUTES = [(210, 17, 0.5, 0.95), (98, 8.5, 0.55, 1.05), (47, 4.2, 0.6, 1.1)]
# metres across, metres tall
TEETH = [(150, 40, 5), (70, 24, 6), (33, 11, 7)]


def slope_of(h, cell, sigma):
    s = nd.gaussian_filter(h, sigma / cell, mode="nearest")
    gy, gx = np.gradient(s, cell)
    return gx.astype(np.float32), gy.astype(np.float32)


def carved(h, cell, where):
    """`h` with its faces cut, as much as `where` (0 to 1) lets each place be."""
    h = h.astype(np.float32)
    n = h.shape[0]
    h = h + worn(h, cell, where)
    for k, (lam, deep, a, b) in enumerate(FLUTES):
        gx, gy = slope_of(h, cell, lam * 0.42)
        # some faces are fluted and others hardly
        vary = 1.9 * smooth(0.38, 0.8, _value(n, cell, 1100 - 250 * k, 31 + k)) + 0.12
        h = h + channels(gx, gy, cell, lam, 101 * k) * deep * smooth(a, b, np.hypot(gx, gy)) * vary * where
    # crests: high over the land about them, broken into teeth
    over = h - nd.gaussian_filter(h, 170 / cell, mode="nearest")
    crest = smooth(18, 75, over) * where * smooth(1900, 2300, h)
    teeth = np.zeros_like(h)
    for size, tall, seed in TEETH:
        t = 1 - np.abs(2 * _value(n, cell, size, seed) - 1)
        teeth += (t * t - 0.38) * tall
    return h + teeth * crest
