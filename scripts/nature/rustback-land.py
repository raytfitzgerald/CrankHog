"""Rustback Canyon's land: a high desert cut by a river, its side canyons and the road's own slot, all worked out here.

Writes, beside this route's code in the renderer:
  rustback-canyon.land   the heights, read back by src/core/nature/land.ts
  rustback-canyon.rock   where every rock wall stands (the foot of each cliff and butte, how high and how deep it is),
                         read back by src/core/nature/rustback/walls.ts, which builds the walls themselves

  node scripts/nature/rustback-road.mjs <work folder>
  python3 scripts/nature/rustback-land.py <work folder> [picture.png]

Needs numpy, scipy, contourpy (and Pillow for the picture); under three minutes and 13 GB. No outside data goes in.
The heights stay hidden behind each wall (HIDE_M), so the walls are what's seen near the road and the heights far off.
"""
import json
import os
import sys
import zlib
from multiprocessing import get_context

import contourpy
import numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree

WORK = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../src/renderer/src/features/journeys/nature/rustback-canyon")
BOX_M = 24_576
N = 2048
CELL_M = BOX_M / N
FINE = 3  # the walls are found on a grid this many times finer
STEP_HALF, STEP_GENTLE, STEP_STEEP, STEEP = 0.5, 1.0, 2.0, 0.75
HIDE_M = 13
LAP_KM = 40.0
MIDDLE = np.array([8, 5.7])
# how a wall is built: src/core/nature/rustback/rock.ts STYLES, in this order
TALL, SHEER, STEPS, SLOT, MESA, TOWER, DOMES = range(7)

road = np.array(json.load(open(os.path.join(WORK, "road.json"))), float)
river = np.array(json.load(open(os.path.join(WORK, "river.json"))), float)
KM = np.arange(len(road)) * LAP_KM / len(road)
SCALE = float(json.load(open(os.path.join(WORK, "scale.json"))))
place = lambda p: (np.asarray(p, float) - MIDDLE) * SCALE


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def curve(p, n=40):
    p = np.array(p, float)
    out = []
    for i in range(len(p) - 1):
        a, b, c, d = (p[min(max(i + k, 0), len(p) - 1)] for k in (-1, 0, 1, 2))
        for t in np.arange(n) / n:
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    return np.array(out + [p[-1]])


M = N * FINE
C = BOX_M / M
axis = ((np.arange(M) + 0.5) * C - BOX_M / 2).astype(np.float32)


def noise(size_m, seed, octaves=3):
    """About -1 to 1, on the fine grid."""
    out = np.zeros((M, M), np.float32)
    amp, total = 1.0, 0.0
    r = np.random.default_rng(seed)
    for _ in range(octaves):
        k = int(BOX_M / size_m) + 5
        g = r.random((k, k)).astype(np.float32) * 2 - 1
        w = axis / size_m + k / 2
        y, x = np.meshgrid(w, w, indexing="ij")
        out += amp * 1.5 * nd.map_coordinates(g, [y, x], order=2, mode="nearest")
        total += amp
        amp *= 0.5
        size_m /= 2.1
    return out / total


def near(line, exact_m):
    """How far each cell is from a line, and which of its points is nearest; exact within exact_m."""
    p = line[:, :2]
    ij = np.clip(((p + BOX_M / 2) / C).astype(int), 0, M - 1)
    off = np.ones((M, M), bool)
    off[ij[:, 1], ij[:, 0]] = False
    which = np.zeros((M, M), np.int32)
    which[ij[:, 1], ij[:, 0]] = np.arange(len(p))
    d, (iy, ix) = nd.distance_transform_edt(off, sampling=C, return_indices=True)
    d = d.astype(np.float32)
    at = which[iy, ix]
    del iy, ix
    y, x = np.nonzero(d < exact_m)
    a, b = cKDTree(p).query(np.stack([axis[x], axis[y]], 1), workers=-1)
    d[y, x] = a
    at[y, x] = b
    return d, at


def dense(line, step):
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(line[:, :2], axis=0).T))]
    q = np.arange(0, s[-1], step)
    return np.stack([np.interp(q, s, line[:, k]) for k in range(line.shape[1])], 1)


