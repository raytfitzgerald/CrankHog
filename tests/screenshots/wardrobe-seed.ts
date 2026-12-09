// Made-up rides for the Wardrobe screenshots: an autumn of evening rides on
// hilly roads, a week of riding every day and one long workout. Enough to open
// part of the wardrobe and leave the rest part of the way, so the page shows
// both. Nothing in here is a real ride or a real rider, and the seed is fixed.
import { summarizeRide } from '../../src/core/metrics/summary'
import type { RideKind, RideSummary } from '../../src/core/ride/types'
import { rng } from './community-seed'

/** Every seeded ride's id starts with this, so the run can take them out again. */
export const WARDROBE_SEED = 'wardrobe-seed-'

const MIN = 60
const FTP = 243
const WEIGHT_KG = 76.2
const LTHR = 165

/** The start of the day (local), d days before today. */
const daysAgo = (d: number) => {
  const t = new Date()
  t.setHours(0, 0, 0, 0)
  t.setDate(t.getDate() - d)
  return t.getTime()
}

interface Plan {
  daysAgo: number
  name: string
  kind: RideKind
  minutes: number
  /** Share of FTP. */
  f: number
  /** Metres of climbing. */
  climbM: number
}

function plans(): Plan[] {
  const out: Plan[] = []
  // a week of riding every day, five to six weeks ago: Knee warmers
  const streak = new Set([45, 44, 43, 42, 41, 40, 39])
  for (const d of streak) out.push({ daysAgo: d, name: 'Recovery spin', kind: 'free', minutes: 40, f: 0.55, climbM: 150 })
  // evening rides every two or three days, on roads with 800 m of climbing: a month over Everest opens the climber's
  // dots, and the total opens the colours, Hoops and the side panel; Sash, Tights and the Aero helmet stay part-way
  for (let d = 120, gap = 2; d >= 22; d -= gap, gap = 5 - gap) {
    if (!streak.has(d)) out.push({ daysAgo: d, name: 'Evening ride', kind: 'free', minutes: 75, f: 0.68, climbM: 800 })
  }
  // and one long workout: the time trial bike
  out.push({ daysAgo: 60, name: 'Tempo 3×20', kind: 'workout', minutes: 125, f: 0.75, climbM: 0 })
  return out.sort((a, b) => b.daysAgo - a.daysAgo)
}

const round = (v: number | null, places = 0) => (v === null ? null : Math.round(v * 10 ** places) / 10 ** places)

/** The rides, oldest first, summed up by the app's own maths. */
export function wardrobeRides(): RideSummary[] {
  const next = rng(1812)
  return plans().map((p, i) => {
    const movingS = p.minutes * MIN
    const power = Array.from({ length: movingS }, () => Math.round(FTP * p.f * (1 + (next() - 0.5) * 0.12)))
    const hr = power.map((w) => Math.round(92 + (LTHR - 92) * (w / FTP) ** 0.85))
    const cadence = power.map(() => 86 + Math.round((next() - 0.5) * 8))
    const sum = summarizeRide({ power, hr, cadence, ftp: FTP, lthr: LTHR, weightKg: WEIGHT_KG })
    // hilly roads are slower than flat ones
    const speed = p.climbM > 0 ? 7.1 : 8.4
    const distanceM = Math.round(movingS * speed)
    const startedAt = daysAgo(p.daysAgo) + (18 * 60 + 30 + Math.round(next() * 20)) * 60_000
    const endedAt = startedAt + movingS * 1000
    return {
      id: `${WARDROBE_SEED}${String(i + 1).padStart(3, '0')}`,
      name: p.name,
      kind: p.kind,
      simulated: false,
      startedAt,
      endedAt,
      elapsedS: movingS,
      movingS,
      distanceM,
      elevationGainM: p.climbM,
      avgPower: round(sum.avgPower),
      maxPower: round(sum.maxPower),
      np: round(sum.np),
      intensityFactor: round(sum.if, 3),
      tss: round(sum.tss, 1),
      kj: Math.round((sum.kj ?? 0) * 10) / 10,
      vi: round(sum.vi, 2),
      wkg: round(sum.wkg, 2),
      avgHr: round(sum.avgHr),
      maxHr: round(sum.maxHr),
      avgCadence: round(sum.avgCadence),
      maxCadence: round(sum.maxCadence),
      avgSpeed: speed,
      maxSpeed: speed * 1.6,
      ef: round(sum.ef, 2),
      decouplingPct: round(sum.decouplingPct, 1),
      powerZonesS: sum.powerZonesS,
      hrZonesS: sum.hrZonesS,
      mmp: sum.mmp.map((m) => ({ durationS: m.durationS, watts: Math.round(m.watts) })),
      laps: [],
      athlete: { ftpW: FTP, weightKg: WEIGHT_KG, lthr: LTHR },
      ...(p.kind === 'workout' ? { workoutName: p.name } : {}),
      createdAt: endedAt,
      updatedAt: endedAt,
    }
  })
}
