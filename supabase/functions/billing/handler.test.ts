import { createHmac } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { planMicro } from '../_shared/ai-plans'
import { handle, signedByPaddle, userSig, type Db, type Deps, type Paddle } from './handler'

const RIDER = '0b9f1c52-6a3e-4c1f-9d2a-1f6e8a7b9c01'
const SECRET = 'pdl_ntfset_secret_for_tests'
const SIGNING = 'crankhog-own-signing-secret-for-tests-0123456789'
const paddle: Paddle = { apiKey: 'pdl_sdbx_apikey_test', webhookSecret: SECRET, signingSecret: SIGNING, sandbox: true }
const NOW = Date.UTC(2026, 11, 16, 12, 0, 0)

/** A Paddle price entity, tagged as CrankHog's are. */
const price = (id: string, plan: string, cycle: string, amount: number) => ({
  id,
  status: 'active',
  custom_data: { crankhog: plan, cycle },
  unit_price: { amount: String(amount), currency_code: 'USD' },
  billing_cycle: cycle === 'extra' ? null : { interval: cycle, frequency: 1 },
})
const STD_M = price('pri_std_m', 'standard', 'month', 299)
const PLUS_M = price('pri_plus_m', 'plus', 'month', 499)
const PLUS_Y = price('pri_plus_y', 'plus', 'year', 5599)
const PLUS_X = price('pri_plus_x', 'plus', 'extra', 499)
const CATALOG = [
  STD_M,
  price('pri_std_y', 'standard', 'year', 3399),
  PLUS_M,
  PLUS_Y,
  price('pri_max_m', 'max', 'month', 999),
  price('pri_max_y', 'max', 'year', 10799),
  price('pri_std_x', 'standard', 'extra', 299),
  PLUS_X,
  price('pri_max_x', 'max', 'extra', 999),
  // something else sold through the same Paddle account, one day
  { id: 'pri_mug', status: 'active', custom_data: null, unit_price: { amount: '1500', currency_code: 'USD' }, billing_cycle: null },
]

interface Plan {
  active?: boolean
  status?: string | null
  plan?: string | null
  customer_id?: string | null
  subscription_id?: string | null
}

function fakeDb(opts: { plan?: Plan; owner?: string | null; fail?: string; kept?: string; recent?: { txn: string; url: string; price_id: string } } = {}) {
  const calls: { fn: string; args: Record<string, unknown> }[] = []
  const db: Db = {
    async rpc<T>(fn: string, args: Record<string, unknown>) {
      calls.push({ fn, args })
      if (opts.fail === fn) throw new Error('down')
      if (fn === 'ai_hosted_state') return [{ active: false, status: null, period_end: null, customer_id: null, subscription_id: null, micro_usd: 0, small_usd: 0, ...opts.plan }] as T
      if (fn === 'ai_plan_owner') return (opts.owner ?? null) as T
      if (fn === 'ai_plan_set') return (opts.kept ?? 'kept') as T
      if (fn === 'billing_checkout_recent') return (opts.recent ? [opts.recent] : []) as T
      return null as T
    },
    async user(jwt: string) {
      return jwt === 'jwt-ray' ? RIDER : null
    },
  }
  return { db, calls }
}

/** Paddle's API: the price list from `catalog`, anything else from `reply`. `calls` leaves out the price list's reads. */
function fakePaddle(reply: (url: string, body: Record<string, unknown>) => unknown, status: number | ((url: string) => number) = 200, catalog: unknown[] = CATALOG) {
  const calls: { url: string; body: Record<string, unknown>; auth: string | null; method: string }[] = []
  const priceReads: string[] = []
  const fetchImpl = (async (url: string, init: RequestInit = {}) => {
    const code = typeof status === 'function' ? status(url) : status
    if (url.includes('/prices?')) {
      priceReads.push(url)
      return new Response(JSON.stringify({ data: catalog }), { status: typeof status === 'function' ? code : 200, headers: { 'content-type': 'application/json' } })
    }
    const body = init.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {}
    calls.push({ url, body, auth: new Headers(init.headers).get('authorization'), method: init.method ?? 'GET' })
    return new Response(JSON.stringify(reply(url, body)), { status: code, headers: { 'content-type': 'application/json' } })
  }) as unknown as typeof fetch
  return { calls, priceReads, fetchImpl }
}