ring = np.vstack([road, road[:1]])
fine_road = dense(ring, 3)
fine_km = np.linspace(0, LAP_KM, len(fine_road), endpoint=False)
# the river falls all the way, a few metres under the road where they run together
rd, ri = cKDTree(road[:, :2]).query(river)
low = (KM[ri] < 13) & (rd < 700)
back = np.arange(len(river))[::-1]
level = np.where(low, road[ri, 2] - 7.5, np.nan)[::-1]
level = np.minimum.accumulate(np.where(np.isnan(level), np.inf, level)[::-1])[::-1]  # never over what's further up
first = np.nonzero(np.isfinite(level))[0]
s_up = back[::-1] * 20.0
level = np.interp(np.arange(len(level)), first, level[first])
last = np.nonzero(low[::-1])[0]
level[last[-1]:] = level[last[-1]] + np.arange(len(level) - last[-1]) * 20 * 0.0011
level[: last[0]] = level[last[0]] - np.arange(last[0], 0, -1) * 20 * 0.0011
level = nd.gaussian_filter1d(level, 12)
level = np.maximum.accumulate(level)
width = 13 + 4 * np.sin(np.arange(len(river)) * 0.031) + 2.5 * np.sin(np.arange(len(river)) * 0.083 + 1)
river3 = np.column_stack([river, level[::-1], width])
fine_river = dense(river3, 4)
top_pts = dense(road[(KM > 18.6) & (KM < 35.2)], 6)
# the side canyons: their lines on the map, how wide, how fast they climb
SIDE = [
    ([(4.6, 5.6), (3.6, 6.4), (2.6, 6.7), (1.5, 7.6)], 60, 0.05), ([(6.2, 8.3), (5.2, 8.9), (4.6, 9.9), (3.6, 10.8)], 55, 0.05), ([(2.7, 3.7), (1.6, 4.3), (0.8, 5.2), (-0.3, 5.4)], 70, 0.045),
    ([(11.4, 9.2), (10.9, 8.6), (10.95, 8.1)], 32, 0.16), ([(14.6, 9.3), (15, 8.4), (15.9, 7.7)], 45, 0.07), ([(5.0, 5.2), (6.2, 4.9), (7.1, 5.3)], 40, 0.09), ([(8.6, 8.9), (9.0, 9.9), (8.6, 11.6)], 50, 0.06),
    ([(3.2, 3.6), (4.2, 3.3), (5.4, 3.7)], 38, 0.1), ([(4.3, 4.5), (4.9, 4.0), (5.9, 4.1)], 30, 0.13), ([(6.75, 7.9), (7.4, 7.5), (7.9, 6.6)], 24, 0.14), ([(12.9, 9.5), (13.5, 9.1), (13.9, 8.9)], 30, 0.15), ([(5.9, 6.6), (6.9, 6.2), (7.6, 6.3)], 22, 0.15),
]
side_lines = [dense(place(curve(pts)), 5) for pts, _, _ in SIDE]


def job(what):
    return globals()[what[0]](*what[1:])


# the slow parts, each over the whole grid and none needing another: worked out side by side
with get_context("fork").Pool(4) as pool:
    (dr, ir), (dv, iv), (dt, it), n_big, n_mid, n_small, n_wide, *side_near = pool.map(
        job,
        [("near", fine_road, 160), ("near", fine_river, 60), ("near", top_pts, 0), ("noise", 620, 1), ("noise", 190, 2), ("noise", 58, 3, 2), ("noise", 2300, 7, 2)]
        + [("near", line, 40) for line in side_lines],
        chunksize=1,
    )
km = fine_km[ir].astype(np.float32)
roadz = fine_road[ir, 2].astype(np.float32)
riverz = fine_river[iv, 2].astype(np.float32)

wobble = 0.95 * n_big + 0.6 * n_mid + 0.18 * n_small

