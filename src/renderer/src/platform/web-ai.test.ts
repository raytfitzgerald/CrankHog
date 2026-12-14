import { describe, expect, it, vi } from 'vitest'
import { AiAccountError, type AiAccountApi, type AiAccountStatus, type AiCall } from '@cloud/ai'
import { CUT_OFF, EMPTY_REPLY, PURPOSE_SYSTEM } from '@core/ai/purposes'
import type { AiResult } from '@core/ai/types'
import type { EventChannel, EventMap } from '@shared/ipc/contract'
import { NO_CLOUD, OLLAMA_HERE, SIGNED_OUT, notAllowed, webAiHandlers } from './web-ai'
import { aiConsentFor, setAiConsentGate } from './ai-consent'

const ready = (over: Partial<AiAccountStatus> = {}): AiAccountStatus => ({
  provider: 'anthropic',
  configured: true,
  model: 'claude-opus-5-5',
  keys: { anthropic: true, openai: false, grok: false },
  daily: { used: 2, cap: 300 },
  ...over,
})

/** CrankHog's AI server as the page sees it: `reply` answers each call, every call kept. */
function server(opts: { status?: () => AiAccountStatus; reply?: (c: AiCall, n: number, o: { signal?: AbortSignal; onDelta?: (t: string) => void }) => AiResult | Promise<AiResult> } = {}) {
  const calls: AiCall[] = []
  const api = {
    status: vi.fn(async () => (opts.status ?? ready)()),
    configure: vi.fn(async () => ready()),
    models: vi.fn(async () => ({ models: ['claude-opus-5-5'] })),
    call: vi.fn(async (c: AiCall, o: { signal?: AbortSignal; onDelta?: (t: string) => void } = {}) => {
      calls.push(c)
      return (opts.reply ?? (() => ({ text: ' Hill grind ', model: 'claude-opus-5-5' })))(c, calls.length - 1, o)
    }),
  }
  return { api: api as unknown as AiAccountApi & typeof api, calls }
}

function shim(api: AiAccountApi | null, opts: { signedIn?: boolean; consent?: (p: string) => Promise<boolean>; now?: () => number } = {}) {
  const fired: { event: EventChannel; payload: unknown }[] = []
  const fire = <E extends EventChannel>(event: E, payload: EventMap[E]) => void fired.push({ event, payload })
  let signedIn = opts.signedIn ?? true
  const consent = vi.fn(opts.consent ?? (async () => true))
  const ai = webAiHandlers({ api: () => api, signedIn: () => signedIn, account: () => (signedIn ? 'user-ray' : null), deviceId: () => 'device-1', fire, consent, ...(opts.now ? { now: opts.now } : {}) })
  return {
    h: ai.handlers,
    fired,
    consent,
    signOut: () => {
      signedIn = false
      ai.signedInChanged()
    },
  }
}

const endOf = async (fired: { event: EventChannel; payload: unknown }[]) => {
  await vi.waitFor(() => expect(fired.some((f) => f.event === 'ai.stream.end')).toBe(true))
  return fired.find((f) => f.event === 'ai.stream.end')!.payload
}

