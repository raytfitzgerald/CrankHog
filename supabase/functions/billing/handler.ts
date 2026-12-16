// CrankHog's billing server: paying for AI set up for you (the `ai` function's `crankhog` provider), through Paddle,
// which sells it as the merchant of record (it charges the tax wherever the rider is). CrankHog itself stays free:
// this only pays for the AI, at what it costs (../_shared/ai-plans.ts: three plans, by the month or the year, and
// extra months; Paddle's own catalogue says which price is which, read here and kept ten minutes).
//
// From the app, with the rider's CrankHog session in Authorization (CORS open), POST JSON { op }:
//   prices    the plans and what each costs, answered { plans: [{ plan, month, year, extra }] } in cents
//   checkout  { plan, cycle }: a Paddle checkout for the rider (a transaction carrying their user id), answered { url }:
//             the site's checkout page (Paddle's default payment link) opens it. Refused while their plan is active.
//   extra     a checkout for an extra month of their plan's AI (a one-time price), answered { url }: it goes in their
//             bank, which keeps from month to month and is used once a month's own AI is. Only with a plan paid up.
//   portal    Paddle's customer portal for the rider's subscription, answered { url }: cancel, or change the card.
//   cancel    ends the rider's subscription at once: their account is being deleted (src/cloud/api.ts deleteMe).
// A checkout's custom_data carries the rider's user id signed by this server, so a checkout opened any other way (the
// site's Paddle.js token is public) can never name a rider. A plan's checkout from the last half hour, for the same
// price, is handed out again, so two tabs never make two subscriptions; one for another price is cancelled first.
// From Paddle, POST /webhook, signed with the notification destination's secret (`Paddle-Signature: ts=…;h1=…`, an
// HMAC-SHA256 of "ts:body"): subscription events, each kept once with the plan its price names (ai_plan_set,
// supabase/migrations/*_ai_hosted.sql and *_ai_hosted_plans.sql), never undoing a newer one, so a retry or an event
// out of order changes nothing; and transaction.completed, where an extra month's goes in the bank once per
// transaction (ai_hosted_extra_add). A rider can open a second checkout with their own signed id (from the first one's
// page): that only charges them twice, and Manage or cancel ends either.
//
// The iPhone app never comes here: Apple's rules leave buying to the web and Mac apps (Settings → AI hides it).
// Plain web APIs only (Request, Response, fetch, crypto.subtle), so the tests run it under Node; index.ts serves it.

import { PLANS, planMicro, priceInfo, type Cycle, type PlanId, type PriceInfo } from '../_shared/ai-plans.ts'

export interface Db {
  rpc<T = unknown>(fn: string, args: Record<string, unknown>): Promise<T>
  /** The CrankHog rider a session token belongs to, or null. */
  user(jwt: string): Promise<string | null>
}

/** CrankHog's Paddle account: its API key and the webhook destination's secret. */
export interface Paddle {
  apiKey: string
  webhookSecret: string
  /** This server's own, for signing a checkout's rider (never Paddle's: rotating that mustn't orphan a checkout). */
  signingSecret: string
  /** Paddle's sandbox (test cards, nothing charged) rather than live. */
  sandbox: boolean
}

export interface Deps {
  db: Db | null
  /** Null where the server isn't set up to sell AI: then nothing here works and it says so. */
  paddle: Paddle | null
  fetch?: typeof fetch
  now?: () => number
}

const API = { live: 'https://api.paddle.com', sandbox: 'https://sandbox-api.paddle.com' }
/** An event is a few kilobytes; anything far past that isn't Paddle's. */
const MAX_WEBHOOK = 512_000
const MAX_OP = 10_000
/** How far a signature's time may be from now. Each event is kept once, so a replay inside it changes nothing. */
const SIGNATURE_WINDOW_S = 300
const PADDLE_MS = 15_000
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const STATUSES = ['active', 'trialing', 'past_due', 'paused', 'canceled'] as const
/** How long Paddle's price list is kept before it's read again. */
const PRICES_MS = 10 * 60_000