# how far the canyon's floor goes to each side of the road, m, and how much that varies
K = [0, 1.5, 4, 5.4, 7, 8.6, 9.6, 10, 10.4, 11.5, 13.0, 13.45, 17.0, 17.4, 18.2, 19, 34.5, 35.6, 36.6, 38, 39.2, 40]
W = [150, 130, 105, 70, 62, 60, 40, 34, 40, 55, 34, 5.4, 5.4, 26, 45, 50, 50, 42, 30, 42, 95, 150]
A = [120, 110, 95, 55, 30, 50, 30, 16, 30, 48, 20, 0.6, 0.6, 14, 30, 30, 30, 26, 18, 30, 80, 120]
w_road = np.interp(km, K, W).astype(np.float32)
a_road = np.interp(km, K, A).astype(np.float32)
in_slot = smooth(13.2, 13.5, km) * (1 - smooth(16.95, 17.3, km))
# the slot swells into rooms and pinches again
rooms = np.interp(km, [13.45, 13.9, 14.05, 14.2, 15.1, 15.3, 15.5, 16.2, 16.32, 16.45], [0, 0, 13, 0, 0, 17, 0, 0, 10, 0]).astype(np.float32)
swell = in_slot * (rooms + 1.7 * np.maximum(0, np.sin(km * 2 * np.pi / 0.107)) + 1.2 * np.sin(km * 2 * np.pi / 0.043 + 1))
up_top = (km > 18.9) & (km < 34.7)
s_road = np.where(up_top, 1e4, dr - w_road - swell + a_road * wobble)
# however far the walls wander, they never close over the road: a gap in the rock, as wide as a road's cutting
s_road = np.where(up_top, s_road, np.minimum(s_road, dr - np.minimum(0.7 * w_road, 25 + 8 * n_small)))
# the alcove: scooped out of the wall on the road's right
i10 = int(np.argmin(abs(KM - 10.0)))
hx, hy = road[i10 + 2, :2] - road[i10 - 2, :2]
hx, hy = np.array([hx, hy]) / np.hypot(hx, hy)
X, Y = np.meshgrid(axis, axis)
ax = (X - road[i10, 0]) * hx + (Y - road[i10, 1]) * hy
rx = (X - road[i10, 0]) * hy - (Y - road[i10, 1]) * hx  # to the right
alcove = np.exp(-((ax / 62) ** 4)) * (rx > -5)
s_road = s_road * (1 - alcove) + (dr - 15 - 3 * n_small) * alcove
# the river's floor: wide by the road, down to the water under the rim
rim = np.exp(-(((ir / len(fine_road) * LAP_KM) - 20) / 1.6) ** 2) * (dr < 1500)
s_river = dv - 58 + 45 * wobble * (1 - 0.7 * rim) + 14 * rim
s_side = np.full((M, M), 1e4, np.float32)
sidez = np.zeros((M, M), np.float32)
for k, (pts, w, climb) in enumerate(SIDE):
    line = side_lines[k]
    d, at = side_near[k]
    side_near[k] = None
    t = at / len(line)
    s = d - w * (1 - 0.8 * t) + w * 0.55 * wobble * (1 - 0.5 * t)
    end = np.hypot(X - line[-1, 0], Y - line[-1, 1])
    s = np.where(at >= len(line) - 2, end + 4, s)
    j = np.argmin(np.hypot(river3[:, 0] - line[0, 0], river3[:, 1] - line[0, 1]))
    r0 = np.argmin(np.hypot(road[:, 0] - line[0, 0], road[:, 1] - line[0, 1]))
    mouth = max(river3[j, 2] + 3, road[r0, 2] if KM[r0] < 13 else 0)
    z = mouth + at * 5 * climb * (0.5 + t)
    better = s < s_side
    s_side = np.where(better, s, s_side)
    sidez = np.where(better, z, sidez).astype(np.float32)
    del d, at
S = np.minimum(np.minimum(s_road, s_river), s_side)
# nothing but the road's own walls in the slot, and it's never blocked
guard = smooth(140, 60, dr) * smooth(12.9, 13.3, km) * (1 - smooth(17.1, 17.6, km))
S = np.where(guard > 0.5, s_road, S)

# rock under the road along the rim, and the canyon's lip a little way off it: only once the road is up level with the
# top, or the plateau would close over it on the climb
rim_road = smooth(18.5, 18.75, km) * (1 - smooth(20.2, 20.8, km))
S = np.where(rim_road > 0, np.maximum(S, (52 + 9 * n_small - dr) - 60 * (1 - rim_road)), S)

# the fins the arch springs from
i7 = int(np.argmin(abs(KM - 7.0)))
h7 = road[i7 + 3, :2] - road[i7 - 3, :2]
h7 = h7 / np.hypot(*h7)
af = (X - road[i7, 0]) * h7[0] + (Y - road[i7, 1]) * h7[1]
cf = (X - road[i7, 0]) * h7[1] - (Y - road[i7, 1]) * h7[0]
fin = np.minimum(np.minimum(17 + 5 * n_small + np.abs(cf) * 0.05 - np.abs(af + 6 * n_mid), np.abs(cf) - 27), 175 + 20 * n_mid - np.abs(cf))
S = np.maximum(S, np.where(np.abs(cf) < 230, fin, -1e4))
finish = (np.abs(af) < 60) & (np.abs(cf) < 215)

