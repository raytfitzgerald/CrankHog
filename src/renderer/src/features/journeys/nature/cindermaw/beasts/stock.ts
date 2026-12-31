import type * as THREE from 'three'
import { unpack, type PackedShape } from '../../../rider/wardrobe/extras-3d/pets/mould'
import type { Beast } from './shapes'

const KINDS: readonly Beast[] = ['frigate', 'crab', 'dolphin', 'macaw', 'boar', 'piglet', 'iguana', 'turtle']

/** Has every animal sculpted in the background, handing each over as it's done. Returns what stops it. */
export function stockIsland(got: (kind: Beast, shape: THREE.BufferGeometry) => void): () => void {
  let stopped = false
  let worker: Worker | null = null
  const left = new Set(KINDS)
  const stop = () => {
    stopped = true
    worker?.terminate()
    worker = null
  }
  // with no worker (its file gone after an update, say) they're sculpted here, one at a time
  const here = async () => {
    worker?.terminate()
    worker = null
    const { SHAPES } = await import('./shapes')
    for (const kind of left) {
      await new Promise((ok) => setTimeout(ok, 400))
      if (stopped) return
      got(kind, SHAPES[kind]())
    }
  }
  const instead = () => {
    here().catch((e: unknown) => console.warn('[island] no animals', e))
  }
  if (typeof Worker === 'undefined') return stop
  try {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (e: MessageEvent<{ kind: Beast; shapes: PackedShape[] }>) => {
      if (stopped) return
      left.delete(e.data.kind)
      got(e.data.kind, unpack(e.data.shapes)[0]!)
      if (!left.size) stop()
    }
    worker.onerror = () => {
      if (!stopped && worker) instead()
    }
    for (const kind of KINDS) worker.postMessage(kind)
  } catch {
    instead()
  }
  return stop
}