export async function handle(req: Request, deps: Deps): Promise<Response> {
  const path = new URL(req.url).pathname.replace(/\/+$/, '')
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
  if (req.method !== 'POST') return json(405, { message: 'POST only' })
  if (!deps.db || !deps.paddle) return json(503, { message: 'CrankHog doesn’t sell AI on this server' })
  if (path.endsWith('/webhook')) return webhook(req, deps.db, deps.paddle, deps)
  return op(req, deps.db, deps.paddle, deps)
}

// The rider's app ----------------------------------------------------------------------------------------------

async function op(req: Request, db: Db, paddle: Paddle, deps: Deps): Promise<Response> {
  const jwt = /^Bearer\s+(\S+)$/i.exec(req.headers.get('authorization') ?? '')?.[1]
  const user = jwt ? await db.user(jwt).catch(() => null) : null
  if (!user) return json(401, { message: 'Sign in to CrankHog first', code: 'signed-out' })
  const raw = await readCapped(req, MAX_OP)
  if (raw === null) return json(413, { message: 'Too big' })
  let body: unknown
  try {
    body = JSON.parse(new TextDecoder().decode(raw))
  } catch {
    return json(400, { message: 'Bad request' })
  }
  if (!isPlain(body)) return json(400, { message: 'Bad request' })
  let plan: Plan
  try {
    plan = await planOf(user, db)
  } catch {
    return json(503, { message: 'CrankHog’s server couldn’t check your account just now. Try again in a minute.' })
  }
  try {
    if (body.op === 'prices') {
      const list = await pricesOf(paddle, deps)
      const cents = (plan: PlanId, cycle: Cycle) => list.find((p) => p.plan === plan && p.cycle === cycle)?.cents ?? null
      // a plan is offered once it has a monthly price
      const plans = PLANS.filter((p) => cents(p, 'month') !== null).map((p) => ({ plan: p, month: cents(p, 'month'), year: cents(p, 'year'), extra: cents(p, 'extra') }))
      return json(200, { plans })
    }
    if (body.op === 'checkout') {
      if (plan.active) return json(409, { message: 'AI is already set up for you.', code: 'active' })
      const want = (PLANS as readonly unknown[]).includes(body.plan) ? (body.plan as PlanId) : null
      const cycle = body.cycle === 'month' || body.cycle === 'year' ? body.cycle : null
      if (!want || !cycle) return json(400, { message: 'Bad request' })
      const price = (await pricesOf(paddle, deps)).find((p) => p.plan === want && p.cycle === cycle)
      if (!price) return json(409, { message: 'That plan isn’t on sale just now.', code: 'none' })
      const recent = await db.rpc<unknown>('billing_checkout_recent', { p_user: user })
      const r = Array.isArray(recent) && isPlain(recent[0]) ? recent[0] : null
      if (r && r.price_id === price.id && typeof r.url === 'string' && r.url.startsWith('https://')) return json(200, { url: r.url })
      // another plan's checkout still open: it goes, so the rider can't end up paying for two
      if (r && typeof r.txn === 'string') await cancelCheckout(paddle, deps, r.txn)
      const url = await checkoutFor(paddle, deps, price, user, plan.customer)
      if (!url) return json(502, { message: 'Paddle has no checkout page set up for CrankHog yet.' })
      await db.rpc('billing_checkout_put', { p_user: user, p_txn: url.txn, p_url: url.url, p_price: price.id })
      return json(200, { url: url.url })
    }
    if (body.op === 'extra') {
      if (!plan.active || plan.status !== 'active') return json(409, { message: plan.active ? 'Sort out the last payment first: see Manage.' : 'Set up AI first.', code: 'none' })
      const price = (await pricesOf(paddle, deps)).find((p) => p.plan === (plan.plan ?? 'standard') && p.cycle === 'extra')
      if (!price) return json(409, { message: 'Extra months aren’t on sale just now.', code: 'none' })
      const url = await checkoutFor(paddle, deps, price, user, plan.customer)
      if (!url) return json(502, { message: 'Paddle has no checkout page set up for CrankHog yet.' })
      return json(200, { url: url.url })
    }
    if (body.op === 'cancel') {
      // the one the plan names first, so a failure listing the rest never keeps it charging
      if (plan.subscription && plan.status !== 'canceled') await cancelSubscription(paddle, deps, plan.subscription)
      // then any other of this rider's: a Paddle customer is an email, which two CrankHog accounts (a parent paying for
      // two, profiles on a shared Mac) can share, so only ones for this price that this server signed for this rider, or
      // that are kept as theirs
      if (plan.customer) {
        let others: string[] = []
        try {
          others = await ridersSubscriptions(paddle, deps, db, plan.customer, user)
        } catch {
          // the plan's own is cancelled; any other ends when its next event finds no rider
        }
        for (const id of others) if (id !== plan.subscription) await cancelSubscription(paddle, deps, id)
      }
      return json(200, { ok: true })
    }
    if (body.op === 'portal') {
      if (!plan.customer) return json(409, { message: 'There’s nothing to manage yet.', code: 'none' })
      const s = await paddleApi(paddle, deps, `/customers/${encodeURIComponent(plan.customer)}/portal-sessions`, plan.subscription ? { subscription_ids: [plan.subscription] } : {})
      const urls = isPlain(s.urls) ? s.urls : {}
      const general = isPlain(urls.general) ? urls.general : {}
      const url = typeof general.overview === 'string' ? general.overview : null
      if (!url || !url.startsWith('https://')) return json(502, { message: 'Paddle didn’t answer. Try again in a minute.' })
      return json(200, { url })
    }
  } catch {
    return json(502, { message: 'Paddle didn’t answer. Try again in a minute.' })
  }
  return json(400, { message: 'Bad request' })
}

