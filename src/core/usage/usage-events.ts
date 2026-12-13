// Usage stats (supabase/migrations/*_usage_stats.sql): what the apps tell CrankHog about how a signed-in rider uses
// them, so updates go where riders are. An event is a name and a few short ids, numbers or yes/no, never a ride's
// numbers, words anyone wrote or a name. The database adds watch-alongs itself (watch.join, watch.left, watch.cheer).
// Ray reads them through the stats schema's views (docs/CLOUD.md, "Usage stats").

/** What the apps send. A new event goes here first, with the props it may carry. */
export const USAGE_EVENTS = {
  /** The app opened (or a rider signed in), once a launch. */
  'app.open': [],
  /** A screen, and its tab where it has them: the route's pattern, never an id in it (`/community/rider/$userId`). */
  screen: ['screen', 'tab'],
  /**
   * A ride started recording: the ride view, whether it's a workout, what course it's on (`journey`, `route` or none)
   * and which shipped journey (its public id, never a rider's own route's).
   */
  'ride.start': ['view', 'workout', 'course', 'journey'],
  /** A ride ended: how long it recorded, in whole minutes. */
  'ride.end': ['min'],
  /** The rider changed the ride view (the Pixel Road, the map or 3D). */
  'ride.view': ['view'],
  /** The rider put something on in the wardrobe: the slot and the item's id. */
  'wardrobe.wear': ['slot', 'item'],
  /** The rider opened an item in the shop. */
  'shop.look': ['item'],
  /** The rider sent the coach chat a message (never what it said): the coach's id. */
  'coach.chat': ['coach'],
} as const satisfies Record<string, readonly string[]>

export type UsageName = keyof typeof USAGE_EVENTS
export type UsageValue = string | number | boolean
export type UsageProps = Record<string, UsageValue>

export interface UsageEvent {
  name: UsageName
  /** When, ms. */
  at: number
  props: UsageProps
}

export type UsagePlatform = 'mac' | 'web' | 'iphone'

/** At most this many events wait to go; past it the oldest go first (an app offline for days). */
export const QUEUE_MAX = 200
/** The most one call takes (`usage_track`). */
export const BATCH_MAX = 50

const KEY = /^[a-z][a-z0-9_]{0,23}$/
const MAX_KEYS = 8
const MAX_STRING = 60

/**
 * Props the database will keep: only the keys the event names, each a string of 1–60 characters (trimmed), a finite
 * number or yes/no; anything else is left out, never the whole event. Matches `usage_clean_props`.
 */
export function cleanProps(name: UsageName, props: Record<string, unknown> = {}): UsageProps {
  const allowed: readonly string[] = USAGE_EVENTS[name]
  const out: UsageProps = {}
  let n = 0
  for (const key of allowed) {
    if (n >= MAX_KEYS || !KEY.test(key)) continue
    const v = props[key]
    if (typeof v === 'string') {
      const s = v.trim().slice(0, MAX_STRING).trim()
      if (!s) continue
      out[key] = s
    } else if (typeof v === 'number') {
      if (!Number.isFinite(v)) continue
      out[key] = v
    } else if (typeof v === 'boolean') {
      out[key] = v
    } else {
      continue
    }
    n++
  }
  return out
}

const TAB = /^[a-z][a-z0-9-]{0,23}$/

/**
 * The screen a route is, as the stats count it: the route's pattern (ids stay `$userId`, never the id) and the tab its
 * search names, where that's a plain word. Null for the root route's own match.
 */
export function screenOf(routeId: string, search: unknown): { screen: string; tab?: string } | null {
  if (!routeId || routeId === '__root__') return null
  const screen = routeId.length > MAX_STRING ? routeId.slice(0, MAX_STRING) : routeId
  const tab = search && typeof search === 'object' ? (search as Record<string, unknown>).tab : undefined
  return typeof tab === 'string' && TAB.test(tab) ? { screen, tab } : { screen }
}

/** Which app this is. */
export const usagePlatform = (web: boolean, native: boolean): UsagePlatform => (!web ? 'mac' : native ? 'iphone' : 'web')

/** The events waiting to go: oldest first, never more than QUEUE_MAX, a screen opened again straight after itself counted once. */
export class UsageQueue {
  private items: UsageEvent[] = []

  get size(): number {
    return this.items.length
  }

  add(e: UsageEvent): void {
    const last = this.items[this.items.length - 1]
    if (e.name === 'screen' && last?.name === 'screen' && last.props.screen === e.props.screen && last.props.tab === e.props.tab) return
    this.items.push(e)
    if (this.items.length > QUEUE_MAX) this.items.splice(0, this.items.length - QUEUE_MAX)
  }

  /** The next batch to send, still held until `done`. */
  peek(max = BATCH_MAX): UsageEvent[] {
    return this.items.slice(0, max)
  }

  /** The first `n` went (or were refused for good): drop them. */
  done(n: number): void {
    this.items.splice(0, n)
  }

  clear(): void {
    this.items = []
  }
}