# the plateau: the road's own height near it, rising and falling away from it
tz = top_pts[it, 2]
base = 1492 + 34 * n_big + 13 * n_mid + 26 * n_wide
mix = np.exp(-((dt / 620) ** 2))
P = tz * mix + base * (1 - mix) + 3.5 * n_small * smooth(20, 120, dr)
# between the road and the lip the ground falls away, so the river can be seen
over = smooth(18.1, 18.6, km) * (1 - smooth(20.4, 21.2, km)) * smooth(900, 420, dr) * smooth(700, 380, dv)
P = np.where(over > 0, P * (1 - over) + np.minimum(P, roadz - 1 - 0.09 * np.maximum(0, dr - 12)) * over, P)
gap = smooth(34.6, 36.4, km) * np.exp(-((dr / 500) ** 2)) * (km < 40)
P = P - 30 * gap
# far mesas, on the horizon only
far = np.random.default_rng(5)
for _ in range(34):
    a = far.random() * 2 * np.pi
    q = 6200 + far.random() * 5600
    cx, cy = 800 + q * np.cos(a), -500 + q * np.sin(a)
    if cKDTree(road[:, :2]).query([cx, cy])[0] < 3300:
        continue
    r1, r2, turn, up = 500 + far.random() * 1100, 260 + far.random() * 420, far.random() * 3.1, 90 + far.random() * 170
    u = (X - cx) * np.cos(turn) + (Y - cy) * np.sin(turn)
    v = -(X - cx) * np.sin(turn) + (Y - cy) * np.cos(turn)
    d = (1 - np.hypot(u / r1, v / r2)) * r2 + 90 * wobble
    lift = up * (0.42 * smooth(-160, 10, d) + 0.58 * smooth(10, 50, d))
    P = np.where(lift > 0, np.maximum(P, base + lift), P)

# the floor: the road's height by the road, the river's by the river, a side canyon's in one
wr, wv, ws = 1 / (np.maximum(dr - 8, 1) ** 2 + 30), 1 / (np.maximum(dv - 16, 1) ** 2 + 30), 1 / (np.maximum(s_side + 90, 4) ** 2 + 30)
# up on top it's no floor of a canyon beside the road; where the climb ends the ground stays level with it all the same
wr = np.where(up_top & ((np.minimum(s_river, s_side) < 25) | ((km > 19.6) & (km < 34.2))), 1e-12, wr)
F = (wr * roadz + wv * (riverz + 2.6 + np.minimum(6, np.maximum(0, dv - 18) * 0.03)) + ws * sidez) / (wr + wv + ws)
del wr, wv, ws


def lines_of(field):
    gen = contourpy.contour_generator(z=field, line_type="Separate", chunk_size=0)
    return [np.stack([(q[:, 0] + 0.5) * C - BOX_M / 2, (q[:, 1] + 0.5) * C - BOX_M / 2], 1) for q in gen.lines(0.0)]


def look(grid, p):
    q = (p + BOX_M / 2) / C - 0.5
    return nd.map_coordinates(grid, [q[:, 1], q[:, 0]], order=1, mode="nearest")


walls = []
deep_in = []
rim_tree = cKDTree(fine_road[(fine_km > 18.6) & (fine_km < 34.8), :2])
rim_z = fine_road[(fine_km > 18.6) & (fine_km < 34.8), 2]
road_tree = cKDTree(fine_road[:, :2])