describe('AI in the web and iPhone apps: before anything goes', () => {
  it('needs a CrankHog account, and says so', async () => {
    const { h } = shim(server().api, { signedIn: false })
    expect(await h['ai.complete']({ purpose: 'ride-title', input: 'x' })).toEqual({ ok: false, error: SIGNED_OUT, code: 'not-configured' })
    expect(await h['ai.status']({})).toEqual({ provider: null, configured: false, model: null, keys: { anthropic: false, openai: false, grok: false }, breakerOpen: false })
    expect(await shim(null).h['ai.structured']({ purpose: 'ride-title', input: 'x' })).toEqual({ ok: false, error: NO_CLOUD, code: 'not-configured' })
  })

  it('sends nothing until the rider allows the provider their account names', async () => {
    const { api, calls } = server()
    const { h, consent } = shim(api, { consent: async () => false })
    expect(await h['ai.complete']({ purpose: 'ride-title', input: 'x' })).toEqual({ ok: false, error: notAllowed('anthropic'), code: 'not-configured' })
    expect(consent).toHaveBeenCalledWith('anthropic')
    expect(calls).toEqual([])
  })

  it('makes the call once allowed, as the Mac would: the purpose’s prompt, the reply trimmed', async () => {
    const { api, calls } = server()
    const { h } = shim(api)
    expect(await h['ai.complete']({ purpose: 'ride-title', input: 'A hilly ride' })).toEqual({ ok: true, text: 'Hill grind', model: 'claude-opus-5-5' })
    expect(calls[0]).toMatchObject({ provider: 'anthropic', purpose: 'ride-title', stream: false, system: PURPOSE_SYSTEM['ride-title'], messages: [{ role: 'user', content: 'A hilly ride' }] })
  })

  it('asks about the new provider when the account names another one (changed on the Mac), and sends there only then', async () => {
    let status = ready()
    const { api, calls } = server({
      status: () => status,
      reply: (c, n) => {
        if (n === 0) {
          status = ready({ provider: 'openai', keys: { anthropic: true, openai: true, grok: false }, model: 'gpt-5.5' })
          throw new AiAccountError('Your AI provider changed.', 'not-configured', 409, true)
        }
        return { text: `from ${c.provider}`, model: 'gpt-5.5' }
      },
    })
    const { h, consent } = shim(api)
    expect(await h['ai.complete']({ purpose: 'ride-title', input: 'x' })).toEqual({ ok: true, text: 'from openai', model: 'gpt-5.5' })
    expect(consent.mock.calls.map((c) => c[0])).toEqual(['anthropic', 'openai'])
    expect(calls.map((c) => c.provider)).toEqual(['anthropic', 'openai'])
  })

  it('says what’s missing: AI off, Ollama (the Mac’s), no key', async () => {
    const off = shim(server({ status: () => ready({ provider: null, configured: false, model: null }) }).api)
    expect(await off.h['ai.complete']({ purpose: 'ride-title', input: 'x' })).toMatchObject({ ok: false, error: 'AI is turned off. Pick a provider in Settings → AI.' })
    const ollama = shim(server({ status: () => ready({ provider: 'ollama', configured: false, keys: { anthropic: false, openai: false, grok: false } }) }).api)
    expect(await ollama.h['ai.complete']({ purpose: 'ride-title', input: 'x' })).toMatchObject({ ok: false, error: OLLAMA_HERE })
    expect(await ollama.h['ai.models']({ provider: 'ollama' })).toEqual({ models: [], error: OLLAMA_HERE })
    const noKey = shim(server({ status: () => ready({ configured: false, keys: { anthropic: false, openai: false, grok: false } }) }).api)
    expect(await noKey.h['ai.complete']({ purpose: 'ride-title', input: 'x' })).toMatchObject({ ok: false, error: 'Add your Anthropic API key in Settings → AI' })
  })
})

describe('AI in the web and iPhone apps: settings', () => {
  it('sends a typed key and model to the account, never Ollama or its host', async () => {
    const { api } = server()
    const { h } = shim(api)
    expect(await h['ai.configure']({ provider: 'openai', apiKey: 'sk-key-123456', model: 'gpt-5.5' })).toMatchObject({ provider: 'anthropic', daily: { used: 2, cap: 300 } })
    expect(api.configure).toHaveBeenCalledWith({ provider: 'openai', apiKey: 'sk-key-123456', model: 'gpt-5.5' }, 'device-1')
    await h['ai.configure']({ provider: 'ollama', ollamaHost: 'http://127.0.0.1:11434' })
    expect(api.configure).toHaveBeenCalledTimes(1)
  })

  it('forgets what it knew of one account’s AI when another signs in', async () => {
    const { api } = server()
    const s = shim(api)
    await s.h['ai.status']({})
    await s.h['ai.status']({})
    expect(api.status).toHaveBeenCalledTimes(1)
    s.signOut()
    expect(await s.h['ai.status']({})).toMatchObject({ provider: null })
  })
})

describe('AI in the web and iPhone apps: structured answers', () => {
  it('gives the model one chance to put a wrong answer right, as the Mac does', async () => {
    const { api, calls } = server({ reply: (_c, n) => ({ text: n === 0 ? '{"nope":1}' : '{"title":"Hill grind","description":"Up and over."}', model: 'claude-opus-5-5' }) })
    const { h } = shim(api)
    expect(await h['ai.structured']({ purpose: 'ride-title', input: 'A hilly ride' })).toEqual({ ok: true, value: { title: 'Hill grind', description: 'Up and over.' }, model: 'claude-opus-5-5' })
    expect(calls).toHaveLength(2)
    expect(calls[0]!.format).toMatchObject({ name: 'ride_title' })
    expect(calls[1]!.messages).toEqual([
      { role: 'user', content: 'A hilly ride' },
      { role: 'assistant', content: '{"nope":1}' },
      { role: 'user', content: expect.stringContaining('That JSON did not match the required schema') },
    ])
  })

  it('gives up after the second wrong answer', async () => {
    const { h } = shim(server({ reply: () => ({ text: 'not json', model: 'm' }) }).api)
    expect(await h['ai.structured']({ purpose: 'ride-title', input: 'x' })).toEqual({ ok: false, error: 'The AI returned output that did not match the expected format', code: 'invalid-output' })
  })
})

