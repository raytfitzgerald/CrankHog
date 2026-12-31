"""The Tuskhorn Loop's land: real relief, scaled, turned and mixed into a place that isn't on any map.

Denali's shape (half size, turned about) stands inside the loop and Karakoram ridges outside it, both let down to the
road's own valley, with the three lakes levelled, then its faces are cut into ridges and gullies (carve.py). Writes
src/renderer/src/features/journeys/nature/tuskhorn-loop.land, which src/core/nature/land.ts reads back.

  node scripts/nature/tuskhorn-road.mjs <work folder>
  python3 scripts/nature/tuskhorn-land.py <work folder>

Needs numpy, scipy, numba, matplotlib and Pillow; about two minutes and 6 GB. The elevation comes from the public Terrain Tiles on AWS (credits in
src/renderer/src/journeys/data/LICENSE.md). The lakes and the box are those of src/core/nature/countries.ts.
"""
import concurrent.futures as cf
import json
import math
import os
import sys
import urllib.request
import zlib

import numpy as np
from matplotlib.path import Path
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree

from carve import carved, smooth

WORK = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../src/renderer/src/features/journeys/nature/tuskhorn-loop.land")
ZOOM = 12
BOX_M = 30_000
N = 4096
CELL_M = BOX_M / N
# height steps of the file, m: the half-size grid, and what's added to it for the full one, on gentle ground and on steep
STEP_HALF = 0.5
STEP_GENTLE = 1.0
STEP_STEEP = 2.0
STEEP = 0.75
# centre m, half axes m, turn, level m (countries.ts)
LAKES = [(-6092.8, -2560, 560, 1050, 0.15, 1398, -4.76), (2880, 7104, 520, 300, -0.3, 2208, 2.25), (4288, -3916.8, 900, 470, 0.1, 1508, 3.35)]
# where the big mountain's top stands, m from the middle
CX, CY = 0, 0


