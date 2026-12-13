// Opt-in checks of usage stats (supabase/migrations/*_usage_stats.sql, src/cloud/usage.ts) against a Supabase stack
// running on this machine, never the hosted project:
//
//   npx supabase@3.4.0 start -x studio,edge-runtime,logflare,vector,supavisor,imgproxy,postgres-meta,realtime
//   CRANKHOG_LIVE_SUPABASE=1 npx vitest run src/cloud/usage.live.test.ts
import { execFileSync } from 'node:child_process'
import { beforeAll, describe, expect, it } from 'vitest'
import type { UsageEvent } from '@core/usage/usage-events'
import { CloudApi, type CloudConfig } from './api'

const LIVE = !!process.env.CRANKHOG_LIVE_SUPABASE
const DB_CONTAINER = 'supabase_db_crankhog'

function localStack(): CloudConfig & { mail: string } {
  const out = execFileSync('npx', ['-y', 'supabase@3.4.0', 'status', '-o', 'json'], { encoding: 'utf8' })
  const s = JSON.parse(out.slice(out.indexOf('{'))) as Record<string, string>
  return { url: s.API_URL!, key: s.PUBLISHABLE_KEY ?? s.ANON_KEY!, mail: s.MAILPIT_URL ?? s.INBUCKET_URL! }
}

const sql = (query: string): string => execFileSync('docker', ['exec', DB_CONTAINER, 'psql', '-U', 'postgres', '-d', 'postgres', '-tA', '-v', 'ON_ERROR_STOP=1', '-c', query], { encoding: 'utf8' }).trim()

const memoryStorage = () => {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
}