describe('AI in the web and iPhone apps: streams', () => {
  it('fires the text as it comes and the coach’s calls at the end, as main does', async () => {
    const { api, calls } = server({
      reply: (_c, _n, o) => {
        o.onDelta?.('Nice ')
        o.onDelta?.('week.')
        return { text: 'Nice week.', model: 'claude-opus-5-5', toolCalls: [{ name: 'propose_changes', input: { a: 1 } }] }
      },
    })
    const { h, fired } = shim(api)
    expect(h['ai.stream.start']({ streamId: 'stream-1', purpose: 'chat', messages: [{ role: 'user', content: 'How was my week?' }] })).toEqual({ ok: true })
    expect(await endOf(fired)).toEqual({ streamId: 'stream-1', text: 'Nice week.', error: null, code: null, model: 'claude-opus-5-5', toolCalls: [{ name: 'propose_changes', input: { a: 1 } }] })
    expect(fired.filter((f) => f.event === 'ai.stream.delta').map((f) => f.payload)).toEqual([
      { streamId: 'stream-1', text: 'Nice ' },
      { streamId: 'stream-1', text: 'week.' },
    ])
    expect(calls[0]).toMatchObject({ stream: true, purpose: 'chat' })
    expect(calls[0]!.tools?.length).toBeGreaterThan(0)
  })

  it('says an empty reply is empty, and one cut off before a word was cut off', async () => {
    const empty = shim(server({ reply: () => ({ text: ' ', model: 'm' }) }).api)
    empty.h['ai.stream.start']({ streamId: 'stream-1', purpose: 'chat', messages: [{ role: 'user', content: 'x' }] })
    expect(await endOf(empty.fired)).toMatchObject({ text: null, error: EMPTY_REPLY, code: 'invalid-output' })
    const cut = shim(server({ reply: () => ({ text: '', model: 'm', cutOff: true }) }).api)
    cut.h['ai.stream.start']({ streamId: 'stream-2', purpose: 'chat', messages: [{ role: 'user', content: 'x' }] })
    expect(await endOf(cut.fired)).toMatchObject({ error: CUT_OFF })
  })

  it('cancels a stream the rider stops', async () => {
    let seen: AbortSignal | undefined
    const { api } = server({
      reply: (_c, _n, o) =>
        new Promise((_, reject) => {
          seen = o.signal
          o.signal!.addEventListener('abort', () => reject(new AiAccountError('Cancelled', 'cancelled', 0)))
        }),
    })
    const { h, fired } = shim(api)
    h['ai.stream.start']({ streamId: 'stream-1', purpose: 'chat', messages: [{ role: 'user', content: 'x' }] })
    await vi.waitFor(() => expect(seen).toBeDefined())
    h['ai.stream.cancel']({ streamId: 'stream-1' })
    expect(await endOf(fired)).toMatchObject({ code: 'cancelled' })
  })
})

describe('AI in the web and iPhone apps: a failing provider', () => {
  it('pauses in-ride calls after three failures, but never the plan reads the rider watches', async () => {
    let t = 1_000_000
    const { api, calls } = server({
      reply: () => {
        throw new AiAccountError('Anthropic error 500: boom', 'provider', 200)
      },
    })
    const { h } = shim(api, { now: () => t })
    for (let i = 0; i < 3; i++) expect(await h['ai.complete']({ purpose: 'ride-title', input: 'x' })).toMatchObject({ ok: false, code: 'provider' })
    expect(await h['ai.complete']({ purpose: 'ride-title', input: 'x' })).toMatchObject({ ok: false, code: 'circuit-open' })
    expect((await h['ai.status']({})).breakerOpen).toBe(true)
    expect(calls).toHaveLength(3)
    expect(await h['ai.structured']({ purpose: 'plan-import', input: 'x' })).toMatchObject({ code: 'provider' })
    expect(calls).toHaveLength(4)
    t += 5 * 60_000
    expect(await h['ai.complete']({ purpose: 'ride-title', input: 'x' })).toMatchObject({ code: 'provider' })
  })

  it('never counts a refusal of consent as a failure', async () => {
    const { h } = shim(server().api, { consent: async () => false })
    for (let i = 0; i < 5; i++) await h['ai.complete']({ purpose: 'ride-title', input: 'x' })
    expect((await h['ai.status']({})).breakerOpen).toBe(false)
  })
})

describe('the consent gate', () => {
  it('is a no until the app puts the question up, then asks once for two calls at once', async () => {
    expect(await aiConsentFor('anthropic')).toBe(false)
    let answer: (yes: boolean) => void = () => undefined
    const ask = vi.fn(() => new Promise<boolean>((r) => (answer = r)))
    const off = setAiConsentGate({ allowed: async () => false, ask })
    const a = aiConsentFor('anthropic')
    const b = aiConsentFor('anthropic')
    await vi.waitFor(() => expect(ask).toHaveBeenCalledTimes(1))
    answer(true)
    expect(await Promise.all([a, b])).toEqual([true, true])
    off()
    expect(await aiConsentFor('anthropic')).toBe(false)
  })
})
