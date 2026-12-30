import { landServer, type LandAsk } from './land-server'

// The country's ground, worked out on a thread of its own.
const here = self as unknown as { onmessage: ((e: MessageEvent<LandAsk>) => void) | null; postMessage: (m: unknown, handOver: Transferable[]) => void }
const answer = landServer((r, handOver) => here.postMessage(r, handOver))
here.onmessage = (e) => answer(e.data)