interface Plan {
  active: boolean
  status: string | null
  plan: PlanId | null
  customer: string | null
  subscription: string | null
}

async function planOf(user: string, db: Db): Promise<Plan> {
  const rows = await db.rpc<unknown>('ai_hosted_state', { p_user: user })
  const r = Array.isArray(rows) && isPlain(rows[0]) ? rows[0] : null
  if (!r) throw new Error('ai_hosted_state')
  return {
    active: r.active === true,
    status: typeof r.status === 'string' ? r.status : null,
    plan: (PLANS as readonly unknown[]).includes(r.plan) ? (r.plan as PlanId) : null,
    customer: typeof r.customer_id === 'string' ? r.customer_id : null,
    subscription: typeof r.subscription_id === 'string' ? r.subscription_id : null,
  }
}

/** A checkout for one price, made out to the rider (and to their Paddle customer, when they've been one): its page and id. */
async function checkoutFor(paddle: Paddle, deps: Deps, price: PriceInfo, user: string, customer: string | null): Promise<{ url: string; txn: string } | null> {
  const t = await paddleApi(paddle, deps, '/transactions', {
    items: [{ price_id: price.id, quantity: 1 }],
    ...(customer ? { customer_id: customer } : {}),
    custom_data: { user_id: user, sig: await userSig(paddle.signingSecret, user) },
  })
  const url = isPlain(t.checkout) && typeof t.checkout.url === 'string' ? t.checkout.url : null
  return url && url.startsWith('https://') && typeof t.id === 'string' ? { url, txn: t.id } : null
}

/** An unpaid checkout let go of (best effort: one already paid, or gone, is left as it is). */
async function cancelCheckout(paddle: Paddle, deps: Deps, txn: string): Promise<void> {
  await paddleApi(paddle, deps, `/transactions/${encodeURIComponent(txn)}`, { status: 'canceled' }, 'PATCH').catch(() => undefined)
}

const priceCache = new WeakMap<Paddle, { at: number; list: PriceInfo[] }>()

