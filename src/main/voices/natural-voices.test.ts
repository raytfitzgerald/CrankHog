import { createHash } from 'node:crypto'
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { NaturalVoicesStatus } from '@shared/ipc/contract'
import type { DownloadFile, Fetch } from './download'
import { IDLE_STOP_MS, NaturalVoices, type Timers, type VoiceProcess } from './natural-voices'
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
const make = () =>
  new NaturalVoices({ files: [FILE], dir, runtimeDir: '/rt', fetch, spawn: () => new FakeProcess(), onStatus: (s) => statuses.push(s), timers })

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'crankhog-voices-'))
  statuses = []
  timers = new FakeTimers()
  FakeProcess.made = []
})
afterEach(async () => {
  await rm(dir, { recursive: true, force: true })
})

async function readyVoices(): Promise<NaturalVoices> {
  await writeFile(join(dir, 'model.onnx'), body)
  const v = make()
  await v.init()
  return v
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

  it('fails every waiting line when the engine fails to load, and tries afresh next time', async () => {
    const v = await readyVoices()
    const a = v.say('One.', 'am_fenrir', 1)
    FakeProcess.made[0]!.reply({ type: 'error', id: null, message: 'bad model' })
    await expect(a).rejects.toThrow()
    expect(FakeProcess.made[0]!.killed).toBe(true)
    void v.say('Two.', 'am_fenrir', 1).catch(() => undefined)
    expect(FakeProcess.made).toHaveLength(2)
  })

  it('fails a line the process dropped when it quit', async () => {
    const v = await readyVoices()
    const a = v.say('One.', 'am_fenrir', 1)
    FakeProcess.made[0]!.quit()
    await expect(a).rejects.toThrow(/quit/)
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
