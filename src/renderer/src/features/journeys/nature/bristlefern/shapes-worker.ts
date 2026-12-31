import { pack, type ShapeAsk } from './shapes'

const here = self as unknown as { onmessage: ((e: MessageEvent<ShapeAsk>) => void) | null; postMessage: (m: unknown, handOver: Transferable[]) => void }
here.onmessage = (e) => {
  const { packed, handOver } = pack(e.data)
  here.postMessage(packed, handOver)
}
