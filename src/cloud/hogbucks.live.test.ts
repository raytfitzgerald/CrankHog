// Opt-in checks of Hogbucks' integrity (supabase/migrations/*_hogbucks.sql, src/cloud/hogbucks.ts) against a Supabase
// stack running on this machine, never the hosted project. Every record a rider's device writes is theirs to make up,
// so this is where the bounds live: a made-up workout can't mint more than the time it claims could, time pays once,
// the top zones are capped, deleting and adding back makes nothing, the FTP jackpot needs a real paid test ride, and
// friends see the meter only while it's shared.
//
//   npx supabase@3.4.0 start -x studio,edge-runtime,logflare,vector,supavisor,imgproxy,postgres-meta,realtime
//   CRANKHOG_LIVE_SUPABASE=1 npx vitest run src/cloud/hogbucks.live.test.ts
import { execFileSync } from 'node:child_process'
import { beforeAll, describe, expect, it } from 'vitest'
import { CloudApi, type CloudConfig } from './api'

const LIVE = !!process.env.CRANKHOG_LIVE_SUPABASE
const DB_CONTAINER = 'supabase_db_crankhog'
const DAY = 86_400_000

function localStack(): CloudConfig & { mail: string } {
  const out = execFileSync('npx', ['-y', 'supabase@3.4.0', 'status', '-o', 'json'], { encoding: 'utf8' })
  const s = JSON.parse(out.slice(out.indexOf('{'))) as Record<string, string>
  return { url: s.API_URL!, key: s.PUBLISHABLE_KEY ?? s.ANON_KEY!, mail: s.MAILPIT_URL ?? s.INBUCKET_URL! }
}

const sql = (query: string): string => execFileSync('docker', ['exec', DB_CONTAINER, 'psql', '-U', 'postgres', '-d', 'postgres', '-tA', '-c', query], { encoding: 'utf8' }).trim()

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