// a Paddle of its own each time, so the price list is never kept from one test to the next
const deps = (db: Db | null, over: Partial<Deps> = {}): Deps => ({ db, paddle: { ...paddle }, now: () => NOW, ...over })
const op = (body: unknown, jwt = 'jwt-ray') => new Request('https://fn.test/functions/v1/billing', { method: 'POST', body: JSON.stringify(body), headers: { authorization: `Bearer ${jwt}`, 'content-type': 'application/json' } })

const sign = (body: string, ts = Math.floor(NOW / 1000), secret = SECRET) => `ts=${ts};h1=${createHmac('sha256', secret).update(`${ts}:${body}`).digest('hex')}`
const SIG = await userSig(SIGNING, RIDER)
const event = (over: Record<string, unknown> = {}, data: Record<string, unknown> = {}) =>
  JSON.stringify({
    event_id: 'evt_01',
    event_type: 'subscription.activated',
    occurred_at: '2026-12-16T11:59:00.000Z',
    notification_id: 'ntf_01',
    data: { id: 'sub_01', status: 'active', customer_id: 'ctm_01', custom_data: { user_id: RIDER, sig: SIG }, items: [{ price: STD_M, quantity: 1 }], current_billing_period: { starts_at: '2026-12-16T11:58:00Z', ends_at: '2027-01-16T11:58:00Z' }, ...data },
    ...over,
  })
const hook = (body: string, signature: string | null = sign(body)) =>
  new Request('https://fn.test/functions/v1/billing/webhook', { method: 'POST', body, headers: { 'content-type': 'application/json', ...(signature ? { 'paddle-signature': signature } : {}) } })

describe('billing: who may ask', () => {
  it('answers the browser’s CORS question, and says so when it isn’t set up', async () => {
    expect((await handle(new Request('https://fn.test/functions/v1/billing', { method: 'OPTIONS' }), deps(null))).status).toBe(204)
    expect((await handle(op({ op: 'checkout' }), deps(fakeDb().db, { paddle: null }))).status).toBe(503)
    expect((await handle(op({ op: 'checkout' }), deps(null))).status).toBe(503)
  })

  it('needs a CrankHog session for the app’s ops, and reads nothing for one without', async () => {
    const { db, calls } = fakeDb()
    const res = await handle(op({ op: 'checkout' }, 'jwt-nobody'), deps(db))
    expect(res.status).toBe(401)
    expect(calls).toEqual([])
  })
})

const STANDARD = { op: 'checkout', plan: 'standard', cycle: 'month' }

describe('billing: the plans', () => {
  it('lists each plan Paddle sells, by the month, the year and an extra month, from the prices’ own tags', async () => {
    const p = fakePaddle(() => ({}))
    const res = await handle(op({ op: 'prices' }), deps(fakeDb().db, { fetch: p.fetchImpl }))
    expect(await res.json()).toEqual({
      plans: [
        { plan: 'standard', month: 299, year: 3399, extra: 299 },
        { plan: 'plus', month: 499, year: 5599, extra: 499 },
        { plan: 'max', month: 999, year: 10799, extra: 999 },
      ],
    })
    expect(p.priceReads).toEqual(['https://sandbox-api.paddle.com/prices?status=active&per_page=200'])
  })

  it('leaves out a plan with no monthly price, a price in another currency, and one billed otherwise than its tag says', async () => {
    const odd = [STD_M, { ...PLUS_M, unit_price: { amount: '499', currency_code: 'EUR' } }, { ...PLUS_Y, billing_cycle: { interval: 'month', frequency: 12 } }, price('pri_max_y', 'max', 'year', 10799)]
    const res = await handle(op({ op: 'prices' }), deps(fakeDb().db, { fetch: fakePaddle(() => ({}), 200, odd).fetchImpl }))
    expect(await res.json()).toEqual({ plans: [{ plan: 'standard', month: 299, year: null, extra: null }] })
  })

  it('keeps Paddle’s price list ten minutes', async () => {
    const own = { ...paddle }
    let t = NOW
    const p = fakePaddle(() => ({}))
    const d = deps(fakeDb().db, { paddle: own, fetch: p.fetchImpl, now: () => t })
    await handle(op({ op: 'prices' }), d)
    t += 9 * 60_000
    await handle(op({ op: 'prices' }), d)
    expect(p.priceReads).toHaveLength(1)
    t += 2 * 60_000
    await handle(op({ op: 'prices' }), d)
    expect(p.priceReads).toHaveLength(2)
  })
})

