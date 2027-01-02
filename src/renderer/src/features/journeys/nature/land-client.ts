import type { CountryHour, RoadPath } from '@core/nature'
import { landServer, type LandAsk, type LandReply } from './land-server'
import bristlefernUrl from './bristlefern-coast.land?url'
import everestUrl from './everest.land?url'
import cindermawUrl from './cindermaw-island.land?url'
import rustbackUrl from './rustback-canyon.land?url'
import rustbackRockUrl from './rustback-canyon.rock?url'
import tuskhornUrl from './tuskhorn-loop.land?url'

// Where the page asks for a country's ground: the worker that works it out, and
// the file it's worked out from.

const FILES: Readonly<Record<string, string>> = { 'tuskhorn-loop': tuskhornUrl, 'bristlefern-coast': bristlefernUrl, 'rustback-canyon': rustbackUrl, 'cindermaw-island': cindermawUrl, everest: everestUrl }
/** What a country's own scenery is built from, for one that has any. */
const ROCKS: Readonly<Record<string, string>> = { 'rustback-canyon': rustbackRockUrl }

export async function unzipped(url: string): Promise<Uint8Array<ArrayBuffer>> {
  const got = await fetch(url)
  if (!got.ok || !got.body) throw new Error(`Land file: ${got.status}`)
  const bytes = new Uint8Array(await got.arrayBuffer())
  // some servers unzip a file on its way out: only what still has gzip's mark is zipped
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
}

export interface LandClient {
  ask: (a: LandAsk) => void
  close: () => void
}

/** Loads a country and answers `heard` from then on. Rejects when its file can't be had. */
export async function openLand(courseId: string, road: RoadPath, hour: CountryHour, heard: (r: LandReply) => void, gotRock: (file: Uint8Array) => void = () => {}): Promise<LandClient> {
  const url = FILES[courseId]
  if (!url) throw new Error(`No land for ${courseId}`)
  const rockUrl = ROCKS[courseId]
  const [file, rock] = await Promise.all([unzipped(url), rockUrl ? unzipped(rockUrl) : undefined])
  if (rock) gotRock(rock)
  const load: LandAsk = { type: 'load', courseId, file, rock, road, hour }
  let open = true
  const say = (r: LandReply) => {
    if (open) heard(r)
  }
  /** On the page itself, an ask at a time between frames. */
  const here = (): LandClient => {
    const answer = landServer(say)
    const queue: LandAsk[] = [load]
    let busy = false
    const next = () => {
      const a = open ? queue.shift() : undefined
      busy = !!a
      if (!a) return
      answer(a)
      setTimeout(next, 4)
    }
    setTimeout(next, 0)
    return {
      ask: (a) => {
        queue.push(a)
        if (!busy) setTimeout(next, 0)
      },
      close: () => (open = false),
    }
  }
  if (typeof Worker === 'undefined') return here()
  let worker: Worker
  try {
    worker = new Worker(new URL('./land-worker.ts', import.meta.url), { type: 'module' })
  } catch {
    return here()
  }
  // one that never starts (blocked, or its file gone in a new build): nothing else is asked before it answers the load
  let started = false
  let instead: LandClient | null = null
  worker.onmessage = (e: MessageEvent<LandReply>) => {
    started = true
    say(e.data)
  }
  worker.onerror = () => {
    if (started || instead) return
    worker.terminate()
    instead = here()
  }
  worker.postMessage(load)
  return {
    ask: (a) => (instead ? instead.ask(a) : worker.postMessage(a)),
    close: () => {
      open = false
      instead?.close()
      worker.terminate()
    },
  }
}