async function codeFor(mail: string, email: string, after: number): Promise<string> {
  for (let i = 0; i < 40; i++) {
    const res = await fetch(`${mail}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)
    const list = (await res.json()) as { messages?: { ID: string; Created: string }[] }
    const fresh = (list.messages ?? []).filter((m) => Date.parse(m.Created) >= after - 10_000)
    if (fresh[0]) {
      const msg = (await (await fetch(`${mail}/api/v1/message/${fresh[0].ID}`)).json()) as { Text?: string; HTML?: string }
      const code = /\b(\d{6})\b/.exec(`${msg.Text ?? ''} ${msg.HTML ?? ''}`)?.[1]
      if (code) return code
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(`no code arrived for ${email}`)
}

describe.skipIf(!LIVE)('usage stats, against a local Supabase', () => {
  let cfg: CloudConfig & { mail: string }
  const run = `u${Date.now().toString(36)}`
  const who = ['a', 'b'] as const
  type Who = (typeof who)[number]
  const emails = { a: `ana-${run}@crankhog.test`, b: `bo-${run}@crankhog.test` }
  const api: Record<Who, CloudApi> = {} as never
  const stores = { a: memoryStorage(), b: memoryStorage() }
  const uid: Record<Who, string> = {} as never
  const token = (w: Who) => (JSON.parse(stores[w].getItem('crankhog-cloud')!) as { access_token: string }).access_token
  const count = (w: Who, where = 'true') => Number(sql(`select count(*) from public.usage_events where user_id = '${uid[w]}' and (${where})`))
  const ev = (name: string, props: Record<string, unknown> = {}, at = Date.now()) => ({ name, at, props }) as unknown as UsageEvent

  beforeAll(async () => {
    cfg = localStack()
    for (const w of who) {
      const a = new CloudApi(cfg, stores[w])
      const at = Date.now()
      await a.sendCode(emails[w])
      await a.verifyCode(emails[w], await codeFor(cfg.mail, emails[w], at))
      api[w] = a
      await a.community.saveProfile({ displayName: { a: 'Ana', b: 'Bo' }[w], photo: null, ftpW: 250, weightKg: 75, shareRides: true, status: null, card: null })
      uid[w] = (await a.community.profile())!.userId
    }
  }, 90_000)

  it('keeps a batch of the rider’s own events, skipping any that aren’t one', async () => {
    const kept = await api.a.community.usage.track('mac', '2.3.4', 'session-1234', [
      ev('app.open'),
      ev('screen', { screen: '/you', tab: 'shop' }),
      ev('Bad Name'),
      ev('shop.look', { item: 'x'.repeat(61) }),
      ev('shop.look', { Item: 'hat' }),
      ev('ride.start', { view: '3d', workout: true, nested: { no: 1 } }),
      ev('ride.end', { min: 42 }, Date.now() - 10 * 86_400_000),
    ])
    expect(kept).toBe(3)
    expect(count('a')).toBe(3)
    expect(sql(`select string_agg(distinct platform || ' ' || version || ' ' || session, ',') from public.usage_events where user_id = '${uid.a}'`)).toBe('mac 2.3.4 session-1234')
    // a time far off is taken as now
    expect(count('a', `name = 'ride.end' and at > now() - interval '1 minute'`)).toBe(1)
    expect(sql(`select props::text from public.usage_events where user_id = '${uid.a}' and name = 'screen'`)).toBe('{"tab": "shop", "screen": "/you"}')
  })

  it('takes at most 50 a call, and refuses a platform it doesn’t know', async () => {
    const before = count('b')
    expect(await api.b.community.usage.track('mac', '2.3.4', 'session-5678', Array.from({ length: 60 }, () => ev('app.open')))).toBe(50)
    expect(await api.b.community.usage.track('linux' as never, '2.3.4', 'session-5678', [ev('app.open')])).toBe(0)
    expect(count('b')).toBe(before + 50)
  })

  it('is never readable by a rider, nor the stats', async () => {
    for (const path of ['usage_events?select=*', 'usage_prefs?select=*']) {
      const res = await fetch(`${cfg.url}/rest/v1/${path}`, { headers: { apikey: cfg.key, Authorization: `Bearer ${token('a')}` } })
      const body = (await res.json()) as unknown
      expect(Array.isArray(body) && body.length > 0).toBe(false)
    }
    const stats = await fetch(`${cfg.url}/rest/v1/overview?select=*`, { headers: { apikey: cfg.key, Authorization: `Bearer ${token('a')}`, 'Accept-Profile': 'stats' } })
    expect(stats.ok).toBe(false)
    // nor can a rider log for someone else: the internals aren't theirs to call
    const log = await fetch(`${cfg.url}/rest/v1/rpc/usage_log`, {
      method: 'POST',
      headers: { apikey: cfg.key, Authorization: `Bearer ${token('a')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_user: uid.b, p_name: 'app.open' }),
    })
    expect(log.ok).toBe(false)
  })

  it('records watch-alongs itself: joins, how long, cheers', async () => {
    sql(`insert into public.watch_guests (rider, watcher, key, joined_at, seen_at) values ('${uid.b}', '${uid.a}', 'k1', now() - interval '10 minutes', now() - interval '11 minutes')`)
    expect(count('a', `name = 'watch.join'`)).toBe(1)
    // the ten-second "here" isn't a join
    sql(`update public.watch_guests set seen_at = now() - interval '4 minutes' where rider = '${uid.b}' and watcher = '${uid.a}'`)
    expect(count('a', `name = 'watch.join'`)).toBe(1)
    // joining again ends the last stay
    sql(`update public.watch_guests set joined_at = now(), seen_at = now() - interval '1 minute' where rider = '${uid.b}' and watcher = '${uid.a}'`)
    expect(count('a', `name = 'watch.join'`)).toBe(2)
    expect(sql(`select props ->> 's' from public.usage_events where user_id = '${uid.a}' and name = 'watch.left'`)).toBe('360')
    sql(`delete from public.watch_guests where rider = '${uid.b}'`)
    expect(count('a', `name = 'watch.left'`)).toBe(2)
    expect(count('a', `name = 'watch.left' and props ->> 's' = '0'`)).toBe(1)
    sql(`insert into public.watch_cheers (rider, from_user, emote) values ('${uid.b}', '${uid.a}', 'fire')`)
    sql(`insert into public.watch_cheers (rider, from_user, body) values ('${uid.b}', '${uid.a}', 'go on')`)
    expect(sql(`select string_agg(props ->> 'kind', ',' order by id) from public.usage_events where user_id = '${uid.a}' and name = 'watch.cheer'`)).toBe('emote,words')
    // never the words
    expect(sql(`select count(*) from public.usage_events where props::text like '%go on%'`)).toBe('0')
  })

  it('records nothing more once the rider turns it off, from the apps or the database', async () => {
    expect(await api.a.community.usage.on()).toBe(true)
    expect(await api.a.community.usage.set(false)).toBe(false)
    expect(await api.a.community.usage.on()).toBe(false)
    const before = count('a')
    expect(await api.a.community.usage.track('web', '2.3.4', 'session-1234', [ev('app.open')])).toBe(0)
    sql(`insert into public.watch_guests (rider, watcher, key) values ('${uid.b}', '${uid.a}', 'k2')`)
    sql(`insert into public.watch_cheers (rider, from_user, emote) values ('${uid.b}', '${uid.a}', 'fire')`)
    sql(`delete from public.watch_guests where rider = '${uid.b}'`)
    expect(count('a')).toBe(before)
    // Bo's own still count
    expect(await api.b.community.usage.on()).toBe(true)
    expect(await api.a.community.usage.set(true)).toBe(true)
    expect(await api.a.community.usage.track('iphone', '2.3.4', 'session-1234', [ev('app.open')])).toBe(1)
  })

  it('stops at 3,000 events a day', async () => {
    sql(`insert into public.usage_events (user_id, name) select '${uid.b}', 'app.open' from generate_series(1, 3000 - (select count(*) from public.usage_events where user_id = '${uid.b}' and at > now() - interval '1 day'))`)
    expect(await api.b.community.usage.track('mac', '2.3.4', 'session-5678', [ev('app.open')])).toBe(0)
  })

  it('answers every report', () => {
    for (const view of ['overview', 'daily', 'versions', 'sittings', 'screens', 'events', 'event_props', 'hogbucks_weekly', 'spending', 'shop', 'worn', 'dares', 'watch']) {
      expect(() => sql(`select count(*) from stats.${view}`)).not.toThrow()
    }
    expect(Number(sql(`select watchers_30d from stats.overview`))).toBeGreaterThanOrEqual(1)
    expect(sql(`select count(*) from stats.screens where screen = '/you' and tab = 'shop'`)).toBe('1')
    expect(Number(sql(`select joins from stats.watch where week = date_trunc('week', now())::date`))).toBeGreaterThanOrEqual(2)
    // the sweep is scheduled
    expect(sql(`select count(*) from cron.job where jobname = 'usage-sweep'`)).toBe('1')
  })

  it('goes with the account', () => {
    sql(`delete from auth.users where id = '${uid.b}'`)
    expect(sql(`select count(*) from public.usage_events where user_id = '${uid.b}'`)).toBe('0')
  })
})
