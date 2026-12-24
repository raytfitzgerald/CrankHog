// The feats read from a ride's own seconds (feats.ts): steep stretches, high roads, grinding climbs, sprints, stops,
// hairpins and a road that crosses itself. A missing reading is NaN (the streams' own rule) and never counts.

/** The streams feats read, as the ride saved them: one entry a moving second. */
export interface FeatStream {
  readonly ts: ArrayLike<number>
  readonly power: ArrayLike<number>
  readonly cadence: ArrayLike<number>
  readonly hr: ArrayLike<number>
  /** Cumulative metres. */
  readonly distance: ArrayLike<number>
  readonly altitude: ArrayLike<number>
  /** Per cent. */
  readonly grade: ArrayLike<number>
  readonly lat?: ArrayLike<number>
  readonly lon?: ArrayLike<number>
}

const ok = (v: number | undefined): v is number => v !== undefined && Number.isFinite(v)

/** The longest run of seconds in a row where `test` holds. */
export function longestRun(n: number, test: (i: number) => boolean): number {
  let best = 0
  let run = 0
  for (let i = 0; i < n; i++) {
    run = test(i) ? run + 1 : 0
    if (run > best) best = run
  }
  return best
}

/** Bursts of at least `minS` seconds over `watts`, counted once each (a second under ends one). */
export function bursts(s: FeatStream, watts: number, minS = 5): number[] {
  const starts: number[] = []
  let run = 0
  for (let i = 0; i < s.power.length; i++) {
    const p = s.power[i]
    run = ok(p) && p > watts ? run + 1 : 0
    if (run === minS) starts.push(i - minS + 1)
  }
  return starts
}

/** Stops: gaps between moving seconds longer than `minS`, with the moving second they came after. */
export function stops(s: FeatStream, minS: number): { at: number; s: number }[] {
  const out: { at: number; s: number }[] = []
  for (let i = 1; i < s.ts.length; i++) {
    const gap = (s.ts[i]! - s.ts[i - 1]!) / 1000 - 1
    if (gap > minS) out.push({ at: i, s: gap })
  }
  return out
}

/** Metres ridden with the grade between `lo` and `hi` per cent. */
export function metresAtGrade(s: FeatStream, lo: number, hi: number): number {
  let m = 0
  for (let i = 1; i < s.distance.length; i++) {
    const g = s.grade[i]
    const d = s.distance[i]! - s.distance[i - 1]!
    if (ok(g) && g >= lo && g <= hi && d > 0 && d < 50) m += d
  }
  return m
}

/** Points about every `stepM` metres along the road, where it has a position. */
function track(s: FeatStream, stepM: number): [number, number][] {
  if (!s.lat || !s.lon) return []
  const out: [number, number][] = []
  let last = -Infinity
  for (let i = 0; i < s.lat.length; i++) {
    const la = s.lat[i]
    const lo = s.lon[i]
    if (!ok(la) || !ok(lo)) continue
    if (s.distance[i]! - last < stepM) continue
    last = s.distance[i]!
    // metres on a flat sheet round the start: fine for one ride's few kilometres either way
    out.push([lo * 111_320 * Math.cos((la * Math.PI) / 180), la * 110_540])
  }
  return out
}

/** Hairpins: the road turning back on itself, more than 150° within about 100 m. */
export function hairpins(s: FeatStream): number {
  const p = track(s, 25)
  let n = 0
  let i = 0
  while (i + 4 < p.length) {
    const h1 = Math.atan2(p[i + 1]![1] - p[i]![1], p[i + 1]![0] - p[i]![0])
    const h2 = Math.atan2(p[i + 4]![1] - p[i + 3]![1], p[i + 4]![0] - p[i + 3]![0])
    let turn = Math.abs(h2 - h1)
    if (turn > Math.PI) turn = 2 * Math.PI - turn
    if (turn > (150 * Math.PI) / 180) {
      n++
      i += 4
    } else i++
  }
  return n
}

/** Times the road crosses itself (segments 50 m apart, neighbours left out). */
export function crossings(s: FeatStream): number {
  const p = track(s, 50).slice(0, 4000)
  const cross = (a: [number, number], b: [number, number], c: [number, number], d: [number, number]) => {
    const o = (p: [number, number], q: [number, number], r: [number, number]) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]))
    return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0
  }
  let n = 0
  for (let i = 0; i + 1 < p.length; i++) for (let j = i + 2; j + 1 < p.length; j++) if (cross(p[i]!, p[i + 1]!, p[j]!, p[j + 1]!)) n++
  return n
}
