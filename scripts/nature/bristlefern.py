"""Bristlefern Coast: its road, its land and its river, all worked out here and nothing drawn from a real place.

    python3 scripts/nature/bristlefern.py            the road, its entry in index.json, the river and the land file
    python3 scripts/nature/bristlefern.py picture.png  the same, and the land seen from above

A lap inland through the rainforest, up past the falls and over a ridge, then down the sea cliffs, up through the old city
and through Fernhallow castle. Metres east and north of the country's middle throughout, as in core/nature/countries.ts.
None of it changes once shipped: riders' places, climb times and Strava segments are on the road.
"""
import json
import os
import sys
import zlib

import numpy as np
from matplotlib.path import Path
from scipy import ndimage as nd
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.spatial import cKDTree

REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")
DATA = os.path.join(REPO, "src/renderer/src/journeys/data")
LAND = os.path.join(REPO, "src/renderer/src/features/journeys/nature/bristlefern-coast.land")
RIVER = os.path.join(REPO, "src/core/nature/bristlefern-river.ts")

# as in core/nature/bristlefern.ts
LAT, LON, BOX, N = -34.25, -136.6, 17_000.0, 3072
CELL = BOX / N
EARTH_M = 6378137
ROAD_STEP, ELE_STEP = 6, 25

# the road: x km, y km, height m
POINTS = [
    (-0.6, -6.2, 20), (1.0, -6.05, 28), (2.2, -5.1, 42), (3.0, -3.8, 56), (2.65, -2.5, 72), (3.3, -1.3, 92), (2.95, 0.1, 112),
    (3.45, 1.25, 150), (3.75, 1.75, 178), (3.0, 2.3, 206), (3.7, 2.85, 262), (2.95, 3.3, 308), (3.25, 4.1, 352), (2.5, 4.85, 396),
    (1.55, 5.3, 416), (0.55, 5.0, 372), (-0.3, 5.55, 300), (-1.3, 5.15, 212), (-2.15, 5.5, 142), (-2.85, 4.95, 98), (-3.2, 3.95, 80),
    (-2.75, 2.95, 58), (-3.25, 1.95, 84), (-3.65, 0.95, 72), (-3.05, 0.05, 36), (-2.45, -0.85, 8.5), (-2.65, -1.85, 12),
    (-3.4, -2.65, 64), (-3.75, -3.65, 86), (-3.1, -4.65, 52), (-2.5, -5.55, 17), (-1.6, -6.15, 13),
]
# the river, from over the falls to the sea: x km, y km
RIVER_POINTS = [
    (4.6, 1.95), (4.08, 1.72), (3.72, 1.25), (3.32, 0.2), (3.62, -1.2), (3.0, -2.45), (3.32, -3.9), (2.5, -5.45), (1.05, -6.42),
    (-0.7, -6.55), (-1.9, -6.6), (-3.4, -6.5),
]
# headlands: how far north, m, how far out, how wide
HEADLANDS = [
    (4350, 190, 130), (3500, 120, 90), (2250, 260, 150), (1500, 150, 90), (620, 330, 170), (-250, 140, 80), (-1700, 170, 110), (-2550, 240, 120),
    (-4700, 210, 130), (-6900, 420, 260), (-8000, 260, 200), (5600, 330, 220), (6700, 240, 160), (7700, 420, 300),
]
FALLS_X, FALLS_Y, FALLS_POOL, FALLS_DROP = 3985.0, 1700.0, 167.0, 96.0
# Fernhallow castle's own middle, where the road goes through it due south, and how high it stands
CASTLE_X, CASTLE_Y, CASTLE_Z = -3748.0, -3560.0, 86.0

MILESTONES = [
    (3000, "The giant grove", "place"), (11000, "Horseshoe Falls", "place"), (17000, "The ridge", "summit"), (17300, "The stone ring", "place"),
    (22300, "The ruined sea gate", "place"), (24500, "Sea arch bay", "place"), (26200, "Wrackspire", "place"), (28600, "The longship harbor", "place"),
    (30700, "The old city", "place"), (31900, "Fernhallow castle", "place"), (34300, "The river mouth", "place"),
]


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def steps(p):
    """How long each piece of a closed line is."""
    return np.hypot(*np.diff(np.vstack([p, p[0]])[:, :2], axis=0).T)


