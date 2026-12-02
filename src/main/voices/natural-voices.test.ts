import { createHash } from 'node:crypto'
import { mkdtemp, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { NaturalVoicesStatus } from '@shared/ipc/contract'
import type { DownloadFile, Fetch } from './download'
import { IDLE_STOP_MS, NaturalVoices, SAY_TIMEOUT_MS, type NaturalVoicesDeps, type Timers, type VoiceProcess } from './natural-voices'
import type { FromWorker, ToWorker } from './protocol'

class FakeProcess implements VoiceProcess {
  static made: FakeProcess[] = []
  sent: ToWorker[] = []
  killed = false
  private message: ((m: FromWorker) => void) | null = null
  private exit: (() => void) | null = null
  constructor() {
    FakeProcess.made.push(this)
  }
  post(msg: ToWorker) {
    this.sent.push(msg)
  }
  onMessage(l: (m: FromWorker) => void) {
    this.message = l
  }
  onExit(l: () => void) {
    this.exit = l
  }
  kill() {
    this.killed = true
  }
  reply(m: FromWorker) {
    this.message?.(m)
  }
  quit() {
    this.exit?.()
  }
  says() {
    return this.sent.filter((m): m is Extract<ToWorker, { type: 'say' }> => m.type === 'say')
  }
}

/** Timers run only when told to. */
class FakeTimers implements Timers {
  private next = 1
  private due = new Map<number, { fn: () => void; ms: number }>()
  set(fn: () => void, ms: number) {
    const id = this.next++
    this.due.set(id, { fn, ms })
    return id
  }
  clear(h: unknown) {
    this.due.delete(h as number)
  }
  fire(ms: number) {
    for (const [id, t] of [...this.due]) {
      if (t.ms === ms) {
        this.due.delete(id)
        t.fn()
      }
    }
  }
}

const flush = () => new Promise((r) => setTimeout(r, 0))
const body = Buffer.from('a tiny model')
const FILE: DownloadFile = { path: 'model.onnx', url: 'https://example.test/model.onnx', sha256: createHash('sha256').update(body).digest('hex'), size: body.length }
const fetch: Fetch = async () => ({
  ok: true,
  status: 200,
  body: new ReadableStream<Uint8Array>({
    start(c) {
      c.enqueue(new Uint8Array(body))
      c.close()
    },
  }),
})

let dir: string
let statuses: NaturalVoicesStatus[]
let timers: FakeTimers
const make = (deps: Partial<NaturalVoicesDeps> = {}) =>
  new NaturalVoices({ files: [FILE], dir, runtimeDir: '/rt', fetch, spawn: () => new FakeProcess(), onStatus: (s) => statuses.push(s), timers, ...deps })

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'crankhog-voices-'))
  statuses = []
  timers = new FakeTimers()
  FakeProcess.made = []
})
afterEach(async () => {
  await rm(dir, { recursive: true, force: true })
})

async function readyVoices(deps: Partial<NaturalVoicesDeps> = {}): Promise<NaturalVoices> {
  await writeFile(join(dir, 'model.onnx'), body)
  const v = make(deps)
  await v.init()
  return v
}

/** A bigger file, served in two halves: the first at once, the rest only to a request for it (a resume). */
const BIG = Buffer.from(Array.from({ length: 4000 }, (_, i) => i % 251))
const BIG_FILE: DownloadFile = { path: 'model.onnx', url: 'https://example.test/big.onnx', sha256: createHash('sha256').update(BIG).digest('hex'), size: BIG.length }
function stallingServer() {
  const ranges: (string | undefined)[] = []
  const fetch: Fetch = async (_url, init) => {
    ranges.push(init.headers['Range'])
    const from = Number(/^bytes=(\d+)-$/.exec(init.headers['Range'] ?? '')?.[1] ?? 0)
    const body = new ReadableStream<Uint8Array>({
      start(c) {
        if (from > 0) {
          c.enqueue(new Uint8Array(BIG.subarray(from)))
          c.close()
          return
        }
        // half, then nothing until the download is stopped
        c.enqueue(new Uint8Array(BIG.subarray(0, 1500)))
        init.signal?.addEventListener('abort', () => c.error(new Error('aborted')))
      },
    })
    return { ok: true, status: from > 0 ? 206 : 200, body }
  }
  return { fetch, ranges }
}

