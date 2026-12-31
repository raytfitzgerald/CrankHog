import { pack } from '../../../rider/wardrobe/extras-3d/pets/mould'
import { SHAPES, type Beast } from './shapes'

// Sculpts an animal away from the page, so meeting a herd never holds up a frame.

const port = globalThis as unknown as {
  onmessage: (e: MessageEvent<Beast>) => void
  postMessage: (m: unknown, move: ArrayBuffer[]) => void
}
port.onmessage = (e) => {
  const { shapes, moved } = pack([SHAPES[e.data]()])
  port.postMessage({ kind: e.data, shapes }, moved)
}