def curve(points, closed, step):
    p = np.array(points, float)[:, :2] * 1000
    if closed:
        p = np.vstack([p, p[0]])
    t = np.r_[0, np.cumsum(np.sqrt(np.hypot(*np.diff(p, axis=0).T)))]
    q = CubicSpline(t, p, bc_type="periodic" if closed else "natural")(np.linspace(0, t[-1], 20000))
    along = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]
    u = np.linspace(0, along[-1], int(along[-1] / step) + 1)[: -1 if closed else None]
    return np.c_[np.interp(u, along, q[:, 0]), np.interp(u, along, q[:, 1])]


def road():
    r = curve(POINTS, True, ROAD_STEP)
    s = np.arange(len(r)) / len(r) * 2 * np.pi
    # never dead straight
    r[:, 0] += 22 * np.sin(s * 61) + 12 * np.sin(s * 103 + 1)
    r[:, 1] += 22 * np.cos(s * 57) + 10 * np.sin(s * 97)
    along = np.r_[0, np.cumsum(steps(r))]
    n = int(along[-1] / ROAD_STEP)
    u = np.arange(n) * along[-1] / n
    closed = np.vstack([r, r[0]])
    r = np.c_[np.interp(u, along, closed[:, 0]), np.interp(u, along, closed[:, 1]), 0 * u]
    s = np.arange(n) / n * 2 * np.pi
    # the heights by hand, eased between, with the small rises a real road has
    p = np.array(POINTS)
    i = np.array([np.argmin(np.hypot(r[:, 0] - x * 1000, r[:, 1] - y * 1000)) for x, y, _ in p])
    i[0] = 0
    at = np.r_[0, np.cumsum(np.hypot(*np.diff(r[:, :2], axis=0).T))]
    lap = at[-1] + ROAD_STEP
    z = PchipInterpolator(np.r_[at[i[-2:]] - lap, at[i], lap + at[i[:2]]], np.r_[p[-2:, 2], p[:, 2], p[:2, 2]])(at)
    r[:, 2] = nd.gaussian_filter1d(z, 55, mode="wrap")
    r[:, 2] += (1.6 * np.sin(s * 37) + 0.9 * np.sin(s * 71 + 2)) * np.clip(r[:, 2] / 50, 0.25, 1)
    # the old city's crooked street
    y = r[:, 1].copy()
    far = np.cumsum(np.hypot(*np.gradient(r[:, :2], axis=0).T))
    w = np.clip((y + 3150) / 90, 0, 1) * np.clip((-2330 - y) / 90, 0, 1) * (r[:, 0] < -2500)
    r[:, 0] += w * w * (3 - 2 * w) * (13 * np.sin(far / 29) + 4.5 * np.sin(far / 17 + 1))
    # then straight and level over the gorge and through the castle
    w = np.clip((y + 3970) / 170, 0, 1) * np.clip((-2995 - y) / 170, 0, 1)
    w = w * w * (3 - 2 * w) * (r[:, 0] < -3000)
    r[:, 0] += (CASTLE_X - r[:, 0]) * w
    r[:, 2] += (CASTLE_Z - r[:, 2]) * w
    return r


def grid():
    g = (np.arange(N) + 0.5) * CELL - BOX / 2
    return np.meshgrid(g, g)


X, Y = grid()


def noise(size, seed, octaves=5, ridged=False):
    r = np.random.default_rng(seed)
    out = np.zeros((N, N))
    a, total = 1.0, 0.0
    for _ in range(octaves):
        m = int(np.ceil(BOX / size)) + 4
        f = nd.map_coordinates(r.random((m, m)), [(Y + BOX / 2) / size + 1.3, (X + BOX / 2) / size + 1.3], order=3, mode="wrap") * 2 - 1
        out += a * (1 - 2 * np.abs(f) if ridged else f)
        total += a
        a *= 0.5
        size /= 2.07
    return out / total


