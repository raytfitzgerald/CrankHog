// The natural coach voices, as main runs them: the download (with progress for
// Settings), and the voice process that turns text into audio for the page.
import { rm } from 'node:fs/promises'
import type { NaturalVoicesStatus } from '@shared/ipc/contract'
import { downloadAll, hasAll, type DownloadFile, type Fetch } from './download'
import type { FromWorker, ToWorker } from './protocol'

/** The voice process as the service sees it (an Electron utilityProcess; a fake in tests). */
export interface VoiceProcess {
  post(msg: ToWorker): void
  onMessage(listener: (msg: FromWorker) => void): void
  onExit(listener: () => void): void
  kill(): void
}

export interface Timers {
  set(fn: () => void, ms: number): unknown
  clear(handle: unknown): void
}

export interface NaturalVoicesDeps {
  files: readonly DownloadFile[]
  /** userData/voices/<model folder> */
  dir: string
  runtimeDir: string
  fetch: Fetch
  spawn: () => VoiceProcess
  onStatus: (status: NaturalVoicesStatus) => void
  timers?: Timers
  /** CPU threads for the engine. */
  threads?: number
}

/** The voice process lets go of its memory (about 800 MB with the model loaded) after this long without a line. */
export const IDLE_STOP_MS = 5 * 60_000
/** A line that takes longer than this is given up on (the page falls back to a Mac voice). */
export const SAY_TIMEOUT_MS = 15_000
const PROGRESS_EVERY_MS = 250

const realTimers: Timers = { set: (fn, ms) => setTimeout(fn, ms), clear: (h) => clearTimeout(h as ReturnType<typeof setTimeout>) }

interface Pending {
  resolve: (r: { pcm: Float32Array; sampleRate: number }) => void
  reject: (e: Error) => void
  timer: unknown
}

export class NaturalVoices {
  private status: NaturalVoicesStatus
  private readonly total: number
  private readonly timers: Timers
  private download: AbortController | null = null
  private proc: { p: VoiceProcess; ready: Promise<void> } | null = null
  private pending = new Map<number, Pending>()
  private nextId = 1
  private idle: unknown = null

  constructor(private readonly deps: NaturalVoicesDeps) {
    this.total = deps.files.reduce((n, f) => n + f.size, 0)
    this.timers = deps.timers ?? realTimers
    this.status = { state: 'absent', totalBytes: this.total }
  }

  /** Looks at what's on disk. */
  async init(): Promise<NaturalVoicesStatus> {
    if (this.status.state === 'absent' && (await hasAll(this.deps.files, this.deps.dir))) this.set({ state: 'ready', totalBytes: this.total })
    return this.status
  }

  get(): NaturalVoicesStatus {
    return this.status
  }

  /** Starts or resumes the download; returns at once. */
  startDownload(): NaturalVoicesStatus {
    if (this.status.state === 'downloading' || this.status.state === 'ready') return this.status
    const abort = new AbortController()
    this.download = abort
    let received = 0
    let lastEmit = 0
    this.set({ state: 'downloading', receivedBytes: 0, totalBytes: this.total })
    downloadAll(this.deps.files, this.deps.dir, {
      fetch: this.deps.fetch,
      signal: abort.signal,
      onBytes: (n) => {
        received = n
        const now = Date.now()
        if (now - lastEmit >= PROGRESS_EVERY_MS) {
          lastEmit = now
          this.set({ state: 'downloading', receivedBytes: n, totalBytes: this.total })
        }
      },
    }).then(
      () => {
        if (this.download !== abort) return
        this.download = null
        this.set({ state: 'ready', totalBytes: this.total })
      },
      (err: unknown) => {
        if (this.download !== abort) return
        this.download = null
        this.set({ state: 'failed', error: err instanceof Error ? err.message : String(err), receivedBytes: received, totalBytes: this.total })
      },
    )
    return this.status
  }

  /** Stops a download, or deletes the voices. */
  async remove(): Promise<NaturalVoicesStatus> {
    this.download?.abort()
    this.download = null
    this.stopProcess()
    await rm(this.deps.dir, { recursive: true, force: true })
    this.set({ state: 'absent', totalBytes: this.total })
    return this.status
  }

