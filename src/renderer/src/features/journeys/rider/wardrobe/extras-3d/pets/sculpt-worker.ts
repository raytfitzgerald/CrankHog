// Sculpts a pet, or the war chariot's horses, away from the page, which can take most of a second on a slow computer: only the shapes go back.
import { sculptTeam } from '../../chariot/horse'
import { MAKERS } from './makers'
import { cast, pack } from './mould'
import type { Sculpted } from './pour'

// the hides are painted on canvases too, though nothing here is ever drawn
;(globalThis as { document?: unknown }).document = { createElement: () => new OffscreenCanvas(1, 1) }

const port = globalThis as unknown as {
  onmessage: (e: MessageEvent<{ id: Sculpted; lite: boolean }>) => void
  postMessage: (m: unknown, move: ArrayBuffer[]) => void
}
port.onmessage = (e) => {
  const { id, lite } = e.data
  const { shapes, moved } = pack(id === 'team' ? sculptTeam() : cast(null, lite, MAKERS[id]).mould)
  port.postMessage({ id, lite, shapes }, moved)
}
