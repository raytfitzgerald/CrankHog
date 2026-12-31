import { make, unpack, type PackedShape, type Shape, type ShapeAsk, type ShapeName } from './shapes'

/** Where the page asks for a big shape: made on another thread, or here where there isn't one. */
export class ShapeMaker {
  private worker: Worker | null = null
  private readonly waiting = new Map<number, { ask: ShapeAsk; got: (s: Shape) => void }>()
  private ids = 0
  private open = true
  /** Whether there's a thread to ask; found out the first time. */
  private alone = typeof Worker === 'undefined'

  ask(got: (s: Shape) => void, name: ShapeName, args: readonly number[] = []): void {
    const ask = { id: ++this.ids, name, args }
    this.waiting.set(ask.id, { ask, got })
    if (!this.worker && !this.alone) this.start()
    if (this.worker) this.worker.postMessage(ask)
    else this.here(ask)
  }

  get busy(): number {
    return this.waiting.size
  }

  private start(): void {
    try {
      const w = new Worker(new URL('./shapes-worker.ts', import.meta.url), { type: 'module' })
      w.onmessage = (e: MessageEvent<PackedShape>) => this.give(e.data.id, unpack(e.data))
      // its file gone after an update, say: the page makes them itself from here on
      w.onerror = (e) => {
        console.warn('[coast] making shapes in the background failed', e.message)
        w.terminate()
        this.worker = null
        this.alone = true
        for (const { ask } of this.waiting.values()) this.here(ask)
      }
      this.worker = w
    } catch (e) {
      console.warn('[coast] making shapes in the background is not possible', e)
      this.alone = true
    }
  }

  private here({ id, name, args }: ShapeAsk): void {
    setTimeout(() => {
      if (this.open && this.waiting.has(id)) this.give(id, make(name, args))
    }, 0)
  }

  private give(id: number, s: Shape): void {
    const w = this.waiting.get(id)
    this.waiting.delete(id)
    if (this.open) w?.got(s)
  }

  close(): void {
    this.open = false
    this.worker?.terminate()
    this.waiting.clear()
  }
}