describe('billing: checkout', () => {
  it('makes a Paddle transaction for the plan’s price, carrying the rider’s id signed by this server, and hands back its checkout page', async () => {
    const { db, calls } = fakeDb()
    const p = fakePaddle(() => ({ data: { id: 'txn_01', checkout: { url: 'https://crankhog.app/checkout/?_ptxn=txn_01' } } }))
    const res = await handle(op(STANDARD), deps(db, { fetch: p.fetchImpl }))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ url: 'https://crankhog.app/checkout/?_ptxn=txn_01' })
    expect(p.calls).toEqual([{ url: 'https://sandbox-api.paddle.com/transactions', method: 'POST', body: { items: [{ price_id: 'pri_std_m', quantity: 1 }], custom_data: { user_id: RIDER, sig: SIG } }, auth: 'Bearer pdl_sdbx_apikey_test' }])
    expect(calls.find((c) => c.fn === 'billing_checkout_put')?.args).toEqual({ p_user: RIDER, p_txn: 'txn_01', p_url: 'https://crankhog.app/checkout/?_ptxn=txn_01', p_price: 'pri_std_m' })
  })

  it('checks out Plus by the year, made out to the Paddle customer a returning rider already is', async () => {
    const p = fakePaddle(() => ({ data: { id: 'txn_03', checkout: { url: 'https://crankhog.app/checkout/?_ptxn=txn_03' } } }))
    await handle(op({ op: 'checkout', plan: 'plus', cycle: 'year' }), deps(fakeDb({ plan: { active: false, status: 'canceled', customer_id: 'ctm_01' } }).db, { fetch: p.fetchImpl }))
    expect(p.calls[0]!.body).toMatchObject({ items: [{ price_id: 'pri_plus_y', quantity: 1 }], customer_id: 'ctm_01' })
  })

  it('refuses a plan or cycle it doesn’t know, and one Paddle isn’t selling', async () => {
    for (const body of [{ op: 'checkout' }, { op: 'checkout', plan: 'gold', cycle: 'month' }, { op: 'checkout', plan: 'plus', cycle: 'extra' }]) {
      expect((await handle(op(body), deps(fakeDb().db, { fetch: fakePaddle(() => ({})).fetchImpl }))).status).toBe(400)
    }
    const res = await handle(op({ op: 'checkout', plan: 'max', cycle: 'year' }), deps(fakeDb().db, { fetch: fakePaddle(() => ({}), 200, [STD_M]).fetchImpl }))
    expect(res.status).toBe(409)
  })

  it('hands out the same plan’s checkout from the last half hour again, so two tabs never make two subscriptions', async () => {
    const p = fakePaddle(() => ({}))
    const res = await handle(op(STANDARD), deps(fakeDb({ recent: { txn: 'txn_00', url: 'https://crankhog.app/checkout/?_ptxn=txn_00', price_id: 'pri_std_m' } }).db, { fetch: p.fetchImpl }))
    expect(await res.json()).toEqual({ url: 'https://crankhog.app/checkout/?_ptxn=txn_00' })
    expect(p.calls).toEqual([])
  })

  it('cancels another plan’s open checkout before making this one, so the rider can’t pay for both', async () => {
    const p = fakePaddle((url) => (url.endsWith('/transactions') ? { data: { id: 'txn_04', checkout: { url: 'https://crankhog.app/checkout/?_ptxn=txn_04' } } } : { data: {} }))
    const res = await handle(op({ op: 'checkout', plan: 'plus', cycle: 'month' }), deps(fakeDb({ recent: { txn: 'txn_00', url: 'https://crankhog.app/checkout/?_ptxn=txn_00', price_id: 'pri_std_m' } }).db, { fetch: p.fetchImpl }))
    expect(await res.json()).toEqual({ url: 'https://crankhog.app/checkout/?_ptxn=txn_04' })
    expect(p.calls.map((c) => [c.method, c.url, c.body])).toEqual([
      ['PATCH', 'https://sandbox-api.paddle.com/transactions/txn_00', { status: 'canceled' }],
      ['POST', 'https://sandbox-api.paddle.com/transactions', { items: [{ price_id: 'pri_plus_m', quantity: 1 }], custom_data: { user_id: RIDER, sig: SIG } }],
    ])
  })

  it('goes to Paddle’s live API once set live', async () => {
    const p = fakePaddle(() => ({ data: { checkout: { url: 'https://crankhog.app/checkout/?_ptxn=txn_02' } } }))
    await handle(op(STANDARD), deps(fakeDb().db, { fetch: p.fetchImpl, paddle: { ...paddle, sandbox: false } }))
    expect(p.priceReads[0]).toBe('https://api.paddle.com/prices?status=active&per_page=200')
    expect(p.calls[0]!.url).toBe('https://api.paddle.com/transactions')
  })

  it('sells nothing to a rider already set up', async () => {
    const p = fakePaddle(() => ({}))
    const res = await handle(op(STANDARD), deps(fakeDb({ plan: { active: true } }).db, { fetch: p.fetchImpl }))
    expect(res.status).toBe(409)
    expect(((await res.json()) as { code: string }).code).toBe('active')
    expect(p.calls).toEqual([])
  })

  it('says so when Paddle has no checkout page, or doesn’t answer', async () => {
    expect((await handle(op(STANDARD), deps(fakeDb().db, { fetch: fakePaddle(() => ({ data: { checkout: null } })).fetchImpl }))).status).toBe(502)
    expect((await handle(op(STANDARD), deps(fakeDb().db, { fetch: fakePaddle(() => ({ error: {} }), 500).fetchImpl }))).status).toBe(502)
  })
})