/** CrankHog's AI prices on sale in Paddle (each tagged in its custom data), read again every PRICES_MS. */
async function pricesOf(paddle: Paddle, deps: Deps): Promise<PriceInfo[]> {
  const now = (deps.now ?? Date.now)()
  const kept = priceCache.get(paddle)
  if (kept && now - kept.at < PRICES_MS) return kept.list
  const f = deps.fetch ?? fetch
  const res = await f(`${paddle.sandbox ? API.sandbox : API.live}/prices?status=active&per_page=200`, { headers: { authorization: `Bearer ${paddle.apiKey}` }, signal: AbortSignal.timeout(PADDLE_MS) })
  if (!res.ok) throw Object.assign(new Error(`paddle ${res.status}`), { status: res.status })
  const out = (await res.json().catch(() => null)) as { data?: unknown } | null
  const list: PriceInfo[] = []
  for (const p of Array.isArray(out?.data) ? out.data : []) {
    const info = priceInfo(p)
    // one price for each plan and cycle: the first Paddle lists
    if (info && !list.some((q) => q.plan === info.plan && q.cycle === info.cycle)) list.push(info)
  }
  priceCache.set(paddle, { at: now, list })
  return list
}

/** Which of CrankHog's prices a Paddle item (a subscription's or a transaction's) is for, by its own tags, else the list's. */
async function itemPrice(paddle: Paddle, deps: Deps, item: unknown): Promise<PriceInfo | null> {
  if (!isPlain(item)) return null
  const own = priceInfo(item.price)
  if (own) return own
  const id = isPlain(item.price) && typeof item.price.id === 'string' ? item.price.id : typeof item.price_id === 'string' ? item.price_id : null
  return id ? ((await pricesOf(paddle, deps)).find((p) => p.id === id) ?? null) : null
}

/** Paddle's refusals that mean there's nothing left to cancel: cancelled already, not found, locked, not cancellable. */
const NOTHING_TO_CANCEL = new Set([400, 404, 409, 422])

/**
 * Ends a subscription at once (an account deleted, or one no rider is left for). Paddle saying there's nothing to
 * cancel is done; anything else (no permission, rate limited, Paddle down) is thrown, to be tried again.
 */
async function cancelSubscription(paddle: Paddle, deps: Deps, subscription: string): Promise<void> {
  try {
    await paddleApi(paddle, deps, `/subscriptions/${encodeURIComponent(subscription)}/cancel`, { effective_from: 'immediately' })
  } catch (e) {
    const status = (e as { status?: unknown }).status
    if (typeof status === 'number' && NOTHING_TO_CANCEL.has(status)) return
    throw e
  }
}

/**
 * The customer's subscriptions to CrankHog's AI that still charge (or may again) and are this rider's: for one of its
 * prices, and signed by this server for them at checkout, or kept as theirs.
 */
async function ridersSubscriptions(paddle: Paddle, deps: Deps, db: Db, customer: string, user: string): Promise<string[]> {
  const f = deps.fetch ?? fetch
  const res = await f(`${paddle.sandbox ? API.sandbox : API.live}/subscriptions?customer_id=${encodeURIComponent(customer)}&status=active,past_due,paused,trialing`, {
    headers: { authorization: `Bearer ${paddle.apiKey}` },
    signal: AbortSignal.timeout(PADDLE_MS),
  })
  if (!res.ok) throw Object.assign(new Error(`paddle ${res.status}`), { status: res.status })
  const out = (await res.json().catch(() => null)) as { data?: unknown } | null
  const mine: string[] = []
  const sig = await userSig(paddle.signingSecret, user)
  for (const sub of Array.isArray(out?.data) ? out.data : []) {
    if (!isPlain(sub) || typeof sub.id !== 'string') continue
    let ours = false
    for (const it of Array.isArray(sub.items) ? sub.items : []) if (await itemPrice(paddle, deps, it)) ours = true
    if (!ours) continue
    const c = isPlain(sub.custom_data) ? sub.custom_data : {}
    const signed = c.user_id === user && typeof c.sig === 'string' && sameText(c.sig, sig)
    if (signed || (await db.rpc<unknown>('ai_plan_owner', { p_subscription: sub.id })) === user) mine.push(sub.id)
  }
  return mine
}

/** The rider's user id, signed by this server for a checkout's custom_data: only a checkout made here names a rider. */
export async function userSig(secret: string, user: string): Promise<string> {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return hex(new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(`crankhog-user:${user}`))))
}

