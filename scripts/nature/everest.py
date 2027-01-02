"""Everest's country: its heights as they really are, its snow and rock, the ranges round it, and the way up and back.

What goes in (a folder, the first argument):
  Z.npy      heights, a cell every 10 m, UTM zone 45N, north-west first. Copernicus DEM GLO-30, its summits set to
             their surveyed heights and its ridges sharpened.
  al.npy     how bright the ground is, the same grid. Copernicus Sentinel-2, with the sunlight taken out.
  prof.json  the South Col route, a point every 10 m across the map: OpenStreetMap's line, its heights set to the
             published ones at the camps, the landmarks and the top.
What comes out:
  features/journeys/nature/everest.land       as decodeLand reads it, with the snow's picture after it
  features/journeys/nature/everest-far.land   the Himalayas round it, 300 km across
  journeys/data/everest.json, index.json      the route: to the top and back down, metres along the slope

  python3 scripts/nature/everest.py <folder> [road]

Credits: src/renderer/src/journeys/data/LICENSE.md.
"""
import io, json, os, sys, urllib.request, zlib
import numpy as np
import scipy.ndimage as nd

ROOT = os.path.join(os.path.dirname(__file__), "..", "..", "src", "renderer", "src")
DATA = os.path.join(ROOT, "journeys", "data")
NATURE = os.path.join(ROOT, "features", "journeys", "nature")
# the same as core/nature/countries.ts
LAT, LON = 28.0035, 86.892
BOX, N = 40_000, 4096
CELL = BOX / N
EARTH_M = 6378137
# the corner of the height grid
X0, Y0, GRID = 456_000, 3_118_000, 10
MASK = 1024
FAR_BOX, FAR_N, FAR_STEP = 300_000, 600, 8
TOP_M = 8848.86
ELE_STEP = 10


def utm(lat, lon):
    """WGS 84 to zone 45N (Krueger's series)."""
    f = 1 / 298.257223563
    n = f / (2 - f)
    A = EARTH_M / (1 + n) * (1 + n**2 / 4 + n**4 / 64)
    a = [n / 2 - 2 * n**2 / 3 + 5 * n**3 / 16, 13 * n**2 / 48 - 3 * n**3 / 5, 61 * n**3 / 240]
    p, l = np.radians(lat), np.radians(np.asarray(lon) - 87)
    k = 2 * np.sqrt(n) / (1 + n)
    t = np.sinh(np.arctanh(np.sin(p)) - k * np.arctanh(k * np.sin(p)))
    xi, eta = np.arctan2(t, np.cos(l)), np.arctanh(np.sin(l) / np.sqrt(1 + t**2))
    E = eta + sum(c * np.cos(2 * j * xi) * np.sinh(2 * j * eta) for j, c in enumerate(a, 1))
    M = xi + sum(c * np.sin(2 * j * xi) * np.cosh(2 * j * eta) for j, c in enumerate(a, 1))
    return 500_000 + 0.9996 * A * E, 0.9996 * A * M


K = 1 / np.cos(np.radians(LAT))
NORTH = np.arcsinh(np.tan(np.radians(LAT)))


def lat_lon(x, y):
    """As fromCountry in core/nature/countries.ts."""
    return np.degrees(np.arctan(np.sinh(NORTH + y * K / EARTH_M))), LON + np.degrees(x * K / EARTH_M)


def lat_lon_of(e, n):
    lat, lon = np.full(np.shape(e), LAT), np.full(np.shape(e), LON)
    for _ in range(6):
        a, b = utm(lat, lon)
        lat, lon = lat + (n - b) / 110_850, lon + (e - a) / (111_320 * np.cos(np.radians(LAT)))
    return lat, lon


def grid(src, box, n, order=1):
    s = (np.arange(n) + 0.5) * box / n - box / 2
    out = np.empty((n, n), np.float32)
    for k in range(0, n, 256):
        y, x = np.meshgrid(s[k : k + 256], s, indexing="ij")
        e, no = utm(*lat_lon(x, y))
        out[k : k + 256] = nd.map_coordinates(src, [(Y0 - no) / GRID - 0.5, (e - X0) / GRID - 0.5], order=order, mode="nearest", prefilter=False)
    return out


def bytes_of(v):
    z = (v << 1) ^ (v >> 31)
    return (z & 255).astype(np.uint8).tobytes() + (z >> 8).astype(np.uint8).tobytes()


def guessed(v):
    d = v.copy()
    d[1:, 1:] = v[1:, 1:] - (v[1:, :-1] + v[:-1, 1:] - v[:-1, :-1])
    d[0, 1:] = v[0, 1:] - v[0, :-1]
    d[1:, 0] = v[1:, 0] - v[:-1, 0]
    return d


def zipped(b):
    z = zlib.compressobj(9, zlib.DEFLATED, 31)
    return z.compress(b) + z.flush()