describe('billing: an extra month', () => {
  it('checks out the plan’s extra month, made out to the rider and their Paddle customer', async () => {
    const p = fakePaddle(() => ({ data: { id: 'txn_05', checkout: { url: 'https://crankhog.app/checkout/?_ptxn=txn_05' } } }))
    const res = await handle(op({ op: 'extra' }), deps(fakeDb({ plan: { active: true, status: 'active', plan: 'plus', customer_id: 'ctm_01', subscription_id: 'sub_01' } }).db, { fetch: p.fetchImpl }))
    expect(await res.json()).toEqual({ url: 'https://crankhog.app/checkout/?_ptxn=txn_05' })
    expect(p.calls[0]!.body).toEqual({ items: [{ price_id: 'pri_plus_x', quantity: 1 }], customer_id: 'ctm_01', custom_data: { user_id: RIDER, sig: SIG } })
  })

  it('sells no extra month without a plan, or while the last payment hasn’t gone through', async () => {
    for (const plan of [undefined, { active: false, status: 'canceled' }, { active: true, status: 'past_due' }]) {
      const p = fakePaddle(() => ({}))
      const res = await handle(op({ op: 'extra' }), deps(fakeDb({ plan }).db, { fetch: p.fetchImpl }))
      expect(res.status).toBe(409)
      expect(p.calls).toEqual([])
    }
  })
})