def add(field, foot, top_at, style_of, reach_m, step, min_len, room_tall=3.0, alcove_at=None, cap=None):
    """Follow the field's edge and note, every few metres, the wall standing on it: solid is on the left."""
    inside = nd.distance_transform_edt(field > 0, sampling=C).astype(np.float32)
    deep_in.append(inside)
    for q in lines_of(field):
        closed = np.hypot(*(q[0] - q[-1])) < 1
        length = np.hypot(*np.diff(q, axis=0).T).sum()
        if length < min_len:
            continue
        q = dense(q, 1.5)
        q = np.stack([nd.gaussian_filter1d(q[:, k], 2.2, mode="wrap" if closed else "nearest") for k in (0, 1)], 1)
        off = road_tree.query(q)[0]
        fine = np.where((off < 40) & (step > 6), 6.0, step)
        s = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]
        want = np.cumsum(np.gradient(s) / fine)
        count = max(8, int(round(want[-1])))
        i = np.interp(np.linspace(0, want[-1], count, endpoint=not closed), want, np.arange(len(q)))
        p = np.stack([np.interp(i, np.arange(len(q)), q[:, k]) for k in (0, 1)], 1)
        soft = np.stack([nd.gaussian_filter1d(p[:, k], 1.5, mode="wrap" if closed else "nearest") for k in (0, 1)], 1)
        t = (np.roll(soft, -1, 0) - np.roll(soft, 1, 0)) if closed else np.gradient(soft, axis=0)
        t /= np.maximum(1e-6, np.hypot(*t.T))[:, None]
        nrm = np.stack([-t[:, 1], t[:, 0]], 1)
        if np.mean(look(field, p + nrm * 5)) < np.mean(look(field, p - nrm * 5)):
            p, nrm = p[::-1], nrm[::-1]
        # how much rock there is behind
        room = np.zeros(len(p))
        open_ = np.ones(len(p), bool)
        for m in np.arange(4, 260, 4.0):
            e = look(inside, p + nrm * m)
            open_ &= e > 0.62 * m
            room = np.where(open_, np.maximum(room, e), room)
        mode = "wrap" if closed else "nearest"
        room = nd.gaussian_filter1d(nd.minimum_filter1d(room, 3, mode=mode), 1.6, mode=mode)
        style = style_of(p)
        f = nd.gaussian_filter1d(look(foot, p), 2, mode=mode)
        full = look(top_at, p + nrm * np.minimum(room * 0.9, 90)[:, None])
        tall = np.minimum(full - f, room * room_tall + 6)
        if cap is not None:
            c, held = cap(p)
            tall = np.where(held, c, tall)
        run = np.minimum(room * 0.93, tall * np.array([0.46, 0.27, 0.6, 0.13, 0.42, 0.24, 0.55])[style] + 6)
        # a cliff under the rim is all below the road before it gets there
        rim_off, rim_at = rim_tree.query(p)
        run = np.minimum(run, np.maximum(8, rim_off - 17))
        tall = nd.gaussian_filter1d(tall, 1.6, mode=mode)
        tall = np.minimum(tall, rim_z[rim_at] - 2.5 + 0.12 * np.maximum(0, rim_off - 190) - f)
        run = nd.gaussian_filter1d(run, 1.2, mode=mode)
        alc = np.zeros(len(p)) if alcove_at is None else look(alcove_at, p)
        ok = (tall > 7) & (road_tree.query(p)[0] < reach_m)
        ok = nd.binary_dilation(ok, iterations=2)
        if ok.all():
            walls.append((p, f, f + tall, run, alc, style, closed))
            continue
        if closed:
            k = int(np.argmin(ok))
            p, f, tall, run, alc, style, ok = (np.roll(v, -k, 0) for v in (p, f, tall, run, alc, style, ok))
        edge = np.flatnonzero(np.diff(np.r_[0, ok.astype(int), 0]))
        for a, b in edge.reshape(-1, 2):
            if b - a > 7:
                walls.append((p[a:b], f[a:b], (f + tall)[a:b], run[a:b], alc[a:b], style[a:b], False))


def km_of(p):
    d, i = road_tree.query(p)
    return fine_km[i], d


def canyon_style(p):
    k, d = km_of(p)
    pick = look(n_big, p) + 0.5 * look(n_mid, p)
    s = np.where(pick > 0.42, STEPS, np.where(pick > 0.08, TALL, np.where(pick > -0.38, SHEER, DOMES)))
    s = np.where((k > 13.3) & (k < 17.3) & (d < 45), SLOT, s)
    return np.where(abs(k - 10) < 0.09, SHEER, s).astype(int)


def fin_top(p):
    a = (p - road[i7, :2]) @ h7
    c = np.abs((p - road[i7, :2]) @ np.array([h7[1], -h7[0]]))
    return 92 - 0.16 * np.maximum(0, c - 60) + 9 * np.sin(c * 0.07), (np.abs(a) < 45) & (c < 190)


add(S, F, P, canyon_style, 2300, 11.0, 90, alcove_at=(alcove * (S > -40)).astype(np.float32), cap=fin_top)
canyon = len(walls)