  /** Makes one chunk of a line. Chunks are made in the order asked. */
  say(text: string, voice: string, speed: number): Promise<{ pcm: Float32Array; sampleRate: number }> {
    if (this.status.state !== 'ready') return Promise.reject(new Error('The natural voices aren’t downloaded'))
    const proc = this.ensureProcess()
    const id = this.nextId++
    return new Promise((resolve, reject) => {
      const timer = this.timers.set(() => this.settle(id, new Error('The natural voice took too long')), SAY_TIMEOUT_MS)
      this.pending.set(id, { resolve, reject, timer })
      // a line waits for the engine to load; one that fails to load fails every waiting line (see onExit)
      proc.ready.then(
        () => proc.p.post({ type: 'say', id, text, voice, speed }),
        (err: Error) => this.settle(id, err),
      )
    })
  }

  /** Forgets every chunk still waiting: the coach was cut off. */
  hush(): void {
    this.proc?.p.post({ type: 'hush' })
    for (const id of [...this.pending.keys()]) this.settle(id, new Error('hushed'))
  }

  /** Loads the engine ahead of the first line. */
  warm(): boolean {
    if (this.status.state !== 'ready') return false
    this.ensureProcess()
    return true
  }

  /** Does the engine load in this build? A short-lived process of its own, no model needed. */
  check(spawn: () => VoiceProcess = this.deps.spawn): Promise<{ ok: boolean; runtime: string | null; error: string | null }> {
    return new Promise((resolve) => {
      const p = spawn()
      const done = (r: { ok: boolean; runtime: string | null; error: string | null }) => {
        this.timers.clear(timer)
        p.kill()
        resolve(r)
      }
      const timer = this.timers.set(() => done({ ok: false, runtime: null, error: 'timeout' }), 10_000)
      p.onMessage((m) => {
        if (m.type === 'probe') done({ ok: true, runtime: m.runtime, error: null })
        else if (m.type === 'error') done({ ok: false, runtime: null, error: m.message })
      })
      p.onExit(() => done({ ok: false, runtime: null, error: 'the voice process quit' }))
      p.post({ type: 'probe', runtimeDir: this.deps.runtimeDir })
    })
  }

  dispose(): void {
    this.download?.abort()
    this.stopProcess()
  }

  private set(status: NaturalVoicesStatus): void {
    this.status = status
    this.deps.onStatus(status)
  }

  private ensureProcess(): { p: VoiceProcess; ready: Promise<void> } {
    this.touch()
    if (this.proc) return this.proc
    const p = this.deps.spawn()
    let ready!: { resolve: () => void; reject: (e: Error) => void }
    const proc = { p, ready: new Promise<void>((resolve, reject) => (ready = { resolve, reject })) }
    // nobody may be waiting on it yet (warm)
    proc.ready.catch(() => undefined)
    p.onMessage((m) => {
      if (m.type === 'ready') ready.resolve()
      else if (m.type === 'audio') this.settle(m.id, null, { pcm: m.pcm, sampleRate: m.sampleRate })
      else if (m.type === 'error' && m.id === null) {
        ready.reject(new Error(m.message))
        this.stopProcess()
      } else if (m.type === 'error' && m.id !== null) this.settle(m.id, new Error(m.message))
    })
    p.onExit(() => {
      if (this.proc !== proc) return
      this.proc = null
      ready.reject(new Error('The voice process quit'))
      for (const id of [...this.pending.keys()]) this.settle(id, new Error('The voice process quit'))
    })
    p.post({ type: 'init', runtimeDir: this.deps.runtimeDir, voicesDir: this.deps.dir, threads: this.deps.threads ?? 4 })
    this.proc = proc
    return proc
  }

  private settle(id: number, err: Error | null, audio?: { pcm: Float32Array; sampleRate: number }): void {
    const job = this.pending.get(id)
    if (!job) return
    this.pending.delete(id)
    this.timers.clear(job.timer)
    if (err) job.reject(err)
    else job.resolve(audio!)
    if (this.proc) this.touch()
  }

  /** Restarts the idle clock: the process goes after a while without lines. */
  private touch(): void {
    if (this.idle !== null) this.timers.clear(this.idle)
    this.idle = this.timers.set(() => {
      this.idle = null
      if (this.pending.size === 0) this.stopProcess()
      else this.touch()
    }, IDLE_STOP_MS)
  }

  private stopProcess(): void {
    const proc = this.proc
    this.proc = null
    for (const id of [...this.pending.keys()]) this.settle(id, new Error('The voice process stopped'))
    if (this.idle !== null) this.timers.clear(this.idle)
    this.idle = null
    proc?.p.kill()
  }
}