def packed(h, fine):
    """As decodeLand reads it. `fine` is where the full grid is kept: far from the way up the half one will do."""
    n = N // 2
    half = np.round(h.reshape(n, 2, n, 2).mean((1, 3)) / 0.5).astype(np.int32)
    g = np.clip((np.arange(N) + 0.5) / 2 - 0.5, 0, n - 1)
    y, x = np.meshgrid(g, g, indexing="ij")
    up = nd.map_coordinates(half * 0.5, [y, x], order=1, mode="nearest")
    e = np.pad(half, 1, mode="edge").astype(np.int64)
    rise = (e[1:-1, 2:] - e[1:-1, :-2]) ** 2 + (e[2:, 1:-1] - e[:-2, 1:-1]) ** 2
    steep = rise * 0.25 > (0.75 * 4 * CELL) ** 2
    step = np.where(np.kron(steep, np.ones((2, 2), bool)), 2, 1)
    rest = np.where(fine, np.round((h - up) / step), 0).astype(np.int32)
    return bytes_of(guessed(half)) + bytes_of(rest)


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


def climbing(z):
    """The nearest heights that only ever go up: the height won is the top's less Base Camp's, to the metre."""
    runs = []
    for v in z:
        runs.append([v, 1])
        while len(runs) > 1 and runs[-2][0] > runs[-1][0]:
            b, a = runs.pop(), runs.pop()
            runs.append([(a[0] * a[1] + b[0] * b[1]) / (a[1] + b[1]), a[1] + b[1]])
    return np.concatenate([np.full(c, v) for v, c in runs])


def route(folder):
    p = json.load(open(os.path.join(folder, "prof.json")))
    x, y = np.array(p["x"]), np.array(p["y"])
    z = climbing(np.array(p["z"], float))
    z[0], z[-1] = 5364, TOP_M
    flat = np.hypot(np.diff(x), np.diff(y))
    at = np.r_[0, np.cumsum(np.hypot(flat, np.diff(z)))]
    lat, lon = lat_lon_of(x, y)
    return lat, lon, z, at, [i for _, i in p["marks"]]


STONES = [
    (1, "Khumbu Icefall", "place"), (2, "Camp 1", "place"), (None, "Western Cwm", "place"), (3, "Camp 2", "place"), (None, "Lhotse Face", "place"), (4, "Camp 3", "place"),
    (5, "Yellow Band", "place"), (6, "Geneva Spur", "place"), (7, "South Col", "place"), (8, "The Balcony", "place"), (9, "South Summit", "place"), (10, "Hillary Step", "place"),
]
# how far along the slope these two start
BETWEEN = {"Western Cwm": 2800, "Lhotse Face": 7350}
# going down, what has a top and a foot is reached from the top: [name on the way down, how far along the way up that is]
DOWNS = [("Hillary Step", None), ("South Summit", None), ("The Balcony", None), ("South Col", None), ("Geneva Spur", 10420), ("Yellow Band", 9800), ("Camp 3", None), ("Western Cwm", 7350), ("Camp 2", None), ("Camp 1", None), ("Khumbu Icefall", 2640), ("Foot of the icefall", None)]


def write_road(folder):
    lat, lon, z, at, marks = route(folder)
    top = at[-1]
    there = np.r_[at, 2 * top - at[-2::-1]]
    half = int(np.ceil(top / ELE_STEP))
    step = top / half
    up = np.round(np.interp(np.arange(half + 1) * step, at, z), 2)
    ele = np.r_[up, up[-2::-1]]
    meta = {
        "id": "everest",
        "name": "Everest",
        "kind": "nature",
        "blurb": "On foot and roped in, from Base Camp up the Khumbu Icefall, the Western Cwm and the Lhotse Face to the top of the world, and all the way back down.",
        "start": "Base Camp",
        "end": "Base Camp",
        "lengthM": int(round(2 * top)),
        "gainM": int(round(z[-1] - z[0])),
        "summit": {"m": round(float(top), 2), "ele": TOP_M},
    }
    ups = [{"m": round(float(BETWEEN[n] if k is None else at[marks[k]]), 1), "name": n, "kind": kind} for k, n, kind in STONES]
    was = {s["name"]: s["m"] for s in ups}
    was["Foot of the icefall"] = was["Khumbu Icefall"]
    downs = [{"m": round(float(2 * top - (was[n] if m is None else m)), 2), "name": n, "kind": "place"} for n, m in DOWNS]
    stones = [*ups, {"m": round(float(top), 2), "name": "The summit", "kind": "summit"}, *downs, {"m": round(float(2 * top), 2), "name": "Base Camp", "kind": "finish"}]
    line = encode(np.c_[np.r_[lat, lat[-2::-1]], np.r_[lon, lon[-2::-1]]], 1e6)
    write = lambda f, v, **o: open(os.path.join(DATA, f), "w").write(json.dumps(v, ensure_ascii=False, **o))
    write(
        "everest.json",
        {"v": 1, **meta, "line": line, "linePerDeg": int(1e6), "alongM": [round(float(v), 1) for v in there], "ele": {"stepM": step, "m": ele.tolist()}, "milestones": stones},
        separators=(",", ":"),
    )
    index = [j for j in json.load(open(os.path.join(DATA, "index.json"))) if j["id"] != "everest"]
    write("index.json", [*index, meta], indent=1)
    print(f"{2 * top / 1000:.3f} km there and back, {meta['gainM']} m up, a height every {step:.4f} m")


