// Cindermaw Island's shape, worked out rather than drawn: a cone with a crater
// open to the east, a coast with bays, old lava down one side and jungle down
// the other. scripts/nature/cindermaw.mjs lays the road over it and wears it
// down into the land file; the app asks it for what's too fine for that file
// (the cliff with the falls, the lava's crust) and for what covers the ground.
//
// It imports nothing, so the script can read it as it is. None of it changes
// once shipped: the road is on it, and riders' places are on the road.

export const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v))
export const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const mix = (a: number, b: number, t: number): number => a + (b - a) * t

/** 0 to 1, always the same for the same pair. */
export function dice(i: number, j: number): number {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h = Math.imul(h ^ (h >>> 16), 2246822519)
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296
}

/** Smooth noise, 0 to 1, one wave to a unit. */
export function wave(x: number, y: number): number {
  const i = Math.floor(x)
  const j = Math.floor(y)
  let u = x - i
  let v = y - j
  u = u * u * u * (u * (u * 6 - 15) + 10)
  v = v * v * v * (v * (v * 6 - 15) + 10)
  const a = dice(i, j)
  const b = dice(i + 1, j)
  const c = dice(i, j + 1)
  const d = dice(i + 1, j + 1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}

/** `octaves` of it, each half the size and strength. */
export function rough(x: number, y: number, octaves = 5): number {
  let sum = 0
  let a = 0.5
  let all = 0
  for (let i = 0; i < octaves; i++) {
    sum += a * wave(x + i * 17.3, y - i * 9.1)
    all += a
    a *= 0.5
    x *= 2.03
    y *= 2.03
  }
  return sum / all
}

const RAD = Math.PI / 180
/** Where the cone stands, country metres. */
export const CONE = { x: 0, y: 300 }
/** The crater: how wide, its floor, and the lava lake in it. */
export const RIM_M = 590
export const FLOOR_Z = 700
export const LAVA_LAKE = { x: CONE.x, y: CONE.y, z: 694, r: 232 }
/** The green lake in a side crater. */
export const EYE = { x: -2050, y: 1900, r: 250 }
/** The falls: which way from the cone, degrees, and how far; their pool's height, and the lip's over it. */
export const FALLS = { deg: 260, r: 2940, z: 120, dropM: 76 }
/** The breach the lava river leaves by. */
const BREACH_DEG = 103

/** From one compass bearing to another, -180 to 180. */
export function turn(a: number, b: number): number {
  let d = (a - b) % 360
  if (d > 180) d -= 360
  if (d < -180) d += 360
  return d
}
export const bump = (t: number, at: number, wide: number): number => Math.exp(-((turn(t, at) / wide) ** 2))

/** How far from the cone a place is, and its bearing in degrees. */
export function polar(x: number, y: number): [number, number] {
  const dx = x - CONE.x
  const dy = y - CONE.y
  return [Math.hypot(dx, dy), (Math.atan2(dx, dy) / RAD + 360) % 360]
}
export const place = (deg: number, r: number): [number, number] => [CONE.x + Math.sin(deg * RAD) * r, CONE.y + Math.cos(deg * RAD) * r]

/** How far out the water's edge is that way. */
export function coast(deg: number): number {
  const a = deg * RAD
  const ragged = 260 * (rough(Math.cos(a) * 2.2 + 9, Math.sin(a) * 2.2 + 3) - 0.5) * 2 + 170 * (rough(Math.cos(a) * 9 + 2, Math.sin(a) * 9) - 0.5) * 2
  const bays = -900 * bump(deg, 181, 13) + 420 * bump(deg, 160, 8) + 380 * bump(deg, 206, 8) + 350 * bump(deg, 97, 12)
  return 4750 + 330 * Math.sin(2 * a + 0.6) + 210 * Math.sin(3 * a + 2.1) + ragged + bays
}

const crest = (deg: number): number =>
  990 + 120 * Math.cos((deg - 215) * RAD) - 140 * bump(deg, 330, 17) + 55 * (rough(Math.cos(deg * RAD) * 3.1 + 4, Math.sin(deg * RAD) * 3.1) - 0.5) * 2
/** The rim's height that way: nearly down to the floor at the breach. */
export const rimTop = (deg: number): number => mix(crest(deg), FLOOR_Z + 9, Math.min(1, 1.35 * bump(deg, BREACH_DEG, 22)))
export const rimOut = (deg: number): number => RIM_M * (1 + 0.16 * (rough(Math.cos(deg * RAD) * 2.1 + 7, Math.sin(deg * RAD) * 2.1 + 1) - 0.5) * 2)

/** The smooth island the road is laid on; the sea bed is under 0. */
export function island(x: number, y: number): number {
  const [r, t] = polar(x, y)
  const out = coast(t)
  const rim = rimOut(t)
  if (r >= out) {
    const d = r - out
    // a lagoon behind a reef off some shores, then down into the deep
    const lagoon = mix(1, 0.35, clamp(bump(t, 206, 9) + bump(t, 97, 14) + bump(t, 300, 30)))
    const shelf = -(1.2 * Math.min(1, d / 60) + smooth(0, 420 * lagoon, d) * 3.2)
    const reef = 2.2 * Math.exp(-(((d - 520 * lagoon) / 80) ** 2))
    return 1.6 * (1 - Math.min(1, d / 30)) + shelf + reef - smooth(560 * lagoon, 1300, d) * 120
  }
  if (r >= rim) {
    const d = (r - rim) / (out - rim)
    const beach = smooth(0, 70, out - r)
    return 1.6 + beach * 10 + (mix(rimTop(t), crest(t), smooth(0, 0.5, d) * 0.55) - 12) * (1 - d) ** 2.25
  }
  const wall = smooth(0.55, 1, r / rim)
  return mix(FLOOR_Z, rimTop(t), wall ** 0.8) - 7 * smooth(248, 226, r)
}

/** Old and newer lava down the east side: which way, from how far out, how wide, and how fresh. */
const FLOWS: readonly (readonly [number, number, number, number])[] = [
  [92, 430, 300, 1],
  [101, 700, 210, 0.8],
  [84, 900, 160, 0.55],
  [108, 1700, 170, 0.4],
  [74, 2100, 150, 0.35],
]

/** How much of the ground there is lava, and how fresh it is, 0 to 1 each. */
export function lavaAt(x: number, y: number): [number, number] {
  const [r, t] = polar(x, y)
  if (r < 400 || turn(t, 92) < -95 || turn(t, 92) > 95) return [0, 0]
  let most = 0
  let fresh = 0
  for (const [deg, from, wide, age] of FLOWS) {
    if (r <= from) continue
    const wander = (rough(r / 900 + deg, deg, 3) - 0.5) * 34 * smooth(300, 2500, r) + (rough(r / 260 + deg * 2, deg, 2) - 0.5) * 5
    const d = Math.abs(turn(t, deg + wander)) * RAD * r
    if (d > wide * 1.6 + 80) continue
    const edge = wide * (0.45 + 0.75 * smooth(300, 3600, r)) * (0.7 + 0.6 * rough(x / 300 + deg, y / 300, 3)) + 90 * (rough(x / 110, y / 110 + deg, 3) - 0.5)
    const k = smooth(edge + 14, edge - 10, d) * smooth(from, from + 200, r)
    if (k > most) {
      most = k
      fresh = age
    }
  }
  // islands of old ground the lava went round, with trees still on them
  const spared = smooth(0.7, 0.73, rough(x / 170 + 40, y / 170, 3)) * smooth(1200, 1800, r)
  return [most * (1 - spared), fresh]
}

/** How much of the ground there is jungle. `z` is its height. */
export function jungleAt(x: number, y: number, z: number, lava: number): number {
  if (z < 0) return 0
  const [r] = polar(x, y)
  const high = smooth(720, 560, z + (rough(x / 300, y / 300, 4) - 0.5) * 330)
  if (high <= 0) return 0
  return high * smooth(0.42, 0.5, rough(x / 520 + 3, y / 520, 4) * 0.75 + 0.22) * (1 - lava) * smooth(640, 800, r)
}

/** How far a place is from the middle of the lava river out of the breach, metres (1000 where there's none). */
export function lavaRiver(x: number, y: number): number {
  const dx = x - CONE.x
  const dy = y - CONE.y
  if (dx < 0) return 1000
  const r = Math.hypot(dx, dy)
  if (r < 200 || r > 1420) return 1000
  return (Math.abs(Math.atan2(dx, dy) / RAD - riverDeg(r)) * RAD) * r
}
/** Which way the river lies from the cone, that far out. */
export const riverDeg = (r: number): number => 93 - 3 * smooth(650, 900, r) + 1.4 * Math.sin(r / 60)
/** Half as wide as the river runs. */
export const RIVER_M = 7

/** The falls' own directions: out from the cone toward the road, and along the cliff. */
export const FALLS_AT = (() => {
  const [x, y] = place(FALLS.deg, FALLS.r)
  return { x, y, ox: Math.sin(FALLS.deg * RAD), oy: Math.cos(FALLS.deg * RAD) }
})()

/** The horseshoe of cliff the falls come over, cut into the hill. `pool` is the water's height at its foot. */
export function cliff(x: number, y: number, z: number, pool: number): number {
  const { x: fx, y: fy, ox, oy } = FALLS_AT
  const u = (x - fx) * ox + (y - fy) * oy
  const v = (x - fx) * oy - (y - fy) * ox
  // below the pool the ground opens toward the road, or its bank would hide the falls
  if (u > 30 && u < 380) {
    const to = Math.abs(v + u * 0.17)
    const low = pool + 0.8 - u * 0.047 + (wave(x / 9, y / 9) - 0.5) * 1.6
    if (to < 120 && z > low) z += (low - z) * smooth(120, 62, to) * smooth(30, 70, u) * smooth(380, 300, u)
  }
  if (Math.abs(v) > 190 || u < -250 || u > 125) return z
  const open = 1 - smooth(70, 190, Math.abs(v))
  const edge = -38 + Math.abs(v) ** 1.7 * 0.016 + (wave(x / 16, y / 16) - 0.5) * 13 + (wave(x / 5, y / 5) - 0.5) * 4
  const top = pool + FALLS.dropM + (wave(x / 40, y / 40) - 0.5) * 10
  const low = pool + 1.5 + smooth(20, 70, Math.hypot(u, v * 0.8)) * 3 + (wave(x / 6, y / 6) - 0.5) * 1.2
  const cut = low + (top - low) * smooth(edge + 7, edge - 7, u)
  const t = cut + (z - cut) * smooth(-120, -250, u)
  return z + (t - z) * open * (1 - smooth(60, 125, u))
}

/** Broken rock: peaks of flat faces set close together, 0 to about 1, one to a unit. */
export function shards(x: number, y: number): number {
  const i = Math.floor(x)
  const j = Math.floor(y)
  let top = 0
  for (let a = i - 1; a <= i + 1; a++) {
    for (let b = j - 1; b <= j + 1; b++) {
      const dx = x - a - dice(a, b)
      const dy = y - b - dice(b + 71, a)
      const turned = dice(a + 13, b + 37) * 6.283
      const u = dx * Math.cos(turned) + dy * Math.sin(turned)
      const v = dy * Math.cos(turned) - dx * Math.sin(turned)
      // four faces, no two of a slope
      const down = Math.max(u * 1.5, -u * 0.7, v * 1.1, -v * 0.85)
      top = Math.max(top, 0.45 + 0.55 * dice(a + 5, b + 19) - down)
    }
  }
  return top
}

/** Where the volcano itself is bare rock: the crater's walls and the top of the cone, 0 to 1. */
export function craggy(x: number, y: number, z: number): number {
  const [r, t] = polar(x, y)
  if (r > 1900 || r < 280 || z < 480) return 0
  const rim = rimOut(t)
  const within = r < rim ? smooth(0.56, 0.7, r / rim) : smooth(rim + 1100, rim + 350, r)
  return within * smooth(500, 690, z + (wave(x / 140, y / 140) - 0.5) * 120 + (r < rim ? 200 : 0)) * smooth(20, 130, lavaRiver(x, y))
}

/** The walls' and the cone's large shapes: buttresses, gullies, ledges and pinnacles, no two alike. For the land file; `road` is how far that is. */
export function crags(x: number, y: number, z: number, road: number): number {
  const k = craggy(x, y, z) * smooth(10, 60, road)
  if (k <= 0) return z
  const [r, t] = polar(x, y)
  const rim = rimOut(t)
  const inside = smooth(rim + 25, rim - 25, r)
  const arc = t * RAD * RIM_M
  const ridge = (u: number, v: number) => 1 - Math.abs(2 * wave(u, v) - 1)
  const wander = (wave(x / 120 + 5, y / 120) - 0.5) * 50
  // buttresses stand out of the wall with gullies between them, some broad, some thin
  const ribs = (ridge((arc + wander) / 104, r / 600 + 3) - 0.5) * 62 + (ridge((arc - wander) / 39 + 9, r / 300) - 0.5) * 30
  const [dx, dy] = [(x - CONE.x) / r, (y - CONE.y) / r]
  let h = z + inside * k * (island(x + dx * ribs, y + dy * ribs) - island(x, y))
  h += (1 - inside) * k * ribs * 0.5
  // old flows end in ledges, each with a cliff under it
  const bed = 23 + 20 * wave(x / 260 + 2, y / 260)
  const f = (h + (wave(x / 75, y / 75 + 6) - 0.5) * 44) / bed
  const u = f - Math.floor(f)
  h += k * bed * (smooth(0.5, 0.86, u) - u) * (0.25 + 0.75 * smooth(0.3, 0.6, wave(x / 95 + 8, y / 95)))
  // and all of it is broken, most along the crest
  const crest = Math.exp(-(((r - rim) / 80) ** 2))
  h += k * ((shards(x / 58, y / 58) - 0.45) * (24 + 14 * crest) + (shards(x / 25 + 7, y / 25) - 0.45) * (15 + 13 * crest))
  return Math.max(h, FLOOR_Z * inside)
}

/** Blocks and splinters on the volcano's rock, with smooth runs of scree between them: how much higher the ground is for them. */
export function broken(x: number, y: number, z: number): number {
  const inside = smooth(RIM_M + 40, RIM_M - 60, Math.hypot(x - CONE.x, y - CONE.y))
  const k = craggy(x, y, z) * (0.45 + 0.55 * smooth(0.36, 0.54, wave(x / 47 + 3, y / 47)))
  if (k <= 0) return 0
  // on the crater's steepest wall a sharp ledge is finer than the ground's squares, and would come out as a saw's teeth
  const sheer = smooth(190, 110, Math.hypot(x + 375, y - 150))
  let h = (shards(x / 11, y / 11) - 0.45) * 9 + (shards(x / 4.6 + 3, y / 4.6) - 0.45) * 3.4 * (1 - 0.7 * sheer)
  const bed = 6 + 7 * wave(x / 90, y / 90 + 4)
  const f = (z + (wave(x / 21, y / 21) - 0.5) * 11) / bed
  const u = f - Math.floor(f)
  h += bed * (smooth(0.42 - 0.3 * sheer, 0.8 + 0.15 * sheer, u) - u) * 0.4
  return h * k * (1 + 0.3 * inside)
}

/** The small shapes the land file is too coarse for: hummocks, the lava's folds, the river's bed and banks. */
export function small(x: number, y: number, z: number, near: boolean, pool: number): number {
  // the file's half-metre steps would show at the water's edge, where the shape itself is known
  let h = z > -8 && z < 12 ? mix(z, island(x, y), smooth(12, 6, z)) : z
  if (z > -8) {
    const s = smooth(1, 14, z)
    h += (wave(x / 31, y / 31) - 0.5) * 4 * s + (wave(x / 9, y / 9) - 0.5) * 1.3 * s
    if (near) h += (wave(x / 2.3, y / 2.3) - 0.5) * 0.2
    const [lava] = lavaAt(x, y)
    if (lava > 0.02) {
      const fold = 1 - Math.abs(2 * wave(x / 8 + 3, y / 8) - 1)
      h += lava * ((wave(x / 17, y / 17) - 0.5) * 5 + fold * fold * 2.4)
      if (near) h += lava * ((1 - Math.abs(2 * wave(x / 2.1, y / 2.1) - 1)) ** 2 * 0.55 + (wave(x / 0.7, y / 0.7) - 0.5) * 0.16)
    }
  }
  h = cliff(x, y, h, pool)
  const river = lavaRiver(x, y)
  if (river < 40) h += -2.6 * smooth(RIVER_M + 2, RIVER_M - 2, river) + 1.6 * Math.exp(-(((river - RIVER_M - 4) / 4) ** 2))
  return h
}
