// What happens on a watched ride's road, and when (December 2026): a friend's
// cloud floating in, the rider waving back, and the gifts and pranks watchers
// send for Hogbucks (core/hogbucks/tray.ts). The rider's app (and each
// watcher's, for what it sees of the ride) keeps the moments playing now in a
// list; the Pixel Road (core/pixel-road/moments.ts), the 3D view
// (features/journeys/rider) and the sky over both (features/watch/WatchSky)
// read it every frame and draw each moment from its phase. Pure: the same list
// and clock always say the same thing.
//
// Under Reduce Motion nothing moves and nothing flashes: each drawer shows a
// still symbol for a moment instead of its animation (`still`), and anything
// that changes colour does so no faster than once every two seconds (0.5 Hz).

import type { Emote } from '../avatar/animate'
import type { TrayId } from './tray'

export type MomentKind =
  /** A watcher's cloud floats in from the top right and lands with a puff (`from`: the watcher). */
  | 'arrive'
  /** The rider takes a hand off the bars and waves three times; the clouds in `to` wave back and get a tick. */
  | 'wave'
  /** Gifts: a bottle lobbed from the sender's cloud, caught, squirted and tossed, with a coin sparkle; coins for a tip; a heart and the coach's compliment. */
  | 'bottle'
  | 'tip'
  | 'compliment'
  /** Pranks. */
  | 'cowbell'
  | 'confetti'
  | 'banana'
  | 'chicken'
  | 'fog'
  | 'disco'
  | 'swap'
  | 'mustache'

export interface Moment {
  /** Unique for its life: the database's send id for a gift or prank, made up here otherwise. */
  id: string
  kind: MomentKind
  /** Who sent it (a watcher's id), or null for the rider's own (a wave). */
  from: string | null
  /** When it began, ms on this device's clock (Date.now()). */
  at: number
  /** The Hogbucks it carried (a tip, the bottle), for the coins. */
  amount?: number
  /** A wave: the watchers it greeted (empty: a friendly wave, nobody new). */
  to?: readonly string[]
  /** A coach swap: the coach swapped in. */
  personaId?: string
}

/**
 * Each moment's phases in order, with how long each lasts, ms. A drawer reads the phase and how far into it the
 * moment is (`phaseAt`), never these numbers directly, so a phase can be retimed in one place.
 */
export const PHASES: { readonly [K in MomentKind]: readonly (readonly [string, number])[] } = {
  arrive: [['in', 1_600]],
  // three waves of the hand, as the mockup was approved
  wave: [['wave', 1_800]],
  // up from the sender's cloud and down into the rider's hand; held up a moment; squirted; tossed away behind
  bottle: [
    ['throw', 1_200],
    ['catch', 300],
    ['drink', 1_400],
    ['toss', 900],
  ],
  // the coins fly from the sender's cloud to the rider, then sparkle into their back pocket
  tip: [
    ['throw', 1_200],
    ['coins', 900],
  ],
  // a heart floats from the sender's cloud; the coach says the compliment (speech, in the bubble or the banner)
  compliment: [['heart', 2_400]],
  // the bell swings from the sender's cloud, CLANG; the cow pops up out of the grass, looks round and ducks
  cowbell: [['ring', 2_200]],
  confetti: [['burst', 2_500]],
  // the peel falls from the sender's cloud onto the road just ahead; the rider rolls onto it; fishtails, arms
  // windmilling; recovers as the peel flies off
  banana: [
    ['drop', 1_000],
    ['roll', 600],
    ['slip', 1_600],
    ['gone', 600],
  ],
  // taped to the bars, squashed on every pedal stroke
  chicken: [['squeak', 30_000]],
  fog: [
    ['in', 2_000],
    ['hold', 56_000],
    ['out', 2_000],
  ],
  // the ball hangs from the sender's cloud; coloured spots drift slowly over the road (each colour held 2 s or more)
  disco: [
    ['in', 1_000],
    ['hold', 58_000],
    ['out', 1_000],
  ],
  // a puff of smoke where the coach rides, and another coach in their place for five minutes
  swap: [
    ['poof', 1_200],
    ['hold', 298_800],
  ],
  // a marker pen floats down and draws the mustache on; it stays for 24 hours (the look's `mustache`)
  mustache: [['draw', 1_500]],
}

/** How long a moment plays, ms. */
export const momentMs = (kind: MomentKind): number => PHASES[kind].reduce((a, [, ms]) => a + ms, 0)

export interface Phase {
  phase: string
  /** Seconds since this phase began, and how long it lasts. */
  t: number
  len: number
  /** How far through this phase, 0 to 1. */
  u: number
  /** How far through the whole moment, 0 to 1. */
  all: number
}