# the buttes: a skirt and a stepped foot, and what's left of the high ground standing on it
ground = np.where(S > 0, P, F)
BUTTES = [
    # map x, y, half length, half width, turn, how high; and what stands on it: along, across, length, width, height
    (12.75, 5.75, 0.46, 0.26, 0.4, 62, [(-0.17, 0.0, 0.2, 0.13, 150), (0.2, 0.03, 0.12, 0.1, 118)]),
    (11.55, 5.0, 0.24, 0.17, 1.0, 44, [(0.02, 0, 0.13, 0.09, 165)]),
    (13.15, 6.95, 0.2, 0.15, 0.0, 38, [(-0.03, 0.0, 0.055, 0.045, 128), (0.075, 0.02, 0.04, 0.036, 92)]),
    (15.5, 5.7, 0.52, 0.3, -0.5, 70, [(-0.1, 0, 0.36, 0.2, 145)]),
    (15.3, 3.8, 0.28, 0.24, 0.3, 58, [(0, 0, 0.16, 0.12, 172)]),
    (12.0, 1.5, 0.58, 0.28, 0.1, 66, [(-0.25, 0, 0.2, 0.15, 128), (0.12, 0.02, 0.13, 0.12, 160), (0.36, -0.02, 0.06, 0.055, 110)]),
    (14.3, 2.2, 0.34, 0.22, -0.3, 52, [(0.03, 0, 0.21, 0.12, 120)]),
    (10.9, 4.15, 0.2, 0.14, 0.5, 40, [(0, 0, 0.05, 0.045, 142), (-0.09, 0.02, 0.035, 0.03, 74)]),
    (8.1, 3.6, 0.62, 0.32, 0.35, 72, [(-0.2, 0, 0.32, 0.19, 138), (0.33, 0.03, 0.12, 0.1, 104)]),
    (9.7, 4.75, 0.2, 0.15, 0.0, 40, [(0, 0, 0.1, 0.08, 150)]),
    (15.4, 1.2, 0.42, 0.26, 0.6, 62, [(0, 0, 0.28, 0.15, 170)]),
    (13.35, 4.75, 0.14, 0.11, 0.8, 30, [(0, 0, 0.034, 0.03, 96)]),
    (12.3, 3.95, 0.27, 0.18, -0.6, 48, [(0.05, 0, 0.12, 0.085, 172), (-0.14, 0.01, 0.05, 0.045, 126)]),
    (11.35, 2.1, 0.17, 0.13, 0.2, 34, [(0, 0, 0.07, 0.06, 118)]),
    (6.6, 2.9, 0.42, 0.24, -0.2, 58, [(0.05, 0, 0.26, 0.14, 112)]),
    (13.4, 7.35, 0.16, 0.12, 1.2, 28, [(0, 0, 0.09, 0.06, 78)]),
    (13.6, 9.3, 0.3, 0.16, 0.5, 50, [(0.02, 0, 0.17, 0.09, 120)]),
    (11.9, 10.3, 0.4, 0.22, -0.2, 64, [(-0.08, 0, 0.2, 0.13, 150), (0.22, 0.02, 0.08, 0.07, 112)]),
    (15.7, 7.9, 0.34, 0.2, 0.9, 56, [(0, 0, 0.2, 0.1, 138)]),
    (10.6, 5.75, 0.26, 0.17, 0.3, 44, [(0.08, 0, 0.09, 0.07, 132), (-0.12, 0, 0.05, 0.045, 96)]),
    (10.1, 1.35, 0.17, 0.13, -0.4, 36, [(0, 0, 0.055, 0.05, 124)]),
    (7.4, 0.35, 0.3, 0.2, 0.2, 48, [(-0.05, 0, 0.12, 0.1, 118), (0.15, 0, 0.045, 0.04, 88)]),
    (4.6, 0.2, 0.5, 0.26, 0.2, 60, [(0, 0, 0.33, 0.16, 130)]),
    (13.12, 3.05, 0.25, 0.17, 0.7, 52, [(-0.04, 0, 0.13, 0.09, 188), (0.13, 0.02, 0.035, 0.03, 150)]),
    (13.72, 5.88, 0.2, 0.15, 0.2, 42, [(0.03, 0, 0.1, 0.07, 164), (-0.1, 0, 0.032, 0.03, 118)]),
    (9.45, 2.78, 0.24, 0.16, -0.3, 46, [(-0.05, 0, 0.09, 0.075, 156), (0.09, 0.01, 0.055, 0.05, 112)]),
]


def window(cx, cy, reach):
    """The part of the grid within reach of a place."""
    i, j = (np.clip(((c - reach + BOX_M / 2) / C, (c + reach + BOX_M / 2) / C), 0, M).astype(int) for c in (cx, cy))
    return slice(*j), slice(*i)


def blob(at, cx, cy, a, b, turn, rough, seed):
    u = (X[at] - cx) * np.cos(turn) + (Y[at] - cy) * np.sin(turn)
    v = -(X[at] - cx) * np.sin(turn) + (Y[at] - cy) * np.cos(turn)
    rows, cols = np.arange(M)[at[0]], np.arange(M)[at[1]]
    box = np.hypot(np.maximum(np.abs(u) - a + b, 0), v) - b
    return -(box + rough * (0.75 * n_mid[(rows - seed * 91) % M][:, cols] + 0.5 * n_small[rows][:, (cols - seed * 57) % M]))


