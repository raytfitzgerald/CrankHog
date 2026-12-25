import { describe, expect, it } from 'vitest'
import { firstLoad, RETRY_MS, SHOW_BY_MS, SLOW_RETRY_MS } from './first-load'

function harness() {
  const timers: { f: () => void; ms: number; off: boolean }[] = []
  const did: string[] = []
  const fl = firstLoad({
    load: () => did.push('load'),
    show: () => did.push('show'),
    showMessage: () => did.push('message'),
    schedule: (f, ms) => {
      const t = { f, ms, off: false }
      timers.push(t)
      return () => (t.off = true)
    },
  })
  const fire = (ms: number) => {
    const t = timers.findLast((x) => !x.off && x.ms === ms)
    if (!t) throw new Error(`no timer of ${ms}`)
    t.off = true
    t.f()
  }
  return { fl, did, fire, timers }
}

describe('firstLoad', () => {
  it('shows the window and tries again, waiting longer each time, then says so and keeps trying', () => {
    const { fl, did, fire } = harness()
    for (const ms of RETRY_MS) {
      fl.failed(-2, 'net::ERR_FAILED')
      // a second failure report before the retry runs changes nothing
      fl.failed(-2, 'net::ERR_FAILED')
      fire(ms)
    }
    fl.failed(-2, 'net::ERR_FAILED')
    expect(did.filter((d) => d === 'load')).toHaveLength(RETRY_MS.length)
    expect(did).toContain('show')
    expect(did.at(-1)).toBe('message')
    fire(SLOW_RETRY_MS)
    expect(did.at(-1)).toBe('load')
  })

  it('shows the window after a while even if nothing fails, and stops once the page loads', () => {
    const { fl, did, fire, timers } = harness()
    fire(SHOW_BY_MS)
    expect(did).toEqual(['show'])
    fl.loaded()
    fl.failed(-2, 'later')
    expect(did).toEqual(['show'])
    expect(timers.every((t) => t.off)).toBe(true)
  })

  it('takes a load stopped by another for no failure', () => {
    const { fl, did } = harness()
    fl.failed(-3, 'net::ERR_ABORTED')
    expect(did).toEqual([])
  })
})
