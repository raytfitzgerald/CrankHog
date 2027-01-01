// Sculpts the canyon's animals away from the page: a horse takes a quarter of a second on a slow computer.
import type { Animal } from '@core/nature/rustback'
import { beast, type BeastShape } from './beast-shapes'

export interface Sculpted {
  kind: Animal
  near: BeastShape
  far: BeastShape
}

const port = globalThis as unknown as { onmessage: (e: MessageEvent<Animal>) => void; postMessage: (m: Sculpted, move: ArrayBuffer[]) => void }
port.onmessage = ({ data: kind }) => {
  const [near, far] = [beast(kind, true), beast(kind, false)]
  port.postMessage({ kind, near, far }, [near, far].flatMap((s) => [s.pos.buffer, s.nor.buffer, s.col.buffer, s.bend.buffer, s.index.buffer]))
}