describe.skipIf(!LIVE)('Hogbucks against a local Supabase', () => {
  let cfg: CloudConfig & { mail: string }
  const run = `h${Date.now().toString(36)}`
  const who = ['cheat', 'friend'] as const
  type Who = (typeof who)[number]
  const api: Record<Who, CloudApi> = {} as never
  const uid: Record<Who, string> = {} as never
  const now = Date.now()
  let n = 0
  const put = async (w: Who, kind: string, key: string, data: Record<string, unknown>, deleted = false) => {
    await api[w].push([{ scope: 'data', kind, key, data: deleted ? null : data, blobPath: null, deleted, hash: `h${++n}`, changedAt: Date.now() + n, deviceId: 'live' }])
  }

  beforeAll(async () => {
    cfg = localStack()
    // everyone started earning 60 days ago
    sql(`update public.hogbucks_config set epoch = now() - interval '60 days'`)
    for (const w of who) {
      const a = new CloudApi(cfg, memoryStorage())
      const email = `${w}-${run}@crankhog.test`
      const at = Date.now()
      await a.sendCode(email)
      await a.verifyCode(email, await codeFor(cfg.mail, email, at))
      api[w] = a
      await a.community.saveProfile({ displayName: w, photo: null, ftpW: 250, weightKg: 75, shareRides: true, status: null, card: null })
      uid[w] = (await a.community.profile())!.userId
      // accounts made today start today; these riders are older than Hogbucks
      sql(`update auth.users set created_at = now() - interval '400 days' where id = '${uid[w]}'`)
    }
    await api.cheat.community.addFriend(`friend-${run}@crankhog.test`)
    await api.friend.community.answerFriend(uid.cheat, true)
  }, 120_000)

  it('refuses a made-up ten-million-second workout, a future one, and more seconds than it lasted', async () => {
    const h = api.cheat.community.hogbucks
    await put('cheat', 'db:activities', 'mint', { startedAt: now - 30 * DAY, movingS: 10_000_000 })
    expect((await h.earn('db:activities', 'mint', [0, 0, 0, 0, 0, 0, 10_000_000], 'hr', 170)).reason).toBe('long')
    await put('cheat', 'db:activities', 'later', { startedAt: now - 60_000, movingS: 3600 })
    expect((await h.earn('db:activities', 'later', [0, 3600, 0, 0, 0, 0, 0], 'hr', 170)).reason).toBe('early')
    await put('cheat', 'db:activities', 'short', { startedAt: now - 20 * DAY, movingS: 600 })
    await expect(h.earn('db:activities', 'short', [0, 0, 0, 0, 0, 0, 3600], 'hr', 170)).rejects.toThrow(/More time in zones/)
  })

  it('refuses a workout under a minute, and pays a minute’s rounding over as the workout’s own length', async () => {
    const h = api.cheat.community.hogbucks
    await put('cheat', 'db:activities', 'blink', { startedAt: now - 25 * DAY, movingS: 0.001, maxHr: 200 })
    expect((await h.earn('db:activities', 'blink', [0, 0, 0, 0, 0, 0, 61], 'hr', 150)).reason).toBe('short')
    await put('cheat', 'db:activities', 'round', { startedAt: now - 24 * DAY, movingS: 600, maxHr: 160 })
    const r = await h.earn('db:activities', 'round', [0, 660, 0, 0, 0, 0, 0], 'hr', 170)
    // 600 s at Z2 is 20 (21 with a carry), never the 22 the extra minute would make
    expect(r.paid).toBeLessThanOrEqual(21)
  })

  it('pays only the part of a workout that doesn’t overlap time already paid', async () => {
    const h = api.cheat.community.hogbucks
    const at = now - 23 * DAY
    await put('cheat', 'db:activities', 'first', { startedAt: at, movingS: 3600, maxHr: 160 })
    await h.earn('db:activities', 'first', [0, 3600, 0, 0, 0, 0, 0], 'hr', 170)
    // starts 50 minutes in, an hour long: its first 10 minutes were paid already
    await put('cheat', 'db:activities', 'second', { startedAt: at + 3_000_000, movingS: 3600, maxHr: 160 })
    const r = await h.earn('db:activities', 'second', [0, 3600, 0, 0, 0, 0, 0], 'hr', 170)
    expect(r.paid).toBeGreaterThanOrEqual(99)
    expect(r.paid).toBeLessThanOrEqual(101)
  })

  it('caps what an hour can pay, however hard it says it was', async () => {
    const h = api.cheat.community.hogbucks
    // no heart rate or power: Zone 2 at most
    await put('cheat', 'db:activities', 'nohr', { startedAt: now - 19 * DAY, movingS: 3600 })
    expect((await h.earn('db:activities', 'nohr', [0, 0, 0, 0, 0, 0, 3600], 'hr', 170)).paid).toBeLessThanOrEqual(121)
    // a real-looking max heart rate: 30 min of Z5c at most, Z5b and Z5c 40 % at most
    await put('cheat', 'db:activities', 'hard', { startedAt: now - 18 * DAY, movingS: 3600, avgHr: 180, maxHr: 200 })
    expect((await h.earn('db:activities', 'hard', [0, 0, 0, 0, 0, 0, 3600], 'hr', 150)).paid).toBeLessThanOrEqual(349)
  })

  it('pays time once: copies of a paid hour pay nothing, however many keys they come under', async () => {
    const h = api.cheat.community.hogbucks
    const at = now - 17 * DAY
    await put('cheat', 'db:activities', 'real', { startedAt: at, movingS: 3600, avgHr: 150, maxHr: 170 })
    expect((await h.earn('db:activities', 'real', [0, 3600, 0, 0, 0, 0, 0], 'hr', 170)).paid).toBe(120)
    for (let i = 0; i < 3; i++) {
      await put('cheat', 'db:activities', `copy-${i}`, { startedAt: at + i * 1000, movingS: 3600, avgHr: 150, maxHr: 170 })
      const r = await h.earn('db:activities', `copy-${i}`, [0, 3600, 0, 0, 0, 0, 0], 'hr', 170)
      expect(r.reason).toBe('twin')
      expect(r.twin).toBe('workout:db:activities:real')
    }
  })

  it('makes nothing from deleting a spent workout and adding it back', async () => {
    const h = api.cheat.community.hogbucks
    const before = (await h.me(false))!
    const at = now - 16 * DAY
    await put('cheat', 'db:activities', 'spend', { startedAt: at, movingS: 30_000, avgHr: 150, maxHr: 170 })
    const paid = (await h.earn('db:activities', 'spend', [0, 30_000, 0, 0, 0, 0, 0], 'hr', 170)).paid
    // spend it all (as the shop will), then delete the workout
    sql(`insert into public.hogbucks_ledger (user_id, kind, amount, ref) values ('${uid.cheat}', 'adjust', -${before.balance + paid}, 'live:spent:${run}')`)
    await put('cheat', 'db:activities', 'spend', {}, true)
    const mid = (await h.me(false))!
    expect(mid.balance).toBe(0)
    expect(mid.owed).toBe(paid)
    // add it back under a new key: it pays, but the owed comes out first
    await put('cheat', 'db:activities', 'spend-again', { startedAt: at, movingS: 30_000, avgHr: 150, maxHr: 170 })
    const again = await h.earn('db:activities', 'spend-again', [0, 30_000, 0, 0, 0, 0, 0], 'hr', 170)
    expect(again.paid).toBe(paid)
    expect(again.kept).toBe(0)
    expect((await h.me(false))!.balance).toBe(0)
    // the original restored under its own key is a twin of the copy; with the copy gone it pays again, under its next ref
    await put('cheat', 'db:activities', 'spend', { startedAt: at, movingS: 30_000, avgHr: 150, maxHr: 170 })
    expect((await h.earn('db:activities', 'spend', [0, 30_000, 0, 0, 0, 0, 0], 'hr', 170)).reason).toBe('twin')
    await put('cheat', 'db:activities', 'spend-again', {}, true)
    const restored = await h.earn('db:activities', 'spend', [0, 30_000, 0, 0, 0, 0, 0], 'hr', 170)
    expect(restored.ref).toBe('workout:db:activities:spend#2')
  })

  it('pays the FTP jackpot only for a real, paid test ride, a little at a time', async () => {
    const h = api.cheat.community.hogbucks
    await put('cheat', 'db:ftpHistory', 'live.1', { ftpW: 2000, date: now - 10 * DAY, source: 'test-ramp' })
    expect((await h.ftp('live.1')).paid).toBe(0)
    const at = now - 9 * DAY
    await put('cheat', 'db:rides', 'test-ride', { startedAt: at, movingS: 1800, simulated: false, maxHr: 185, athlete: { ftpW: 250 }, ftpTest: { ftpW: 330 } })
    await put('cheat', 'db:ftpHistory', 'live.2', { ftpW: 330, date: at + 1_900_000, source: 'test-ramp', rideId: 'test-ride' })
    expect((await h.ftp('live.2')).paid).toBe(0)
    await h.earn('db:rides', 'test-ride', [0, 1800, 0, 0, 0, 0, 0], 'hr', 170)
    const r = await h.ftp('live.2')
    // from the ride's own 250 W, at most 30 W a test
    expect(r.paid).toBe(300)
    expect(r.to).toBe(280)
  })

  it('shows friends the meter only while it’s shared, and never the balance or the day they started', async () => {
    expect(await api.friend.community.hogbucks.card(uid.cheat)).toBeNull()
    // never to a stranger, whatever the card says
    const stranger = new CloudApi(cfg, memoryStorage())
    const email = `stranger-${run}@crankhog.test`
    const at = Date.now()
    await stranger.sendCode(email)
    await stranger.verifyCode(email, await codeFor(cfg.mail, email, at))
    sql(`update public.profiles set card = '{"meter": true}'::jsonb where user_id = '${uid.cheat}'`)
    expect(await stranger.community.hogbucks.card(uid.cheat)).toBeNull()
    sql(`update public.profiles set card = '{"meter": true}'::jsonb where user_id = '${uid.cheat}'`)
    const card = await api.friend.community.hogbucks.card(uid.cheat)
    expect(card?.earned).toBeGreaterThan(0)
    expect(card).not.toHaveProperty('balance')
    expect(card?.startedMonth).toMatch(/^\d{4}-\d{2}$/)
    sql(`update public.profiles set share_rides = false where user_id = '${uid.cheat}'`)
    expect(await api.friend.community.hogbucks.card(uid.cheat)).toBeNull()
  })
})