def shoreline(r):
    """How far each cell is from the sea's edge, under 0 out in it. The shore is a little west of the road wherever the road is by the sea."""
    a = np.argmin(np.hypot(r[:, 0] + 2850, r[:, 1] - 4950))
    b = np.argmin(np.hypot(r[:, 0] + 2500, r[:, 1] + 5550))
    seg = r[a:b:12]
    o = np.argsort(seg[:, 1])
    y = np.linspace(-9500, 9500, 600)
    x = np.interp(y, seg[o, 1], seg[o, 0])
    x = np.where(y > 4900, x - (y - 4900) * 0.12, x)
    x = np.where(y < -5500, x + (y + 5500) * 0.10, x)

    def ragged(size, seed):
        return nd.map_coordinates(np.random.default_rng(seed).random(700) * 2 - 1, [(y + 9500) / size + 2], order=3)

    off = 62 + 34 * ragged(900, 1) + 42 * ragged(260, 2) + 30 * ragged(90, 5) + 16 * ragged(45, 8)
    off += 60 * np.exp(-(((y + 850) / 380) ** 2)) + 205 * np.exp(-(((y + 3560) / 165) ** 4)) + 70 * np.exp(-(((y - 950) / 260) ** 2)) + 60 * np.exp(-(((y + 5900) / 500) ** 2))
    for y0, out, wide in HEADLANDS:
        off += out * np.exp(-((np.abs(y - y0) / wide) ** 2.6))
    off = np.maximum(off + 105 * np.exp(-(((y + 2820) / 330) ** 4)), 27)
    # where the road looks straight down on the water: past the castle, and over the sea arch
    for lo, hi, ease, near in [(-3835, -3668, 42, 15), (2430, 3010, 110, 13.5)]:
        w = smooth(lo, lo + ease, y) * smooth(hi, hi - ease, y)
        off += (near - off) * w
    x -= off
    land = Path(np.vstack([np.c_[x, y], [[9e4, 9500], [9e4, -9500]]])).contains_points(np.c_[X.ravel(), Y.ravel()]).reshape(N, N)
    fine = np.linspace(0, 1, 30000)
    line = np.c_[np.interp(fine, np.linspace(0, 1, 600), x), np.interp(fine, np.linspace(0, 1, 600), y)]
    d = cKDTree(line).query(np.c_[X.ravel(), Y.ravel()], workers=-1)[0].reshape(N, N)
    return np.where(land, d, -d)


def over_falls(x, y, rough=0.0):
    """How much higher the ground is up on top of the horseshoe the river comes over."""
    r = np.hypot(x - FALLS_X, y - FALLS_Y) + 1e-6
    toward = ((x - FALLS_X) * 0.95 + (y - FALLS_Y) * 0.3) / r
    return FALLS_DROP * smooth(98, 128, r + rough * 20) * smooth(-0.45, 0.05, toward) * (1 - smooth(450, 1100, r))


def river(r):
    v = curve(RIVER_POINTS, False, ROAD_STEP)
    z = r[cKDTree(r[:, :2]).query(v)[1], 2] - 7
    z = np.minimum.accumulate(nd.gaussian_filter1d(z, 70))
    z = np.where(v[:, 1] < -5000, np.minimum(z, np.interp(v[:, 0], [-2600, 1500, 2700], [0.3, 16, 42])), z)
    z = np.where(np.hypot(v[:, 0] - FALLS_X, v[:, 1] - FALLS_Y) < 150, np.minimum(z, 216), z)
    z = np.minimum.accumulate(z)
    return np.c_[v, z + over_falls(v[:, 0], v[:, 1])]