/** A POST (or PATCH) to Paddle's API, answering its `data`; throws on anything else. */
async function paddleApi(paddle: Paddle, deps: Deps, path: string, body: Record<string, unknown>, method: 'POST' | 'PATCH' = 'POST'): Promise<Record<string, unknown>> {
  const f = deps.fetch ?? fetch
  const res = await f(`${paddle.sandbox ? API.sandbox : API.live}${path}`, {
    method,
    headers: { authorization: `Bearer ${paddle.apiKey}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(PADDLE_MS),
  })
  if (!res.ok) throw Object.assign(new Error(`paddle ${res.status}`), { status: res.status })
  const out = (await res.json().catch(() => null)) as unknown
  if (!isPlain(out) || !isPlain(out.data)) throw new Error('paddle')
  return out.data
}

// Paddle's events ------------------------------------------------------------------------------------------------

async function webhook(req: Request, db: Db, paddle: Paddle, deps: Deps): Promise<Response> {
  const raw = await readCapped(req, MAX_WEBHOOK)
  if (raw === null) return json(413, { message: 'Too big' })
  const now = (deps.now ?? Date.now)()
  if (!(await signedByPaddle(raw, req.headers.get('paddle-signature'), paddle.webhookSecret, now))) return json(401, { message: 'Bad signature' })
  let ev: unknown
  try {
    ev = JSON.parse(new TextDecoder().decode(raw))
  } catch {
    return json(400, { message: 'Bad request' })
  }
  if (!isPlain(ev) || typeof ev.event_id !== 'string' || typeof ev.event_type !== 'string' || typeof ev.occurred_at !== 'string' || !isPlain(ev.data)) return json(400, { message: 'Bad request' })
  if (ev.event_type === 'transaction.completed') return extraBought(ev.data, db, paddle, deps)
  // only a subscription's events change a plan; Paddle may send others to the same destination
  if (!ev.event_type.startsWith('subscription.')) return json(200, { ok: true, ignored: true })
  const d = ev.data
  const status = typeof d.status === 'string' && (STATUSES as readonly string[]).includes(d.status) ? d.status : null
  const subscription = typeof d.id === 'string' ? d.id : null
  if (!status || !subscription) return json(400, { message: 'Bad request' })
  const named = await signedRider(d.custom_data, paddle)
  const bp = isPlain(d.current_billing_period) ? d.current_billing_period : {}
  try {
    // the plan its price names (a subscription has the one)
    let price: PriceInfo | null = null
    for (const it of Array.isArray(d.items) ? d.items : []) price ??= await itemPrice(paddle, deps, it)
    const user = named ?? (await db.rpc<unknown>('ai_plan_owner', { p_subscription: subscription }))
    // a subscription no rider is known for (made outside CrankHog's checkout): nothing to do, and nothing to retry
    if (typeof user !== 'string' || !UUID.test(user)) return json(200, { ok: true, ignored: true })
    const kept = await db.rpc<unknown>('ai_plan_set', {
      p_user: user,
      p_status: status,
      p_period_start: typeof bp.starts_at === 'string' ? bp.starts_at : null,
      p_period_end: typeof bp.ends_at === 'string' ? bp.ends_at : null,
      p_customer: typeof d.customer_id === 'string' ? d.customer_id : null,
      p_subscription: subscription,
      p_event: ev.event_id,
      p_event_at: ev.occurred_at,
      p_plan: price && price.cycle !== 'extra' ? price.plan : null,
      p_cycle: price && price.cycle !== 'extra' ? price.cycle : null,
      p_price_cents: price && price.cycle !== 'extra' ? price.cents : null,
    })
    // the rider deleted their account: their subscription ends with it, rather than charging for nothing
    if (kept === 'no-user' && status !== 'canceled') await cancelSubscription(paddle, deps, subscription)
  } catch {
    // Paddle tries again later
    return json(500, { message: 'Not kept' })
  }
  return json(200, { ok: true })
}

/** The rider a checkout's custom_data names, only if this server signed it for them. */
async function signedRider(data: unknown, paddle: Paddle): Promise<string | null> {
  const c = isPlain(data) ? data : {}
  if (typeof c.user_id !== 'string' || !UUID.test(c.user_id) || typeof c.sig !== 'string') return null
  return sameText(c.sig, await userSig(paddle.signingSecret, c.user_id)) ? c.user_id : null
}

/**
 * A payment done (transaction.completed). An extra month's (a one-time price tagged `extra`, on a checkout this server
 * signed for the rider) goes in their bank, once per transaction: its price's month of AI. Anything else (a
 * subscription's own payments, which its events cover) is let be.
 */
async function extraBought(d: Record<string, unknown>, db: Db, paddle: Paddle, deps: Deps): Promise<Response> {
  const txn = typeof d.id === 'string' ? d.id : null
  if (!txn) return json(400, { message: 'Bad request' })
  if (typeof d.subscription_id === 'string') return json(200, { ok: true, ignored: true })
  try {
    let micro = 0
    for (const it of Array.isArray(d.items) ? d.items : []) {
      const price = await itemPrice(paddle, deps, it)
      const n = isPlain(it) && Number.isInteger(it.quantity) && (it.quantity as number) > 0 ? (it.quantity as number) : 1
      if (price?.cycle === 'extra') micro += n * planMicro(price.cents, 'month')
    }
    const user = micro > 0 ? await signedRider(d.custom_data, paddle) : null
    if (!user) return json(200, { ok: true, ignored: true })
    await db.rpc('ai_hosted_extra_add', { p_user: user, p_txn: txn, p_micro: micro })
  } catch {
    // Paddle tries again later
    return json(500, { message: 'Not kept' })
  }
  return json(200, { ok: true })
}

/**
 * Whether `body` came from Paddle: `Paddle-Signature` is `ts=<unix seconds>;h1=<hex>` (more than one h1 while a
 * secret is being rotated), h1 being the HMAC-SHA256 of the timestamp, a colon and the body exactly as sent.
 */
export async function signedByPaddle(body: Uint8Array, header: string | null, secret: string, nowMs: number): Promise<boolean> {
  if (!header || !secret) return false
  let ts = ''
  const h1: string[] = []
  for (const part of header.split(';')) {
    const at = part.indexOf('=')
    if (at < 0) continue
    const k = part.slice(0, at).trim()
    const v = part.slice(at + 1).trim()
    if (k === 'ts') ts = v
    else if (k === 'h1') h1.push(v.toLowerCase())
  }
  if (!/^\d{1,12}$/.test(ts) || h1.length === 0) return false
  if (Math.abs(nowMs / 1000 - Number(ts)) > SIGNATURE_WINDOW_S) return false
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const prefix = enc.encode(`${ts}:`)
  const signed = new Uint8Array(prefix.byteLength + body.byteLength)
  signed.set(prefix, 0)
  signed.set(body, prefix.byteLength)
  const mac = hex(new Uint8Array(await crypto.subtle.sign('HMAC', key, signed)))
  return h1.some((h) => sameText(h, mac))
}

const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')

/** Equal text, in time that doesn't depend on where they differ. */
function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

// Helpers --------------------------------------------------------------------------------------------------------

const isPlain = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-max-age': '86400',
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...CORS } })
}

/** The body, or null past `max` bytes (by its length, and as it comes: never read whole first). */
async function readCapped(r: Request, max: number): Promise<Uint8Array | null> {
  const length = Number(r.headers.get('content-length') ?? NaN)
  if (Number.isFinite(length) && length > max) return null
  if (!r.body) return new Uint8Array(0)
  const reader = r.body.getReader()
  const chunks: Uint8Array[] = []
  let n = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      if (n + value.byteLength > max) return null
      chunks.push(value)
      n += value.byteLength
    }
  } finally {
    await reader.cancel().catch(() => undefined)
  }
  const all = new Uint8Array(n)
  let at = 0
  for (const c of chunks) {
    all.set(c, at)
    at += c.byteLength
  }
  return all
}