describe('billing: ending it with the account', () => {
  it('cancels the plan’s subscription first, then any other of this rider’s, never another rider’s on the same Paddle customer', async () => {
    const OTHER = '9a1e2b3c-4d5e-4f60-8a7b-6c5d4e3f2a10'
    // one tagged as Paddle sends it, one by its id alone (found in the price list)
    const item = { price: STD_M }
    const byId = { price: { id: 'pri_plus_m' } }
    const p = fakePaddle((url) =>
      url.includes('?customer_id=')
        ? {
            data: [
              { id: 'sub_01', items: [item], custom_data: { user_id: RIDER, sig: SIG } },
              // another of this rider's, signed for them
              { id: 'sub_02', items: [byId], custom_data: { user_id: RIDER, sig: SIG } },
              // another CrankHog account paid with the same email (a parent paying for two)
              { id: 'sub_03', items: [item], custom_data: { user_id: OTHER, sig: '0'.repeat(64) } },
              // something else Paddle sells for CrankHog, one day
              { id: 'sub_04', items: [{ price: { id: 'pri_mug' } }], custom_data: { user_id: RIDER, sig: SIG } },
            ],
          }
        : { data: { status: 'canceled' } },
    )
    const res = await handle(op({ op: 'cancel' }), deps(fakeDb({ plan: { active: true, status: 'active', customer_id: 'ctm_01', subscription_id: 'sub_01' } as Plan }).db, { fetch: p.fetchImpl }))
    expect(res.status).toBe(200)
    expect(p.calls.map((c) => c.url)).toEqual([
      'https://sandbox-api.paddle.com/subscriptions/sub_01/cancel',
      'https://sandbox-api.paddle.com/subscriptions?customer_id=ctm_01&status=active,past_due,paused,trialing',
      'https://sandbox-api.paddle.com/subscriptions/sub_02/cancel',
    ])
    expect(p.calls[0]!.body).toEqual({ effective_from: 'immediately' })
  })

  it('still cancels the plan’s own when listing the rest fails', async () => {
    const p = fakePaddle((url) => (url.includes('?customer_id=') ? {} : { data: { status: 'canceled' } }), (url) => (url.includes('?customer_id=') ? 503 : 200))
    const res = await handle(op({ op: 'cancel' }), deps(fakeDb({ plan: { active: true, status: 'active', customer_id: 'ctm_01', subscription_id: 'sub_01' } as Plan }).db, { fetch: p.fetchImpl }))
    expect(res.status).toBe(200)
    expect(p.calls[0]!.url).toBe('https://sandbox-api.paddle.com/subscriptions/sub_01/cancel')
  })

  it('says so, to be tried again, when Paddle won’t let it cancel (no permission, rate limited)', async () => {
    for (const status of [401, 403, 429]) {
      const p = fakePaddle(() => ({ error: {} }), status)
      const res = await handle(op({ op: 'cancel' }), deps(fakeDb({ plan: { active: true, status: 'active', subscription_id: 'sub_01' } as Plan }).db, { fetch: p.fetchImpl }))
      expect(res.status).toBe(502)
    }
  })

  it('takes a subscription Paddle says it can’t cancel (cancelled already) as cancelled', async () => {
    const p = fakePaddle(() => ({ error: { code: 'subscription_locked_canceled' } }), (url) => (url.includes('?customer_id=') ? 200 : 400))
    const res = await handle(op({ op: 'cancel' }), deps(fakeDb({ plan: { active: true, status: 'active', subscription_id: 'sub_01' } as Plan }).db, { fetch: p.fetchImpl }))
    expect(res.status).toBe(200)
  })

  it('has nothing to cancel without a subscription', async () => {
    const p = fakePaddle(() => ({}))
    expect((await handle(op({ op: 'cancel' }), deps(fakeDb().db, { fetch: p.fetchImpl }))).status).toBe(200)
    expect(p.calls).toEqual([])
  })
})

describe('billing: managing the subscription', () => {
  it('opens Paddle’s customer portal on the rider’s subscription', async () => {
    const p = fakePaddle(() => ({ data: { urls: { general: { overview: 'https://sandbox-customer-portal.paddle.com/cpl_01' } } } }))
    const res = await handle(op({ op: 'portal' }), deps(fakeDb({ plan: { active: true, customer_id: 'ctm_01', subscription_id: 'sub_01' } }).db, { fetch: p.fetchImpl }))
    expect(await res.json()).toEqual({ url: 'https://sandbox-customer-portal.paddle.com/cpl_01' })
    expect(p.calls[0]).toMatchObject({ url: 'https://sandbox-api.paddle.com/customers/ctm_01/portal-sessions', body: { subscription_ids: ['sub_01'] } })
  })

  it('has nothing to manage for a rider who never paid', async () => {
    const res = await handle(op({ op: 'portal' }), deps(fakeDb().db, { fetch: fakePaddle(() => ({})).fetchImpl }))
    expect(res.status).toBe(409)
  })
})