def land(r, v):
    d = shoreline(r)
    near = cKDTree(r[:, :2])
    flat = np.c_[X.ravel(), Y.ravel()]
    rd, ri = near.query(flat, workers=-1)
    rd, rz = rd.reshape(N, N), r[ri, 2].reshape(N, N)
    # the road's height carried outward, then hills on it
    dd, ii = near.query(np.c_[X[::8, ::8].ravel(), Y[::8, ::8].ravel()], k=60, workers=-1)
    w = 1 / (dd + 60) ** 2
    base = nd.gaussian_filter(nd.zoom(((r[ii, 2] * w).sum(1) / w.sum(1)).reshape(N // 8, N // 8), 8, order=1), 83 / CELL)
    big, mid, fine = noise(2600, 11, 6, True), noise(700, 12, 5, True), noise(120, 13, 4)
    hill = np.maximum(0, big * 0.6 + 0.45) * 430 * smooth(120, 1500, rd) + mid * 95 * smooth(40, 500, rd) + fine * 10 * smooth(12, 90, rd)
    east = smooth(3300, 7600, X) * 620 * (0.55 + 0.7 * (big + 0.4))
    north = smooth(5600, 8400, Y) * 330 * (0.5 + 0.7 * (big + 0.4))
    h = base + hill * smooth(0, 900, d) * 0.9 + hill * 0.12 + (east + north) * smooth(200, 1500, rd)
    h = np.maximum(h, np.minimum(base * 0.6, 8) + 4 + np.clip(d, 0, 900) * 0.012)
    # the falls' bowl, and the valley below it
    qd, qi = cKDTree(v[:, :2]).query(flat, workers=-1)
    qd, qz = qd.reshape(N, N), v[qi, 2].reshape(N, N)
    off = np.hypot(X - FALLS_X, Y - FALLS_Y)
    bowl = FALLS_POOL + over_falls(X, Y, fine * 1.6) + np.maximum(0, off - 60) * 0.03 + np.maximum(0, off - 160) * 0.05 + mid * 10
    h += (bowl - h) * (1 - smooth(260, 620, off)) * smooth(30, 140, rd)
    floor = qz + 3 + np.maximum(0, qd - 30) * 0.09
    floor = np.where(off < 700, np.maximum(floor, over_falls(X, Y, fine * 1.6) + FALLS_POOL + qd * 0.1), floor)
    h += (np.minimum(h, floor) - h) * (1 - smooth(90, 420, qd)) * smooth(60, 200, d)
    # the shore's own ragged edge
    d = np.where(np.abs(d) < 200, d + (11 * noise(75, 21, 3, True) + 7 * fine) * np.clip(rd / 40, 0, 1), d)
    cell = lambda a: np.clip(((a + BOX / 2) / CELL).astype(int), 0, N - 1)
    road_d = d[cell(r[ri, 1]), cell(r[ri, 0])].reshape(N, N)
    cx, cy = X - CASTLE_X, Y - CASTLE_Y
    # nothing between the road and the water stands higher than the road, or it would hide the sea
    seaward = smooth(-2, 14, road_d - d) * (rd < 260) * smooth(330, 250, road_d) * (np.hypot(cx + 72, cy) > 330) * (1 - (Y < -2900) * (Y > -3300))
    h += (np.minimum(h, rz - 0.4 - 0.17 * np.maximum(0, rd - 6) + 3 * fine * smooth(15, 60, rd)) - h) * seaward
    # cliffs keep their height right up to the edge; where the road is low there's a beach
    low = 1 - smooth(14, 40, base)
    cliff = np.where(d > 0, 1.5 + (h - 1.5) * smooth(-4, 11 + 9 * fine, d) ** 0.8, -2.5 - np.minimum(34, -d * 0.05) + np.maximum(0, 2.2 + d * 0.25))
    beach = np.where(d > 0, np.minimum(h, np.clip(d * 0.055, -9, 60) + smooth(70, 170, d) * h), np.maximum(-30, d * 0.035))
    h = cliff * (1 - low) + beach * low
    # the road's bed
    tight = ((Y > 2380) & (Y < 3060) | (Y < -3660) & (Y > -3840)) & (X < 0)
    h += (rz - 0.12 - h) * (1 - smooth(7, 34, rd)) * np.where(tight, smooth(-3, 4, d), 1)
    # the castle's level ground, its crag, and the outer court
    on = 1 - smooth(0, 60, np.maximum(np.abs(cx + 78) - 165, np.abs(cy) - 112))
    crag = CASTLE_Z + 13 * smooth(-52, -74, cx)
    h += (np.where(d > 0, 1 + (crag - 1) * smooth(-3, 12, d), h) - h) * on * smooth(5, 14, np.where(cx > -45, rd, 99))
    on = 1 - smooth(0, 45, np.maximum(np.abs(cx - 5) - 88, np.abs(cy - 45) - 290))
    h += (np.where(d > 0, 1 + (CASTLE_Z - 1) * smooth(-3, 12, d), h) - h) * on * smooth(5, 14, rd) * (d > -20)
    # the gorge between the city and the castle
    cut = (1 - smooth(9, 19, np.abs(cy - 360 + 5 * np.sin(X / 23)))) * smooth(150, 60, cx)
    h += (np.minimum(h, 3 + np.maximum(0, cx + 60) * 0.13 + fine * 5) - h) * cut * (d > -60)
    # the river's bed
    h += (np.minimum(h, qz - 1.4 * (1 - smooth(5, 12, qd)) + smooth(9, 26, qd) * 2) - h) * (1 - smooth(11, 30, qd)) * (d > -50)
    # nothing finer is kept of the deep
    return np.where(h < -12, np.round(h / 4) * 4, h), rd, qd, d


def bytes_of(v):
    z = (v << 1) ^ (v >> 31)
    return (z & 255).astype(np.uint8).tobytes() + (z >> 8).astype(np.uint8).tobytes()


def packed(h):
    """As decodeLand reads it (core/nature/land.ts): the half-size grid as each cell's difference from what its neighbours say, then what the full one adds; gzipped."""
    n = N // 2
    half = np.round(h.reshape(n, 2, n, 2).mean((1, 3)) / 0.5).astype(np.int32)
    diff = half.copy()
    diff[1:, 1:] = half[1:, 1:] - (half[1:, :-1] + half[:-1, 1:] - half[:-1, :-1])
    diff[0, 1:] = half[0, 1:] - half[0, :-1]
    diff[1:, 0] = half[1:, 0] - half[:-1, 0]
    g = np.clip((np.arange(N) + 0.5) / 2 - 0.5, 0, n - 1)
    y, x = np.meshgrid(g, g, indexing="ij")
    up = nd.map_coordinates(half * 0.5, [y, x], order=1, mode="nearest")
    e = np.pad(half, 1, mode="edge").astype(np.int64)
    rise = (e[1:-1, 2:] - e[1:-1, :-2]) ** 2 + (e[2:, 1:-1] - e[:-2, 1:-1]) ** 2
    steep = rise * 0.25 > (0.75 * 4 * CELL) ** 2
    step = np.where(np.kron(steep, np.ones((2, 2), bool)), 2, 1)
    rest = np.where(h < -12, 0, np.round((h - up) / step)).astype(np.int32)
    z = zlib.compressobj(9, zlib.DEFLATED, 31)
    off = np.abs(up + rest * step - h)[h > -10].max()
    return z.compress(bytes_of(diff) + bytes_of(rest)) + z.flush(), off


def encode(points, per_degree):
    out, was = "", (0, 0)
    for p in points:
        now = [int(np.floor(a * per_degree + 0.5)) for a in p]
        for a, b in zip(now, was):
            v = a - b
            v = ~(v << 1) if v < 0 else v << 1
            while v >= 0x20:
                out += chr((0x20 | (v & 0x1F)) + 63)
                v >>= 5
            out += chr(v + 63)
        was = now
    return out


def write_road(r):
    k = 1 / np.cos(np.radians(LAT))
    north = np.arcsinh(np.tan(np.radians(LAT)))
    # a point every 12 m, the last on the first
    pts = np.vstack([r[::2], r[0]])
    lat = np.degrees(np.arctan(np.sinh(north + pts[:, 1] * k / EARTH_M)))
    lon = LON + np.degrees(pts[:, 0] * k / EARTH_M)
    a, b = np.radians(lat), np.radians(lon)
    hav = np.sin(np.diff(a) / 2) ** 2 + np.cos(a[:-1]) * np.cos(a[1:]) * np.sin(np.diff(b) / 2) ** 2
    at = np.r_[0, np.cumsum(2 * 6371008.8 * np.arcsin(np.sqrt(hav)))]
    length = at[-1]
    m = np.minimum(np.arange(int(np.ceil(length / ELE_STEP)) + 1) * ELE_STEP, length)
    ele = np.round(np.interp(m, at, pts[:, 2]), 1)
    meta = {
        "id": "bristlefern-coast",
        "name": "Bristlefern Coast",
        "kind": "nature",
        "blurb": "Giant mossy trees and a horseshoe of falls, then sea cliffs with a dark castle on its own rock, an old city, and a road that goes in one gate of Fernhallow castle and out the other. Lap after lap.",
        "start": "The river road",
        "end": "The river road",
        "lengthM": int(round(length)),
        "gainM": int(round(np.clip(np.diff(ele), 0, None).sum())),
        "loop": True,
    }
    stones = [{"m": m, "name": n, "kind": k} for m, n, k in MILESTONES] + [{"m": int(round(length)), "name": "The end of the lap", "kind": "finish"}]
    line = encode(np.c_[lat, lon], 1e6)
    write = lambda f, v, **o: open(os.path.join(DATA, f), "w").write(json.dumps(v, ensure_ascii=False, **o))
    write("bristlefern-coast.json", {"v": 1, **meta, "line": line, "linePerDeg": int(1e6), "ele": {"stepM": ELE_STEP, "m": ele.tolist()}, "milestones": stones}, separators=(",", ":"))
    index = [j for j in json.load(open(os.path.join(DATA, "index.json"))) if j["id"] != meta["id"]]
    write("index.json", [*index, meta], indent=1)
    grade = np.abs(np.diff(ele)) / ELE_STEP * 100
    print(f"{length / 1000:.2f} km, {meta['gainM']} m up, top {ele.max():.0f} m, steepest {grade.max():.1f} %")


def write_river(v):
    # every 36 m, closer together over the falls
    fall = np.r_[0, -np.diff(v[:, 2])] > 0.5
    keep = [i for i in range(len(v)) if i % 6 == 0 or fall[max(0, i - 2) : i + 3].any() or i == len(v) - 1]
    rows = ",\n".join("  " + ", ".join(f"[{x:.1f}, {y:.1f}, {z:.1f}]" for x, y, z in v[keep][k : k + 6]) for k in range(0, len(keep), 6)).replace(".0]", "]").replace(".0,", ",")
    open(RIVER, "w").write(
        "// Written by scripts/nature/bristlefern.py; never by hand.\n\n/** The river from over the falls to the sea: east, north, and its water's height. */\n"
        f"export const RIVER: readonly (readonly [number, number, number])[] = [\n{rows},\n]\n"
    )
    print(len(keep), "river points")


if __name__ == "__main__":
    r = road()
    v = river(r)
    write_road(r)
    write_river(v)
    h, rd, qd, d = land(r, v)
    data, off = packed(h)
    open(LAND, "wb").write(data)
    print(f"{len(data) / 1e6:.2f} MB, top {h.max():.0f} m, off by {off:.2f} m at most")
    if len(sys.argv) > 1:
        from PIL import Image

        gy, gx = np.gradient(h, CELL)
        lit = np.clip((gx * 0.5 - gy * 0.5 + 0.7) / np.sqrt(1 + gx**2 + gy**2), 0, 1.2)
        im = np.where(h[..., None] < 0, [40, 110, 140], [90, 130, 80]) * (0.3 + 0.8 * lit[..., None])
        im[rd < 10], im[(qd < 9) & (d > 0)] = [255, 255, 255], [60, 160, 220]
        Image.fromarray(np.clip(im, 0, 255).astype("uint8")[::-1]).resize((1100, 1100)).save(sys.argv[1])