/** Where a moment is at `now` (ms): its phase and how far into it, or null before it starts or once it's over. */
export function phaseAt(m: Moment, now: number): Phase | null {
  const phases = PHASES[m.kind]
  const total = momentMs(m.kind)
  let e = now - m.at
  if (e < 0 || e >= total) return null
  const all = e / total
  for (const [phase, ms] of phases) {
    if (e < ms) return { phase, t: e / 1000, len: ms / 1000, u: e / ms, all }
    e -= ms
  }
  return null
}

/** The moments still playing at `now`, oldest first (a list only ever loses what's over). */
export function liveMoments(list: readonly Moment[], now: number): Moment[] {
  return list.filter((m) => now - m.at < momentMs(m.kind) && now >= m.at - 60_000)
}

/** No more moments than this kept at once (a flood of sends drops the oldest first). */
export const MAX_MOMENTS = 50

/** What lays a layer over the road (the fog, the disco) or the bike (the chicken): a second one extends the first rather than stacking. */
const EXTENDS: ReadonlySet<MomentKind> = new Set(['fog', 'disco', 'chicken'])

/**
 * The list with `m` playing from `now`: once only (the same id again changes nothing); a fog, disco or chicken
 * already playing is carried on for the new one's full length from where it is (no second layer, no fresh fade);
 * what's over is let go; and never more than MAX_MOMENTS, the oldest dropped first.
 */
export function addMoment(list: readonly Moment[], m: Moment, now: number): Moment[] {
  if (list.some((x) => x.id === m.id)) return list as Moment[]
  let next = liveMoments(list, now)
  let add = m
  if (EXTENDS.has(m.kind)) {
    const on = playing(next, m.kind, now)
    if (on) {
      const first = PHASES[m.kind][0]!
      // how far in it is now (all the way once past its first phase), so the new one takes over at that point
      const inMs = PHASES[m.kind].length > 1 ? (on.p.phase === first[0] ? on.p.u : on.p.phase === PHASES[m.kind].at(-1)![0] ? 1 - on.p.u : 1) * first[1] : 0
      add = { ...m, at: now - inMs }
      next = next.filter((x) => x.kind !== m.kind)
    }
  }
  next.push(add)
  return next.length > MAX_MOMENTS ? next.slice(next.length - MAX_MOMENTS) : next
}

/** The newest moment of a kind playing now, with its phase. */
export function playing(list: readonly Moment[], kind: MomentKind, now: number): { m: Moment; p: Phase } | null {
  for (let i = list.length - 1; i >= 0; i--) {
    const m = list[i]!
    if (m.kind !== kind) continue
    const p = phaseAt(m, now)
    if (p) return { m, p }
  }
  return null
}

/** The tray item a send was, as the moment it plays. */
export const MOMENT_OF: Readonly<Record<TrayId, MomentKind>> = {
  'gift-bottle': 'bottle',
  'gift-tip': 'tip',
  'gift-compliment': 'compliment',
  'prank-cowbell': 'cowbell',
  'prank-confetti': 'confetti',
  'prank-banana': 'banana',
  'prank-chicken': 'chicken',
  'prank-fog': 'fog',
  'prank-disco': 'disco',
  'prank-swap': 'swap',
  'prank-mustache': 'mustache',
}

// What the rider's own figure does -------------------------------------------------------------------------------------

/**
 * The rider's hands and bike this frame, from the moments playing: a banana's fishtail beats the bottle, which beats a
 * wave. `t` is seconds into the gesture, `u` how far through it (0 to 1). Both the Pixel Road's sprite and the 3D rig
 * pose from this, so the two views always agree.
 */
export type Gesture =
  /**
   * One hand up off the bars, waving: three waves over the gesture; or in the rider's wave style from the shop
   * (core/hogbucks/flair.ts: a dab, a salute, a flex, finger guns, the moonwalk's hand on the hat).
   */
  | { kind: 'wave'; t: number; u: number; style?: Emote | null }
  /** A hand up to catch the bottle coming in. */
  | { kind: 'catch'; t: number; u: number }
  /** The bottle to the mouth, squirting. */
  | { kind: 'drink'; t: number; u: number }
  /** The bottle tossed away behind. */
  | { kind: 'toss'; t: number; u: number }
  /** Fishtailing on the peel, both arms windmilling, then back on the bars. */
  | { kind: 'wobble'; t: number; u: number }