def relief(name, north, west, south, east):
    """A piece of the world's elevation, m, and its cell size, m."""
    kept = os.path.join(WORK, name + ".npy")
    mid = math.radians((north + south) / 2)
    res = 40075016.7 / 2**ZOOM / 256 * math.cos(mid)
    if os.path.exists(kept):
        return mended(np.load(kept)), res

    def tile(lat, lon):
        k = 2**ZOOM
        return int((lon + 180) / 360 * k), int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * k)

    x0, y0 = tile(north, west)
    x1, y1 = tile(south, east)

    def fetch(p):
        url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{ZOOM}/{p[0]}/{p[1]}.png"
        with urllib.request.urlopen(url, timeout=30) as r:
            return p, np.asarray(Image.open(r).convert("RGB")).astype(np.float32)

    grid = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256), np.float32)
    with cf.ThreadPoolExecutor(8) as ex:
        for (x, y), a in ex.map(fetch, [(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]):
            grid[(y - y0) * 256 : (y - y0 + 1) * 256, (x - x0) * 256 : (x - x0 + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    np.save(kept, grid)
    return mended(grid), res


def mended(grid):
    """`grid` without the broken lines some of its source tiles have across flat ground."""
    middle = nd.median_filter(grid, 5)
    dy, dx = np.gradient(nd.uniform_filter(middle, 5))
    return np.where((np.abs(grid - middle) > 3) & (np.hypot(dx, dy) < 10), middle, grid)


def sampled(grid, res, px, py, scale, degrees, dx, dy):
    """`grid` around its pixel (px, py), `scale` times its size and turned, at dx, dy m from there."""
    a = np.radians(degrees)
    u = (dx * np.cos(a) - dy * np.sin(a)) / scale / res
    v = (dx * np.sin(a) + dy * np.cos(a)) / scale / res
    return nd.map_coordinates(grid, [py - v, px + u], order=3, mode="nearest")


def land(P):
    g = (np.arange(N) + 0.5) * CELL_M - BOX_M / 2
    X, Y = np.meshgrid(g, g)
    flat = np.c_[X.ravel(), Y.ravel()]
    D = cKDTree(P[:, :2]).query(flat, workers=-1)[0].reshape(N, N)
    # which side of the road, worked out on a grid an eighth as fine
    k = 8
    side = np.where(Path(P[:, :2]).contains_points(np.c_[X[k // 2 :: k, k // 2 :: k].ravel(), Y[k // 2 :: k, k // 2 :: k].ravel()]), 1.0, -1.0)
    side = side.reshape(N // k, N // k) * D[k // 2 :: k, k // 2 :: k]
    inside = nd.zoom(side, k, order=1, grid_mode=True, mode="nearest") > 0
    # the road's height and its valley's width, carried out over the land
    m = 256
    q = (np.arange(m) + 0.5) * BOX_M / m - BOX_M / 2
    xx, yy = np.meshgrid(q, q)
    E = np.zeros((m, m))
    W = np.zeros((m, m))
    for j in range(m):
        d = (P[::4, 0][None] - xx[j][:, None]) ** 2 + (P[::4, 1][None] - yy[j][:, None]) ** 2
        w = 1 / (d * d + 1e6)
        E[j] = (w * P[::4, 2]).sum(1) / w.sum(1)
        W[j] = (w * P[::4, 3]).sum(1) / w.sum(1)
    E = nd.zoom(E, N / m, order=1)
    W = nd.zoom(W, N / m, order=1)

    ak, ak_res = relief("ak", 63.26, -151.75, 62.80, -150.25)
    kk, kk_res = relief("kk", 35.98, 76.10, 35.52, 76.72)
    peak = 1400 + (sampled(nd.gaussian_filter(ak, 0.6), 17.33, 2273, 1316, 0.5, 180, X - CX, Y - CY) - 1500) * 0.93
    ridges = 1500 + (sampled(kk, 31.02, 1010, 1000, 0.5, 0, X, Y) - 3950) * 0.68
    side = np.where(inside, D, -D)
    mix = smooth(-250, 250, side)
    dem = ridges * (1 - mix) + peak * mix

    # down to the road's valley: spurs run out into it rather than being cut off
    low = nd.gaussian_filter(dem, 420 / CELL_M)
    high = dem - low
    w0 = W * 0.5
    s1 = smooth(0, 1, (D - w0) / (W * 0.8 + np.where(inside, 1150, 1250)))
    s1 = 0.35 * np.clip((D - w0) / (W * 0.8 + 1200), 0, 1) + 0.65 * s1
    s2 = smooth(0, 1, (D - w0 * 0.8) / (W * 0.6 + 420))
    rel = np.maximum(low, E - 40) - E
    # inside, the foothills stay low enough by the road for the big one to stand clear over them
    cap = 70 + 0.34 * np.maximum(0, D - 450) + 4200 * smooth(2300, 4300, D)
    soft = rel / (1 + (np.maximum(rel, 0) / cap) ** 3) ** (1 / 3)
    rel = rel * (1 - mix) + soft * mix
    high = high * (1 - mix) + high * mix * np.clip(0.35 + D / 3200, 0, 1)
    h = E + rel * s1 + np.where(high > 0, high * s2, high * np.minimum(s2, s1 * 1.25))
    h = np.maximum(h, E - 55 * smooth(60, 500, D))
    shore = np.ones_like(h)
    bank = np.ones_like(h)
    for lx, ly, la, lb, turn, level, seed in LAKES:
        dx, dy = X - lx, Y - ly
        co, si = np.cos(turn), np.sin(turn)
        a = (dx * co + dy * si) / la
        b = (-dx * si + dy * co) / lb
        an = np.arctan2(b, a)
        d = (np.hypot(a, b) / (1 + 0.12 * np.sin(3 * an + seed) + 0.07 * np.sin(5 * an)) - 1) * min(la, lb)
        shore = shore * smooth(120, 500, d)
        h = (level + 4) + (h - level - 4) * smooth(0, 900, d)
        bank = np.minimum(bank, smooth(0, 60, d))
    # the valley's floor, let into what's beside it over 150 m, or down to a lake before it gets there
    edge = np.maximum(CELL_M, W * 0.35)
    floor = 1 - smooth(0, 1, (D - np.maximum(15, edge - 90 * (1 - bank))) / (np.minimum(edge - 15, 90) * (1 - bank) + 150 * bank))
    h += (E + np.minimum(30, np.maximum(0, D - 15) * 0.05) - h) * floor
    # the valley's floor and the lakes stay as they are
    return carved(h, CELL_M, (smooth(160, 900, D) * shore).astype(np.float32))


def bytes_of(v):
    z = (v << 1) ^ (v >> 31)
    return (z & 255).astype(np.uint8).tobytes() + (z >> 8).astype(np.uint8).tobytes()


def packed(h):
    """The half-size grid as each cell's difference from what its neighbours say, then what the full one adds; gzipped."""
    n = N // 2
    half = np.round(h.reshape(n, 2, n, 2).mean((1, 3)) / STEP_HALF).astype(np.int32)
    d = half.copy()
    d[1:, 1:] = half[1:, 1:] - (half[1:, :-1] + half[:-1, 1:] - half[:-1, :-1])
    d[0, 1:] = half[0, 1:] - half[0, :-1]
    d[1:, 0] = half[1:, 0] - half[:-1, 0]
    g = np.clip((np.arange(N) + 0.5) / 2 - 0.5, 0, n - 1)
    y, x = np.meshgrid(g, g, indexing="ij")
    up = nd.map_coordinates(half * STEP_HALF, [y, x], order=1, mode="nearest")
    # how steep the half-size grid is about each of its cells, as the app works it out too
    e = np.pad(half, 1, mode="edge").astype(np.int64)
    rise = (e[1:-1, 2:] - e[1:-1, :-2]) ** 2 + (e[2:, 1:-1] - e[:-2, 1:-1]) ** 2
    steep = rise * STEP_HALF**2 > (STEEP * 4 * CELL_M) ** 2
    step = np.where(np.kron(steep, np.ones((2, 2), bool)), STEP_STEEP, STEP_GENTLE)
    rest = np.round((h - up) / step).astype(np.int32)
    z = zlib.compressobj(9, zlib.DEFLATED, 31)
    return z.compress(bytes_of(d) + bytes_of(rest)) + z.flush(), up + rest * step


if __name__ == "__main__":
    with open(os.path.join(WORK, "road.json")) as f:
        road = json.load(f)
    P = np.array(road["pts"] if isinstance(road, dict) else road, dtype=float)
    h = land(P)
    data, back = packed(h)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "wb") as f:
        f.write(data)
    print(f"{len(data) / 1e6:.2f} MB, top {h.max():.0f} m, off by {np.abs(back - h).max():.2f} m at most")
