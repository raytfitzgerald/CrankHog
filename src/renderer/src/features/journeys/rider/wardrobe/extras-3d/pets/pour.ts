// Pets, each its own, from the moulds kept here. `preparePet` has one sculpted in the background first, so that putting
// it on never holds up a frame: a friend's pet turning up mid-ride, a crew of twelve with theirs. The war chariot's horses
// are sculpted the same way and as slowly, so they come from the same worker (`prepareMount`).
import type { BikeLook } from '@core/wardrobe'
import { takeTeam, teamReady } from '../../chariot/horse'
import type { Pet } from './pet'
import { MAKERS, type PetId } from './makers'
import { cast, unpack, type Mould, type PackedShape } from './mould'

/** Moulds kept, the one used longest ago going first. */
const KEPT = 16
/** A worker that hasn't answered by now isn't going to: the pet is sculpted here instead. */
const PATIENCE_MS = 20_000
/** The same for the horses, which the rider themselves isn't there without. */
const TEAM_PATIENCE_MS = 6_000
const IDLE_MS = 10_000

/** What the worker sculpts: a pet, or the chariot's horses. */
export type Sculpted = PetId | 'team'

const moulds = new Map<string, Mould>()
const keyOf = (id: Sculpted, lite: boolean): string => (lite ? `${id}/lite` : id)
const keep = (key: string, m: Mould): void => {
  moulds.delete(key)
  moulds.set(key, m)
  for (const old of moulds.keys()) {
    if (moulds.size <= KEPT) break
    moulds.delete(old)
  }
}

export const pourPet = (id: PetId, lite: boolean): Pet => pourFrom(id, lite, MAKERS[id])

/** Something else out of a pet's mould: `make` asks for the shapes the pet does, in the same order. */
export function pourFrom<T>(id: PetId, lite: boolean, make: () => T): T {
  const key = keyOf(id, lite)
  const { made, mould } = cast(moulds.get(key) ?? null, lite, make)
  keep(key, mould)
  return made
}

let worker: Worker | null = null
let rest: ReturnType<typeof setTimeout> | undefined
const waiting = new Map<string, { promise: Promise<void>; done: () => void }>()

const settle = (key: string): void => {
  waiting.get(key)?.done()
  waiting.delete(key)
  clearTimeout(rest)
  if (!waiting.size) rest = setTimeout(stop, IDLE_MS)
}
function stop(): void {
  worker?.terminate()
  worker = null
  for (const key of [...waiting.keys()]) settle(key)
  clearTimeout(rest)
}
function start(): Worker {
  const w = new Worker(new URL('./sculpt-worker.ts', import.meta.url), { type: 'module' })
  w.onmessage = (e: MessageEvent<{ id: Sculpted; lite: boolean; shapes: PackedShape[] }>) => {
    const key = keyOf(e.data.id, e.data.lite)
    if (e.data.id === 'team') takeTeam(unpack(e.data.shapes))
    else keep(key, unpack(e.data.shapes))
    settle(key)
  }
  // no worker (its file gone after an update, say): whoever waits sculpts their own
  w.onerror = (e) => {
    console.warn('[pets] sculpting in the background failed', e.message)
    if (worker === w) stop()
  }
  return w
}

/** Settles once the pet can be put on without a wait. Never fails: at worst it's sculpted as it's put on. */
export function preparePet(id: string, lite: boolean): Promise<void> {
  if (!(id in MAKERS) || moulds.has(keyOf(id as PetId, lite))) return Promise.resolve()
  return sculpted(id as PetId, lite, PATIENCE_MS)
}

/** The same for what the rider rides: only the war chariot has anything to sculpt. */
export const prepareMount = (frame: BikeLook['frame']): Promise<void> =>
  frame === 'chariot' && !teamReady() ? sculpted('team', false, TEAM_PATIENCE_MS) : Promise.resolve()

function sculpted(id: Sculpted, lite: boolean, patience: number): Promise<void> {
  if (typeof Worker === 'undefined') return Promise.resolve()
  const key = keyOf(id, lite)
  const already = waiting.get(key)
  if (already) return already.promise
  try {
    worker ??= start()
    clearTimeout(rest)
    let done = (): void => undefined
    const promise = new Promise<void>((ok) => (done = ok))
    const late = setTimeout(() => settle(key), patience)
    waiting.set(key, { promise, done: () => (clearTimeout(late), done()) })
    worker.postMessage({ id, lite })
    return promise
  } catch (e) {
    console.warn('[pets] sculpting in the background is not possible', e)
    stop()
    return Promise.resolve()
  }
}