/** `style`: the rider's wave style from the shop, worn now (the database's word for it), for a wave. */
export function riderGesture(list: readonly Moment[], now: number, style: Emote | null = null): Gesture | null {
  const banana = playing(list, 'banana', now)
  if (banana && banana.p.phase === 'slip') return { kind: 'wobble', t: banana.p.t, u: banana.p.u }
  const bottle = playing(list, 'bottle', now)
  if (bottle && bottle.p.phase !== 'throw') return { kind: bottle.p.phase as 'catch' | 'drink' | 'toss', t: bottle.p.t, u: bottle.p.u }
  // the hand comes up in the last of the throw, to meet it
  if (bottle && bottle.p.u > 0.75) return { kind: 'catch', t: 0, u: 0 }
  const wave = playing(list, 'wave', now)
  if (wave) return style ? { kind: 'wave', t: wave.p.t, u: wave.p.u, style } : { kind: 'wave', t: wave.p.t, u: wave.p.u }
  return null
}

/** How many times the hand goes back and forth in a wave. */
export const WAVES = 3

/**
 * Which way the waving hand leans, -1 to 1, `t` seconds into a wave: up in the first sixth, three waves, down in the
 * last sixth. Under Reduce Motion the hand is simply held up (0).
 */
export function waveSwing(t: number, len = PHASES.wave[0]![1] / 1000, still = false): number {
  if (still) return 0
  const u = t / len
  if (u < 1 / 6 || u > 5 / 6) return 0
  return Math.sin(((u - 1 / 6) / (4 / 6)) * WAVES * Math.PI * 2)
}

/** How far the hand is up in a wave, 0 to 1: up in the first sixth, down in the last. Under Reduce Motion, all the way at once. */
export function waveLift(t: number, len = PHASES.wave[0]![1] / 1000, still = false): number {
  if (still) return 1
  const u = t / len
  if (u < 1 / 6) return u * 6
  if (u > 5 / 6) return (1 - u) * 6
  return 1
}

/** The fishtail on the peel, -1 to 1 (the bike's yaw or tilt): a few swings that die away. Still under Reduce Motion. */
export function fishtail(t: number, len = PHASES.banana[2]![1] / 1000, still = false): number {
  if (still) return 0
  const u = Math.min(1, t / len)
  return Math.sin(u * Math.PI * 5) * (1 - u) ** 1.5
}

// The road's weather and lights ---------------------------------------------------------------------------------------

/** How thick the fog prank is now, 0 to 1 (rolling in, holding, rolling out). Under Reduce Motion it steps in whole. */
export function fogAmount(list: readonly Moment[], now: number, still = false): number {
  const f = playing(list, 'fog', now)
  if (!f) return 0
  if (still) return 1
  if (f.p.phase === 'in') return f.p.u
  if (f.p.phase === 'out') return 1 - f.p.u
  return 1
}

/** The rider's bike light is on: fog over their road. */
export const lightOn = (list: readonly Moment[], now: number): boolean => playing(list, 'fog', now) !== null

/** How strong the disco is, 0 to 1, and how long it has played (s): its ball under the sender's cloud and its spots on the road. */
export function discoNow(list: readonly Moment[], now: number, still = false): { amount: number; t: number; from: string | null } | null {
  const d = playing(list, 'disco', now)
  if (!d) return null
  const amount = still ? 1 : d.p.phase === 'in' ? d.p.u : d.p.phase === 'out' ? 1 - d.p.u : 1
  return { amount, t: (now - d.m.at) / 1000, from: d.m.from }
}

/** The disco's spots change colour at most this often, s: 0.5 Hz, as BRAND.md holds anything that blinks to. */
export const DISCO_STEP_S = 2

/** The rubber chicken on the bars now. */
export const chickenOn = (list: readonly Moment[], now: number): boolean => playing(list, 'chicken', now) !== null

/**
 * The mustache being drawn on, 0 to 1, or null when no pen is drawing. While it draws, the look's mustache shows only
 * this much of itself; outside it, the look says whether it's there.
 */
export function mustacheDrawn(list: readonly Moment[], now: number, still = false): number | null {
  const m = playing(list, 'mustache', now)
  if (!m) return null
  return still ? 1 : m.p.u
}

// The sky ----------------------------------------------------------------------------------------------------------

/**
 * What a watcher's figure on their cloud does now: throwing (a bottle, a tip, a banana), ringing the cowbell, waving
 * back at a wave that greeted them (or at a friendly wave, which greets nobody new), or nothing special.
 */
export type CloudArms = 'throw' | 'ring' | 'wave' | null

export function cloudArms(list: readonly Moment[], watcher: string, now: number): CloudArms {
  for (let i = list.length - 1; i >= 0; i--) {
    const m = list[i]!
    const p = phaseAt(m, now)
    if (!p) continue
    if (m.from === watcher && (m.kind === 'bottle' || m.kind === 'tip' || m.kind === 'banana') && (p.phase === 'throw' || p.phase === 'drop') && p.u < 0.5) return 'throw'
    if (m.from === watcher && m.kind === 'cowbell') return 'ring'
    if (m.kind === 'wave' && (!m.to || m.to.length === 0 || m.to.includes(watcher))) return 'wave'
  }
  return null
}
