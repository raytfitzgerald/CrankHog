// What a feat needs to know about a ride that the ride itself doesn't keep (feats.ts): the flat course it went round,
// a separate power meter, the coach being on, the device it was ridden on, the Locker look it was ridden in, and the
// friends along in Ride with friends. Kept per ride in the rider's own synced kv `battles.feats`, never shared; only
// the newest MARKS_KEEP rides. Friends along keep only what the five friend feats read: who, and for how long.

export interface Along {
  /** The friend's user id. */
  readonly id: string
  /** Seconds they rode along. */
  readonly s: number
}

export interface LockerLook {
  readonly helmet: string
  readonly jersey: string
  readonly pants: string
  readonly bike: string
}

export interface RideMarks {
  /** The flat course a Flat ride went round (Map on Strava on). */
  readonly flat?: string
  /** A separate power meter was paired. */
  readonly power?: boolean
  /** The coach was on. */
  readonly coach?: boolean
  /** The device it was ridden on (the cloud device id). */
  readonly device?: string
  /** The Locker look it was ridden in. */
  readonly look?: LockerLook
  /** Friends along in Ride with friends. */
  readonly friends?: readonly Along[]
  /** The most friends along at once. */
  readonly atOnce?: number
  /** Seconds with two friends or more along. */
  readonly groupS?: number
}

export const MARKS_KEEP = 300

const str = (v: unknown, max = 80): string | undefined => (typeof v === 'string' && v.length > 0 && v.length <= max ? v : undefined)
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : undefined)

function readOne(v: unknown): RideMarks | null {
  if (!v || typeof v !== 'object') return null
  const o = v as Record<string, unknown>
  const lk = o.look as Record<string, unknown> | undefined
  const look = lk && typeof lk === 'object' ? { helmet: str(lk.helmet), jersey: str(lk.jersey), pants: str(lk.pants), bike: str(lk.bike) } : null
  const friends = Array.isArray(o.friends)
    ? o.friends.flatMap((f) => {
        const id = str((f as Along | null)?.id)
        const s = num((f as Along | null)?.s)
        return id && s !== undefined ? [{ id, s }] : []
      })
    : []
  const flat = str(o.flat)
  const device = str(o.device, 120)
  const atOnce = num(o.atOnce)
  const groupS = num(o.groupS)
  return {
    ...(flat ? { flat } : {}),
    ...(o.power === true ? { power: true } : {}),
    ...(o.coach === true ? { coach: true } : {}),
    ...(device ? { device } : {}),
    ...(look?.helmet && look.jersey && look.pants && look.bike ? { look: look as LockerLook } : {}),
    ...(friends.length ? { friends } : {}),
    ...(atOnce ? { atOnce } : {}),
    ...(groupS ? { groupS } : {}),
  }
}

/** The marks kept in the feats record, by ride id; anything malformed is left out. */
export function readMarks(v: unknown): Record<string, RideMarks> {
  if (!v || typeof v !== 'object') return {}
  return Object.fromEntries(
    Object.entries(v).flatMap(([id, m]) => {
      const r = readOne(m)
      return r ? [[id, r]] : []
    }),
  )
}

/** The marks with one ride's added, the oldest dropped past MARKS_KEEP (by when each ride started). */
export function withMarks(
  all: Readonly<Record<string, RideMarks>>,
  rideId: string,
  m: RideMarks,
  startedAt: (id: string) => number,
): Record<string, RideMarks> {
  const next = { ...all, [rideId]: m }
  const ids = Object.keys(next)
  if (ids.length <= MARKS_KEEP) return next
  const keep = new Set(ids.sort((a, b) => startedAt(b) - startedAt(a)).slice(0, MARKS_KEEP))
  return Object.fromEntries(Object.entries(next).filter(([id]) => keep.has(id)))
}

/** Counts friends along over a ride: fed who's along now every few seconds, while the ride rolls. */
export class AlongCounter {
  private readonly seconds = new Map<string, number>()
  private most = 0
  private group = 0

  add(ids: readonly string[], dtS: number): void {
    if (!(dtS > 0)) return
    const unique = [...new Set(ids)]
    for (const id of unique) this.seconds.set(id, (this.seconds.get(id) ?? 0) + dtS)
    this.most = Math.max(this.most, unique.length)
    if (unique.length >= 2) this.group += dtS
  }

  /** What goes on the ride's marks: nothing when nobody came along. */
  marks(): Pick<RideMarks, 'friends' | 'atOnce' | 'groupS'> {
    if (!this.seconds.size) return {}
    return {
      friends: [...this.seconds].map(([id, s]) => ({ id, s: Math.round(s) })),
      atOnce: this.most,
      ...(this.group > 0 ? { groupS: Math.round(this.group) } : {}),
    }
  }
}
