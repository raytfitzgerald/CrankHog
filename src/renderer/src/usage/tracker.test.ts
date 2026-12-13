import { describe, expect, it, vi } from 'vitest'
import { BACK_OFF_MS, UsageTracker } from './tracker'

const setup = (opts: { enabled?: boolean; fail?: string | null } = {}) => {
  let enabled = opts.enabled ?? true
  let fail = opts.fail ?? null
  let now = 1_000
  const sent: { name: string; props: Record<string, unknown> }[][] = []
  const send = vi.fn(async (events: { name: string; props: Record<string, unknown> }[]) => {
    if (fail) throw new Error(fail)
    sent.push(events.map((e) => ({ name: e.name, props: e.props })))
    return events.length
  })
  const t = new UsageTracker({ enabled: () => enabled, send, now: () => now })
  return {
    t,
    send,
    sent,
    setEnabled: (v: boolean) => (enabled = v),
    setFail: (v: string | null) => (fail = v),
    tick: (ms: number) => (now += ms),
  }
}

describe('UsageTracker', () => {
  it('sends what waits in batches of 50, cleaned', async () => {
    const { t, sent } = setup()
    t.track('shop.look', { item: 'hat-crown', price: 900 })
    for (let i = 0; i < 60; i++) t.track('ride.end', { min: i })
    await t.flush()
    expect(sent.map((b) => b.length)).toEqual([50, 11])
    expect(sent[0]![0]).toEqual({ name: 'shop.look', props: { item: 'hat-crown' } })
    expect(t.waiting).toBe(0)
  })

  it('keeps nothing while it can’t, and drops what waited when that changes', async () => {
    const s = setup({ enabled: false })
    s.t.track('app.open')
    expect(s.t.waiting).toBe(0)
    s.setEnabled(true)
    s.t.track('app.open')
    s.setEnabled(false)
    await s.t.flush()
    expect(s.send).not.toHaveBeenCalled()
    expect(s.t.waiting).toBe(0)
  })

  it('keeps events through a hiccup and sends them next time', async () => {
    const s = setup({ fail: "Couldn't reach the cloud." })
    s.t.track('app.open')
    await s.t.flush()
    expect(s.t.waiting).toBe(1)
    s.setFail(null)
    await s.t.flush()
    expect(s.sent).toHaveLength(1)
  })

  it('backs off a database without usage stats, and forgets on signing out', async () => {
    const s = setup({ fail: 'PGRST202: Could not find the function public.usage_track' })
    s.t.track('app.open')
    await s.t.flush()
    expect(s.t.waiting).toBe(0)
    s.setFail(null)
    s.t.track('app.open')
    await s.t.flush()
    expect(s.sent).toHaveLength(0)
    s.tick(BACK_OFF_MS)
    await s.t.flush()
    expect(s.sent).toHaveLength(1)

    s.setFail('Signed out of the cloud. Sign in again in Settings → Account.')
    s.t.track('app.open')
    await s.t.flush()
    expect(s.t.waiting).toBe(0)
  })
})