low_field = np.full((M, M), -1e4, np.float32)
low_top = np.zeros((M, M), np.float32)
high_field = np.full((M, M), -1e4, np.float32)
high_top = np.zeros((M, M), np.float32)
for k, (x, y, a, b, turn, up, stands) in enumerate(BUTTES):
    cx, cy = place((x, y))
    a, b = a * SCALE, b * SCALE
    at = window(cx, cy, 1.3 * a + b + 250)
    f = np.minimum(blob(at, cx, cy, a, b, turn, 0.2 * b, k + 1), dr[at] - 80)
    on = (f > 0) & (S[at] > 0)
    z0 = float(np.median(P[at][on])) if on.any() else 1490.0
    low_top[at] = np.where(f > low_field[at], z0 + up, low_top[at])
    low_field[at] = np.maximum(low_field[at], f)
    for m, (u, v, a2, b2, tall) in enumerate(stands):
        ox = cx + (u * np.cos(turn) - v * np.sin(turn)) * SCALE
        oy = cy + (u * np.sin(turn) + v * np.cos(turn)) * SCALE
        g = blob(at, ox, oy, a2 * SCALE, b2 * SCALE, turn + 0.25 * (m - 0.5), 0.22 * b2 * SCALE, k * 3 + m + 2)
        g = np.minimum(g, f - 0.3 * up)
        high_top[at] = np.where(g > high_field[at], z0 + up + tall, high_top[at])
        high_field[at] = np.maximum(high_field[at], g)
low_field = np.minimum(low_field, S - 25)
high_field = np.minimum(high_field, low_field - 8)
add(low_field, ground, low_top, lambda p: np.full(len(p), MESA), 6000, 13.0, 120, 1.2)
bench = np.where(low_field > 0, low_top - 3, ground)
add(high_field, bench, high_top, lambda p: np.full(len(p), TOWER), 6000, 8.0, 60, 6.0)
print("walls", canyon, "canyon", len(walls) - canyon, "butte", sum(len(w[0]) for w in walls), "points")

# ---- the heights, hidden behind the walls
STAIR_T = [0, 0.3, 0.36, 0.62, 0.68, 1.0]
STAIR_H = [0, 0.08, 0.42, 0.5, 0.86, 1.0]


def rise(h, field, foot, top, group, blend):
    e = deep_in.pop(0)  # as `add` worked it out
    pts = np.vstack([w[0] for w in group])
    info = np.column_stack([np.concatenate([w[k] for w in group]) for k in (1, 2, 3)])
    y, x = np.nonzero((field > 0) & (e < 330))
    d, i = cKDTree(pts).query(np.stack([axis[x], axis[y]], 1), workers=-1)
    f, t, run = info[i].T
    ex = e[y, x]
    known = d < ex + 40
    t = np.where(known, t, top[y, x])
    f = np.where(known, f, foot[y, x])
    run = np.where(known, run, np.maximum(30, 0.4 * (t - f)))
    part = np.interp((ex - HIDE_M) / np.maximum(run, 5), STAIR_T, STAIR_H)
    z = f + (t - 1.0 - f) * part
    z = np.where(ex > run + HIDE_M, t - 1.0 + (top[y, x] - t + 1.0) * smooth(0, blend, ex - run - HIDE_M), z)
    h[field > 0] = top[field > 0]
    h[y, x] = z
    return h


h = F.copy()
h = rise(h, S, F, P, walls[:canyon], 90)
lows = [w for w in walls[canyon:] if w[5][0] == MESA]
highs = [w for w in walls[canyon:] if w[5][0] == TOWER]
h = rise(h, low_field, ground, low_top, lows, 30)
h = rise(h, high_field, bench, high_top, highs, 20)
# the river's bed
h = np.where(dv < 40, np.minimum(h, riverz - 1.6 + 4.2 * smooth(12, 30, dv)), h)
np.save(os.path.join(WORK, "h.npy"), h[::4, ::4])
np.save(os.path.join(WORK, "P.npy"), P[::4, ::4])
np.save(os.path.join(WORK, "S.npy"), S[::4, ::4])
h = h.reshape(N, FINE, N, FINE).mean((1, 3)).astype(np.float64)