def far():
    """The ranges round about, from the public elevation tiles, 500 m to a cell, heights in eights."""
    z = 8
    s = (np.arange(FAR_N) + 0.5) * FAR_BOX / FAR_N - FAR_BOX / 2
    y, x = np.meshgrid(s, s, indexing="ij")
    lat, lon = lat_lon(x, y)
    px = (lon + 180) / 360 * 256 * 2**z
    py = (1 - np.arcsinh(np.tan(np.radians(lat))) / np.pi) / 2 * 256 * 2**z
    a0, b0 = int(px.min() // 256), int(py.min() // 256)
    a1, b1 = int(px.max() // 256) + 1, int(py.max() // 256) + 1
    from PIL import Image

    big = np.zeros(((b1 - b0) * 256, (a1 - a0) * 256), np.float32)
    for a in range(a0, a1):
        for b in range(b0, b1):
            raw = urllib.request.urlopen(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{a}/{b}.png").read()
            t = np.asarray(Image.open(io.BytesIO(raw)).convert("RGB")).astype(np.float32)
            big[(b - b0) * 256 : (b - b0 + 1) * 256, (a - a0) * 256 : (a - a0 + 1) * 256] = t[..., 0] * 256 + t[..., 1] + t[..., 2] / 256 - 32768
    # the crests, not the mean: far off, a range is its skyline
    top = nd.maximum_filter(big, 2)
    h = nd.map_coordinates(top, [py - b0 * 256 - 0.5, px - a0 * 256 - 0.5], order=1)
    return np.round(h / FAR_STEP).astype(np.int32)


def meeting(h, road, j, i, d):
    """The ground brought to the published heights the way up is set to: the camps' stand some 60 m over the elevation data's."""
    a, b, c, e = max(0, j.min() - 420), j.max() + 420, max(0, i.min() - 420), i.max() + 420
    near = d[a:b, c:e]
    for wide, full, gone in ((45, 500, 3800), (14, 130, 900), (4, 25, 160), (1.5, 8, 45)):
        over, hits = np.zeros(near.shape), np.zeros(near.shape)
        np.add.at(over, (j - a, i - c), road - h[j, i])
        np.add.at(hits, (j - a, i - c), 1)
        w = nd.gaussian_filter(hits, wide, truncate=9)
        lift = np.where(w > 1e-12, nd.gaussian_filter(over, wide, truncate=9) / np.maximum(w, 1e-12), 0)
        k = np.clip((gone - near) / (gone - full), 0, 1)
        h[a:b, c:e] += lift * k * k * (3 - 2 * k)
    return np.minimum(h, TOP_M - 1)


if __name__ == "__main__":
    folder = sys.argv[1]
    write_road(folder)
    if "road" in sys.argv[2:]:
        sys.exit()
    Z = np.load(os.path.join(folder, "Z.npy"), mmap_mode="r")
    # nothing stands over the top: sharpening the ridges had left it a few metres of its own
    h = np.minimum(grid(np.asarray(Z, np.float32), BOX, N), TOP_M - 1)
    lat, lon, road, *_ = route(folder)
    y = (np.arcsinh(np.tan(np.radians(lat))) - NORTH) * EARTH_M / K
    x = np.radians(lon - LON) * EARTH_M / K
    j, i = np.floor((y + BOX / 2) / CELL).astype(int), np.floor((x + BOX / 2) / CELL).astype(int)
    off = np.ones((N, N), bool)
    off[j, i] = False
    d = nd.distance_transform_edt(off) * CELL
    h = meeting(h, road, j, i, d)
    al = np.load(os.path.join(folder, "al.npy"), mmap_mode="r")
    # snow is bright and has no colour of its own; rock is darker, and warmer
    bright = grid(nd.uniform_filter(np.asarray(al, np.float32).mean(0), 3), BOX, MASK)
    lo, hi = np.percentile(bright, [2, 97])
    mask = np.clip((bright - lo) / (hi - lo) * 31, 0, 31).round().astype(np.int32)
    whole = zipped(packed(h, d < 9000) + (guessed(mask) & 31).astype(np.uint8).tobytes())
    open(os.path.join(NATURE, "everest.land"), "wb").write(whole)
    ring = zipped(bytes_of(guessed(far())))
    open(os.path.join(NATURE, "everest-far.land"), "wb").write(ring)
    print(f"land {len(whole) / 1e6:.2f} MB, the ranges {len(ring) / 1e6:.2f} MB, heights {h.min():.0f} to {h.max():.0f} m")