describe('NaturalVoices: the download', () => {
  it('is absent until downloaded, then ready', async () => {
    const v = make()
    expect(await v.init()).toEqual({ state: 'absent', totalBytes: body.length })
    expect(v.startDownload().state).toBe('downloading')
    await vi.waitFor(() => expect(v.get()).toEqual({ state: 'ready', totalBytes: body.length }))
    expect(statuses.map((s) => s.state)).toContain('ready')
  })

  it('finds voices already on disk', async () => {
    const v = await readyVoices()
    expect(v.get().state).toBe('ready')
  })

  it('removes them, folder and all', async () => {
    const v = await readyVoices()
    expect((await v.remove()).state).toBe('absent')
    await expect(readdir(dir)).rejects.toThrow()
  })

  it('stops a download, keeping what it got, and the next one picks up from there', async () => {
    const { fetch, ranges } = stallingServer()
    const v = make({ files: [BIG_FILE], fetch })
    await v.init()
    v.startDownload()
    await vi.waitFor(() => expect(v.get()).toMatchObject({ state: 'downloading', receivedBytes: 1500 }))
    expect(await v.stopDownload()).toEqual({ state: 'absent', totalBytes: 4000, receivedBytes: 1500 })
    expect((await stat(join(dir, 'model.onnx.part'))).size).toBe(1500)
    // after a relaunch too
    expect(await make({ files: [BIG_FILE], fetch }).init()).toEqual({ state: 'absent', totalBytes: 4000, receivedBytes: 1500 })
    expect(v.startDownload()).toEqual({ state: 'downloading', receivedBytes: 1500, totalBytes: 4000 })
    await vi.waitFor(() => expect(v.get()).toEqual({ state: 'ready', totalBytes: 4000 }))
    expect(ranges).toEqual([undefined, 'bytes=1500-'])
  })

  it('removes a download under way, part-downloaded files and all', async () => {
    const { fetch } = stallingServer()
    const v = make({ files: [BIG_FILE], fetch })
    await v.init()
    v.startDownload()
    await vi.waitFor(() => expect(v.get()).toMatchObject({ receivedBytes: 1500 }))
    expect(await v.remove()).toEqual({ state: 'absent', totalBytes: 4000 })
    await expect(readdir(dir)).rejects.toThrow()
  })

  it('says why a download failed', async () => {
    const v = new NaturalVoices({ files: [FILE], dir, runtimeDir: '/rt', fetch: async () => ({ ok: false, status: 503, body: null }), spawn: () => new FakeProcess(), onStatus: () => undefined, timers })
    await v.init()
    v.startDownload()
    await vi.waitFor(() => expect(v.get()).toMatchObject({ state: 'failed', error: 'model.onnx: the server answered 503' }))
  })
})