def bytes_of(v):
    z = (v << 1) ^ (v >> 31)
    return (z & 255).astype(np.uint8).tobytes() + (z >> 8).astype(np.uint8).tobytes()


def zipped(b):
    z = zlib.compressobj(9, zlib.DEFLATED, 31)
    return z.compress(b) + z.flush()


def packed(h):
    """As tuskhorn-land.py's: the half-size grid as differences, then what the full one adds; gzipped."""
    n = N // 2
    half = np.round(h.reshape(n, 2, n, 2).mean((1, 3)) / STEP_HALF).astype(np.int32)
    d = half.copy()
    d[1:, 1:] = half[1:, 1:] - (half[1:, :-1] + half[:-1, 1:] - half[:-1, :-1])
    d[0, 1:] = half[0, 1:] - half[0, :-1]
    d[1:, 0] = half[1:, 0] - half[:-1, 0]
    g = np.clip((np.arange(N) + 0.5) / 2 - 0.5, 0, n - 1)
    y, x = np.meshgrid(g, g, indexing="ij")
    up = nd.map_coordinates(half * STEP_HALF, [y, x], order=1, mode="nearest")
    e = np.pad(half, 1, mode="edge").astype(np.int64)
    r = (e[1:-1, 2:] - e[1:-1, :-2]) ** 2 + (e[2:, 1:-1] - e[:-2, 1:-1]) ** 2
    steep = r * STEP_HALF**2 > (STEEP * 4 * CELL_M) ** 2
    step = np.where(np.kron(steep, np.ones((2, 2), bool)), STEP_STEEP, STEP_GENTLE)
    return zipped(bytes_of(d) + bytes_of(np.round((h - up) / step).astype(np.int32)))


land = packed(h)
open(OUT + ".land", "wb").write(land)

# ---- the walls' file: how many, each one's count and whether it closes, then planes of 16-bit numbers as differences
head = [len(walls), len(river3)]
for w in walls:
    head += [len(w[0]), int(w[6])]
planes = []
for get in (
    lambda w: w[0][:, 0] * 4, lambda w: w[0][:, 1] * 4, lambda w: (w[1] - 1000) * 10, lambda w: (w[2] - 1000) * 10, lambda w: w[3] * 10, lambda w: w[4] * 200, lambda w: w[5],
):
    for w in walls:
        v = np.round(get(w)).astype(np.int64)
        planes.append(np.diff(v, prepend=0))
for col in (river3[:, 0] * 2, river3[:, 1] * 2, (river3[:, 2] - 1000) * 20, river3[:, 3] * 10):
    planes.append(np.diff(np.round(col).astype(np.int64), prepend=0))
flat = np.concatenate(planes)
assert np.abs(flat).max() < 2**17, "a number too large for the walls' file"
arch = [road[i7, 0], road[i7, 1], road[i7, 2], h7[0], h7[1]]
rock = zipped(np.array(head, "<i4").tobytes() + np.array(arch, "<f4").tobytes() + flat.astype("<i4").tobytes())
open(OUT + ".rock", "wb").write(rock)
print(f"land {len(land) / 1e6:.2f} MB, rock {len(rock) / 1e3:.0f} kB, heights {h.min():.0f} to {h.max():.0f} m")
json.dump({"walls": len(walls), "styles": [int(w[5][0]) for w in walls]}, open(os.path.join(WORK, "walls.json"), "w"))

if len(sys.argv) > 2:
    from PIL import Image, ImageDraw

    gy, gx = np.gradient(h, CELL_M)
    lit = np.clip(0.55 + 0.5 * (-gx + gy) / np.sqrt(1 + gx**2 + gy**2), 0, 1)
    v = np.clip((h - 1200) / 550, 0, 1)
    img = Image.fromarray((np.stack([lit * (120 + 130 * v), lit * (70 + 110 * v), lit * (50 + 80 * v)], -1)[::-1]).clip(0, 255).astype(np.uint8)).resize((2048, 2048))
    d = ImageDraw.Draw(img)
    at = lambda p: [(float((a + BOX_M / 2) / CELL_M), float(N - (b + BOX_M / 2) / CELL_M)) for a, b in p[:, :2]]
    for w in walls:
        d.line(at(w[0]), fill=[(255, 255, 0), (0, 255, 0), (0, 255, 255), (255, 0, 255), (255, 160, 0), (255, 255, 255), (120, 160, 255)][int(w[5][0])], width=1)
    d.line(at(river), fill=(60, 120, 255), width=3)
    d.line(at(ring), fill=(255, 255, 255), width=2)
    img.save(sys.argv[2])