describe('billing: Paddle’s events', () => {
  it('keeps a signed subscription event as the rider’s plan, with the plan its price names', async () => {
    const { db, calls } = fakeDb()
    const body = event()
    const res = await handle(hook(body), deps(db))
    expect(res.status).toBe(200)
    expect(calls).toEqual([
      {
        fn: 'ai_plan_set',
        args: {
          p_user: RIDER,
          p_status: 'active',
          p_period_start: '2026-12-16T11:58:00Z',
          p_period_end: '2027-01-16T11:58:00Z',
          p_customer: 'ctm_01',
          p_subscription: 'sub_01',
          p_event: 'evt_01',
          p_event_at: '2026-12-16T11:59:00.000Z',
          p_plan: 'standard',
          p_cycle: 'month',
          p_price_cents: 299,
        },
      },
    ])
  })

  it('reads the plan from Paddle’s price list when the event’s price isn’t tagged, and keeps the plan as it was when it can’t tell', async () => {
    const byId = fakeDb()
    await handle(hook(event({ event_id: 'evt_20' }, { items: [{ price: { id: 'pri_plus_y' }, quantity: 1 }] })), deps(byId.db, { fetch: fakePaddle(() => ({})).fetchImpl }))
    expect(byId.calls.at(-1)!.args).toMatchObject({ p_plan: 'plus', p_cycle: 'year', p_price_cents: 5599 })
    const none = fakeDb()
    await handle(hook(event({ event_id: 'evt_21' }, { items: [] })), deps(none.db))
    expect(none.calls.at(-1)!.args).toMatchObject({ p_plan: null, p_cycle: null, p_price_cents: null })
  })

  it('takes nothing unsigned, signed with another secret, signed long ago, or changed after signing, and touches nothing', async () => {
    const { db, calls } = fakeDb()
    const body = event()
    expect((await handle(hook(body, null), deps(db))).status).toBe(401)
    expect((await handle(hook(body, sign(body, undefined, 'another-secret')), deps(db))).status).toBe(401)
    expect((await handle(hook(body, sign(body, Math.floor(NOW / 1000) - 3600)), deps(db))).status).toBe(401)
    expect((await handle(hook(body.replace('active', 'canceled'), sign(body)), deps(db))).status).toBe(401)
    expect((await handle(hook(body, 'garbage'), deps(db))).status).toBe(401)
    expect(calls).toEqual([])
  })

  it('takes a signature while Paddle rotates its secret (two h1)', async () => {
    const body = event()
    const ts = Math.floor(NOW / 1000)
    const ok = createHmac('sha256', SECRET).update(`${ts}:${body}`).digest('hex')
    expect(await signedByPaddle(new TextEncoder().encode(body), `ts=${ts};h1=${'0'.repeat(64)};h1=${ok}`, SECRET, NOW)).toBe(true)
  })

  it('finds whose subscription it is when the event doesn’t say, and lets go of one no rider is known for', async () => {
    const known = fakeDb({ owner: RIDER })
    const body = event({ event_type: 'subscription.updated', event_id: 'evt_02' }, { custom_data: null, status: 'past_due' })
    expect((await handle(hook(body), deps(known.db))).status).toBe(200)
    expect(known.calls.map((c) => c.fn)).toEqual(['ai_plan_owner', 'ai_plan_set'])
    expect(known.calls[1]!.args).toMatchObject({ p_user: RIDER, p_status: 'past_due' })

    const unknown = fakeDb({ owner: null })
    expect((await handle(hook(body), deps(unknown.db))).status).toBe(200)
    expect(unknown.calls.map((c) => c.fn)).toEqual(['ai_plan_owner'])
  })

  it('never takes a rider’s id it didn’t sign: a checkout opened elsewhere can’t name anyone', async () => {
    const forged = fakeDb({ owner: null })
    const body = event({ event_id: 'evt_09' }, { custom_data: { user_id: RIDER } })
    expect((await handle(hook(body), deps(forged.db))).status).toBe(200)
    expect(forged.calls.map((c) => c.fn)).toEqual(['ai_plan_owner'])
    const wrong = fakeDb({ owner: null })
    const body2 = event({ event_id: 'evt_10' }, { custom_data: { user_id: RIDER, sig: '0'.repeat(64) } })
    expect((await handle(hook(body2), deps(wrong.db))).status).toBe(200)
    expect(wrong.calls.map((c) => c.fn)).toEqual(['ai_plan_owner'])
  })

  it('cancels the subscription of a rider who has since deleted their account, and is done when Paddle says it’s cancelled already', async () => {
    const p = fakePaddle(() => ({ data: { id: 'sub_01', status: 'canceled' } }))
    const res = await handle(hook(event({ event_type: 'subscription.updated', event_id: 'evt_11' })), deps(fakeDb({ kept: 'no-user' }).db, { fetch: p.fetchImpl }))
    expect(res.status).toBe(200)
    expect(p.calls.map((c) => c.url)).toEqual(['https://sandbox-api.paddle.com/subscriptions/sub_01/cancel'])
    for (const status of [400, 404, 409, 422]) {
      const done = fakePaddle(() => ({ error: {} }), status)
      expect((await handle(hook(event({ event_type: 'subscription.updated', event_id: `evt_12_${status}` })), deps(fakeDb({ kept: 'no-user' }).db, { fetch: done.fetchImpl }))).status).toBe(200)
    }
    // no permission: Paddle tries the event again later, once it's fixed
    const denied = fakePaddle(() => ({ error: {} }), 403)
    expect((await handle(hook(event({ event_type: 'subscription.updated', event_id: 'evt_15' })), deps(fakeDb({ kept: 'no-user' }).db, { fetch: denied.fetchImpl }))).status).toBe(500)
    // Paddle down: tried again later
    const down = fakePaddle(() => ({ error: {} }), 503)
    expect((await handle(hook(event({ event_type: 'subscription.updated', event_id: 'evt_13' })), deps(fakeDb({ kept: 'no-user' }).db, { fetch: down.fetchImpl }))).status).toBe(500)
  })

  it('never takes a rider signed with Paddle’s webhook secret instead of this server’s own', async () => {
    const db = fakeDb({ owner: null })
    const body = event({ event_id: 'evt_14' }, { custom_data: { user_id: RIDER, sig: await userSig(SECRET, RIDER) } })
    await handle(hook(body), deps(db.db))
    expect(db.calls.map((c) => c.fn)).toEqual(['ai_plan_owner'])
  })

  it('puts an extra month in the rider’s bank once its payment is done, at its price’s month of AI', async () => {
    const { db, calls } = fakeDb()
    const body = event({ event_type: 'transaction.completed', event_id: 'evt_30' }, { id: 'txn_05', status: 'completed', subscription_id: null, items: [{ price: PLUS_X, quantity: 1 }] })
    expect((await handle(hook(body), deps(db))).status).toBe(200)
    expect(calls).toEqual([{ fn: 'ai_hosted_extra_add', args: { p_user: RIDER, p_txn: 'txn_05', p_micro: planMicro(499, 'month') } }])
    expect(planMicro(499, 'month')).toBe(4_240_500)
  })

  it('lets a subscription’s own payments by, and an extra month bought on a checkout it didn’t sign', async () => {
    const { db, calls } = fakeDb()
    const renewal = event({ event_type: 'transaction.completed', event_id: 'evt_31' }, { id: 'txn_06', subscription_id: 'sub_01', items: [{ price: STD_M, quantity: 1 }] })
    expect((await handle(hook(renewal), deps(db))).status).toBe(200)
    const unsigned = event({ event_type: 'transaction.completed', event_id: 'evt_32' }, { id: 'txn_07', subscription_id: null, custom_data: { user_id: RIDER }, items: [{ price: PLUS_X, quantity: 1 }] })
    expect((await handle(hook(unsigned), deps(db))).status).toBe(200)
    expect(calls).toEqual([])
  })

  it('asks Paddle to try an extra month again when the database can’t keep it', async () => {
    const body = event({ event_type: 'transaction.completed', event_id: 'evt_33' }, { id: 'txn_08', subscription_id: null, items: [{ price: PLUS_X, quantity: 1 }] })
    expect((await handle(hook(body), deps(fakeDb({ fail: 'ai_hosted_extra_add' }).db))).status).toBe(500)
  })

  it('lets other events by, and refuses a subscription event it can’t read', async () => {
    const { db, calls } = fakeDb()
    const other = event({ event_type: 'customer.updated' })
    expect((await handle(hook(other), deps(db))).status).toBe(200)
    const odd = event({}, { status: 'sleeping' })
    expect((await handle(hook(odd), deps(db))).status).toBe(400)
    expect(calls).toEqual([])
  })

  it('asks Paddle to try again when the database can’t keep it', async () => {
    const res = await handle(hook(event()), deps(fakeDb({ fail: 'ai_plan_set' }).db))
    expect(res.status).toBe(500)
  })
})