describe('NaturalVoices: saying lines', () => {
  it('refuses until the voices are here', async () => {
    const v = make()
    await v.init()
    await expect(v.say('Go', 'af_heart', 1)).rejects.toThrow(/downloaded/)
    expect(FakeProcess.made).toHaveLength(0)
  })

  it('starts one process, waits for its engine, then makes lines in order', async () => {
    const v = await readyVoices()
    const a = v.say('One.', 'am_fenrir', 1.1)
    const b = v.say('Two.', 'am_fenrir', 1.1)
    const p = FakeProcess.made[0]!
    expect(FakeProcess.made).toHaveLength(1)
    expect(p.sent[0]).toMatchObject({ type: 'init', runtimeDir: '/rt', voicesDir: dir })
    expect(p.says()).toEqual([])
    p.reply({ type: 'ready' })
    await flush()
    expect(p.says().map((m) => m.text)).toEqual(['One.', 'Two.'])
    const [first, second] = p.says()
    p.reply({ type: 'audio', id: first!.id, pcm: new Float32Array([0.1]), sampleRate: 24000 })
    p.reply({ type: 'audio', id: second!.id, pcm: new Float32Array([0.2]), sampleRate: 24000 })
    expect((await a).pcm[0]).toBeCloseTo(0.1)
    expect((await b).sampleRate).toBe(24000)
  })

  it('fails every waiting line when the engine fails to load, says so, and stays off until a retry', async () => {
    const v = await readyVoices()
    const a = v.say('One.', 'am_fenrir', 1)
    FakeProcess.made[0]!.reply({ type: 'error', id: null, message: "phonemizer-1.2.1.cjs doesn't match its checksum" })
    await expect(a).rejects.toThrow('checksum')
    expect(FakeProcess.made[0]!.killed).toBe(true)
    expect(v.get()).toEqual({ state: 'error', error: "phonemizer-1.2.1.cjs doesn't match its checksum", totalBytes: body.length })
    expect(statuses.at(-1)?.state).toBe('error')
    // no new process for every line, nor for Settings warming up
    await expect(v.say('Two.', 'am_fenrir', 1)).rejects.toThrow('checksum')
    expect(v.warm()).toBe(false)
    expect(FakeProcess.made).toHaveLength(1)
    // a ride starting, or Try again
    expect(v.warm(true)).toBe(true)
    expect(v.get()).toEqual({ state: 'ready', totalBytes: body.length })
    expect(FakeProcess.made).toHaveLength(2)
  })

  it('counts a process that quits while loading as the engine failing', async () => {
    const v = await readyVoices()
    const a = v.say('One.', 'am_fenrir', 1)
    FakeProcess.made[0]!.quit()
    await expect(a).rejects.toThrow('quit while loading')
    expect(v.get().state).toBe('error')
  })

  it('fails a line the process dropped when it quit, and starts it again for the next', async () => {
    const v = await readyVoices()
    const a = v.say('One.', 'am_fenrir', 1)
    FakeProcess.made[0]!.reply({ type: 'ready' })
    await flush()
    FakeProcess.made[0]!.quit()
    await expect(a).rejects.toThrow(/quit/)
    expect(v.get().state).toBe('ready')
    void v.say('Two.', 'am_fenrir', 1).catch(() => undefined)
    expect(FakeProcess.made).toHaveLength(2)
  })

  it('starts the process afresh when its engine gets stuck on a line', async () => {
    const v = await readyVoices()
    const a = v.say('One.', 'am_fenrir', 1)
    const stuck = FakeProcess.made[0]!
    stuck.reply({ type: 'ready' })
    await flush()
    const b = v.say('Two.', 'am_fenrir', 1)
    timers.fire(SAY_TIMEOUT_MS)
    await expect(a).rejects.toThrow('took too long')
    await expect(b).rejects.toThrow()
    expect(stuck.killed).toBe(true)
    // loading again already, so the next line isn't slow
    expect(FakeProcess.made).toHaveLength(2)
    const fresh = FakeProcess.made[1]!
    expect(fresh.sent[0]).toMatchObject({ type: 'init' })
    expect(v.get().state).toBe('ready')
    const c = v.say('Three.', 'am_fenrir', 1)
    fresh.reply({ type: 'ready' })
    await flush()
    expect(stuck.says().map((m) => m.text)).toEqual(['One.', 'Two.'])
    expect(fresh.says().map((m) => m.text)).toEqual(['Three.'])
    fresh.reply({ type: 'audio', id: fresh.says()[0]!.id, pcm: new Float32Array([0.3]), sampleRate: 24000 })
    expect((await c).pcm[0]).toBeCloseTo(0.3)
  })

  it('counts an engine still loading when a line gives up as failing to load', async () => {
    const v = await readyVoices()
    const a = v.say('One.', 'am_fenrir', 1)
    timers.fire(SAY_TIMEOUT_MS)
    await expect(a).rejects.toThrow('took too long to load')
    expect(FakeProcess.made[0]!.killed).toBe(true)
    expect(FakeProcess.made).toHaveLength(1)
    expect(v.get()).toMatchObject({ state: 'error', error: 'The voice engine took too long to load' })
  })

  it('forgets waiting lines when hushed', async () => {
    const v = await readyVoices()
    const a = v.say('One.', 'am_fenrir', 1)
    v.hush()
    await expect(a).rejects.toThrow('hushed')
    expect(FakeProcess.made[0]!.sent.at(-1)).toEqual({ type: 'hush' })
  })

  it('lets the process go after a while without lines', async () => {
    const v = await readyVoices()
    const p = FakeProcess.made[0] ?? (v.warm(), FakeProcess.made[0]!)
    expect(p.killed).toBe(false)
    timers.fire(IDLE_STOP_MS)
    expect(p.killed).toBe(true)
  })

  it('keeps the process through a quiet stretch of a ride, and lets it go once the ride is over', async () => {
    let riding = true
    const v = await readyVoices({ riding: () => riding })
    v.warm(true)
    const p = FakeProcess.made[0]!
    timers.fire(IDLE_STOP_MS)
    timers.fire(IDLE_STOP_MS)
    expect(p.killed).toBe(false)
    riding = false
    timers.fire(IDLE_STOP_MS)
    expect(p.killed).toBe(true)
  })
})

describe('NaturalVoices: check', () => {
  it('reports the engine version from a probe process', async () => {
    const v = make()
    const probe = new FakeProcess()
    const result = v.check(() => probe)
    expect(probe.sent).toEqual([{ type: 'probe', runtimeDir: '/rt' }])
    probe.reply({ type: 'probe', runtime: '1.31.1' })
    expect(await result).toEqual({ ok: true, runtime: '1.31.1', error: null })
    expect(probe.killed).toBe(true)
  })
})
