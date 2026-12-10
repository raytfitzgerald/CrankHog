// Opt-in checks of the crew's captain and its invite code
// (supabase/migrations/*_crew_captains.sql) against a Supabase stack running
// on this machine, never the hosted project:
//
//   npx supabase start
//   CRANKHOG_LIVE_SUPABASE=1 npx vitest run src/cloud/crew-captain.live.test.ts
import { execFileSync } from 'node:child_process'
import { beforeAll, describe, expect, it } from 'vitest'
import { periodWindow } from '@core/community/boards'
import { CloudApi, type CloudConfig } from './api'

const LIVE = !!process.env.CRANKHOG_LIVE_SUPABASE
const DB_CONTAINER = 'supabase_db_crankhog'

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

describe.skipIf(!LIVE)('a crew’s captain and its invite code, against a local Supabase', () => {
  let cfg: CloudConfig & { mail: string }
  const run = `k${Date.now().toString(36)}`
  const who = ['a', 'b', 'c', 'd', 'e'] as const
  type Who = (typeof who)[number]
  const emails = { a: `ana-${run}@crankhog.test`, b: `bo-${run}@crankhog.test`, c: `cy-${run}@crankhog.test`, d: `di-${run}@crankhog.test`, e: `ed-${run}@crankhog.test` }
  const api: Record<Who, CloudApi> = {} as never
  const stores = { a: memoryStorage(), b: memoryStorage(), c: memoryStorage(), d: memoryStorage(), e: memoryStorage() }
  const token = (w: Who) => (JSON.parse(stores[w].getItem('crankhog-cloud')!) as { access_token: string }).access_token
  const rest = (w: Who, path: string) => fetch(`${cfg.url}/rest/v1/${path}`, { headers: { apikey: cfg.key, authorization: `Bearer ${token(w)}` } })
  const uid: Record<Who, string> = {} as never
  let crew = ''
  let code = ''
  const members = async (w: Who) => {
    const week = periodWindow('week', Date.now())
    return (await api[w].community.crewBoard(crew, week.from, week.to)).filter((m) => m.status === 'member').map((m) => m.userId)
  }
  const captainOf = async (w: Who) => (await api[w].community.crews()).find((c) => c.id === crew)?.owner

  beforeAll(async () => {
    cfg = localStack()
    for (const w of who) {
      const a = new CloudApi(cfg, stores[w])
      const at = Date.now()
      await a.sendCode(emails[w])
      await a.verifyCode(emails[w], await codeFor(cfg.mail, emails[w], at))
      api[w] = a
      await a.community.saveProfile({ displayName: { a: 'Ana', b: 'Bo', c: 'Cy', d: 'Di', e: 'Ed' }[w], photo: null, ftpW: 250, weightKg: 75, shareRides: true, status: null, card: null })
      uid[w] = (await a.community.profile())!.userId
    }
    // Ana and Bo are friends; Cy and Di are strangers to everyone
    await api.a.community.addFriend(emails.b)
    await api.b.community.addFriend(emails.a)
    crew = await api.a.community.createCrew('Code crew')
    await api.a.community.inviteToCrew(crew, uid.b)
    await api.b.community.answerCrew(crew, true)
  }, 90_000)

  it('gives every crew a code its members can read, and nobody else', async () => {
    code = (await api.a.community.crewCode(crew))!
    expect(code).toMatch(/^[A-HJKMNP-Z2-9]{8}$/)
    expect(await api.b.community.crewCode(crew)).toBe(code)
    await expect(api.c.community.crewCode(crew)).rejects.toThrow(/not in that crew/)
    // nobody reads the codes or removals themselves
    expect(sql(`select has_table_privilege('authenticated', 'public.crew_codes', 'select')`)).toBe('f')
    expect(sql(`select has_table_privilege('authenticated', 'public.crew_removals', 'select')`)).toBe('f')
  })

  it('lets anyone with the code in at once, friends or not, however it’s typed', async () => {
    const typed = `${code.slice(0, 4).toLowerCase()}-${code.slice(4)}`
    expect(await api.c.community.joinCrewByCode(typed)).toBe(crew)
    expect(await api.c.community.joinCrewByCode(code)).toBe(crew)
    expect(await members('a')).toContain(uid.c)
    await expect(api.d.community.joinCrewByCode('ZZZZ2345')).rejects.toThrow(/isn.t a crew.s/)
  })

  it('lets only the captain take someone out, and the code won’t let them back', async () => {
    await expect(api.b.community.removeFromCrew(crew, uid.c)).rejects.toThrow(/Only the captain/)
    await api.a.community.removeFromCrew(crew, uid.c)
    expect(await members('a')).not.toContain(uid.c)
    await expect(api.c.community.joinCrewByCode(code)).rejects.toThrow(/took you out/)
    // asked back by a friend in the crew, the code (or saying yes) gets them in again
    await api.a.community.addFriend(emails.c)
    await api.c.community.addFriend(emails.a)
    expect(await api.a.community.inviteToCrew(crew, uid.c)).toBe('invited')
    expect(await api.c.community.joinCrewByCode(code)).toBe(crew)
    expect(await members('a')).toContain(uid.c)
    expect(sql(`select count(*) from public.crew_removals where crew_id = '${crew}'`)).toBe('0')
  })

  it('makes a new code only for the captain, and the old one stops working', async () => {
    await expect(api.b.community.resetCrewCode(crew)).rejects.toThrow(/Only the captain/)
    const next = await api.a.community.resetCrewCode(crew)
    expect(next).not.toBe(code)
    await expect(api.d.community.joinCrewByCode(code)).rejects.toThrow(/isn.t a crew.s/)
    expect(await api.d.community.joinCrewByCode(next)).toBe(crew)
    code = next
  })

  it('hands the captaincy to someone in the crew, and on to the longest-standing when the captain leaves', async () => {
    await expect(api.b.community.makeCrewCaptain(crew, uid.c)).rejects.toThrow(/Only the captain/)
    await api.a.community.makeCrewCaptain(crew, uid.b)
    expect(await captainOf('c')).toBe(uid.b)
    await expect(api.a.community.removeFromCrew(crew, uid.d)).rejects.toThrow(/Only the captain/)
    // Bo leaves: Ana has been in longest
    await api.b.community.leaveCrew(crew)
    expect(await captainOf('c')).toBe(uid.a)
    // the captain can't hand it to someone who isn't in it
    await expect(api.a.community.makeCrewCaptain(crew, uid.b)).rejects.toThrow(/someone in the crew/)
  })

  it('keeps someone kept apart from the captain out, and caps the codes tried each day', async () => {
    await api.d.community.leaveCrew(crew)
    await api.d.community.block(uid.a)
    await expect(api.d.community.joinCrewByCode(code)).rejects.toThrow(/isn.t a crew.s/)
    // twenty a day, counted whether or not they're right
    sql(`delete from public.community_limits where user_id = '${uid.d}'`)
    for (let i = 0; i < 20; i++) await api.d.community.joinCrewByCode('ZZZZ2345').catch(() => undefined)
    await expect(api.d.community.joinCrewByCode('ZZZZ2345')).rejects.toThrow(/crew codes tried/)
  })

  const removals = (w: Who) => sql(`select count(*) from public.crew_removals where crew_id = '${crew}' and user_id = '${uid[w]}'`)

  it('keeps out anyone kept apart from anyone in the crew, captain or not', async () => {
    // Cy, a plain member, has blocked Ed
    await api.c.community.block(uid.e)
    await expect(api.e.community.joinCrewByCode(code)).rejects.toThrow(/isn.t a crew.s/)
    await api.c.community.unblock(uid.e)
    expect(await api.e.community.joinCrewByCode(code)).toBe(crew)
  })

  it('takes back an ask without locking them out, clears a removal on a yes, and lets nobody kept apart say yes', async () => {
    // an ask taken back records nothing: the code still works
    expect(await api.a.community.inviteToCrew(crew, uid.b)).toBe('invited')
    await api.a.community.removeFromCrew(crew, uid.b)
    expect(removals('b')).toBe('0')
    expect(await api.b.community.joinCrewByCode(code)).toBe(crew)
    // taken out, asked back by a friend, saying yes clears it
    await api.a.community.removeFromCrew(crew, uid.b)
    expect(removals('b')).toBe('1')
    expect(await api.a.community.inviteToCrew(crew, uid.b)).toBe('invited')
    await api.b.community.answerCrew(crew, true)
    expect(await members('a')).toContain(uid.b)
    expect(removals('b')).toBe('0')
    // asked in while someone in the crew is kept apart from them: no yes
    await api.b.community.leaveCrew(crew)
    await api.e.community.block(uid.b)
    expect(await api.a.community.inviteToCrew(crew, uid.b)).toBe('invited')
    // asked in, Bo reads the crew's rows, but not the row of Ed, who blocked him
    const rows = ((await (await rest('b', `crew_members?select=user_id&crew_id=eq.${crew}`)).json()) as { user_id: string }[]).map((r) => r.user_id)
    expect(rows).toContain(uid.a)
    expect(rows).not.toContain(uid.e)
    await expect(api.b.community.answerCrew(crew, true)).rejects.toThrow(/can.t join this crew/)
    await api.e.community.unblock(uid.b)
    await api.b.community.answerCrew(crew, false)
  })

  it('keeps someone with taken bets on the crew’s race in the crew until a month after race day', async () => {
    const race = sql(`insert into public.crew_races (crew_id, name, race_on, starts_at, kind) values ('${crew}', 'Test race', current_date, now() + interval '1 day', 'road') returning id`).split('\n')[0]!
    const legs = JSON.stringify([{ market: 'ou', rider: uid.c, side: 'under', lineS: 9000, odds: 110 }])
    sql(`insert into public.crew_bets (race_id, bettor, counter, via, legs, odds, stake, taken_at) values ('${race}', '${uid.c}', '${uid.a}', 'offer', '${legs}'::jsonb, 110, 10, now())`)
    await expect(api.a.community.removeFromCrew(crew, uid.c)).rejects.toThrow(/bets on the crew/)
    expect(await members('a')).toContain(uid.c)
    // still there a week on, for settling up; a month on, the race can be cleared
    sql(`update public.crew_races set race_on = current_date - 8, starts_at = now() - interval '8 days' where id = '${race}'`)
    await expect(api.a.community.removeFromCrew(crew, uid.c)).rejects.toThrow(/bets on the crew/)
    sql(`update public.crew_races set race_on = current_date - 32, starts_at = now() - interval '32 days' where id = '${race}'`)
    await api.a.community.removeFromCrew(crew, uid.c)
    expect(await members('a')).not.toContain(uid.c)
    sql(`delete from public.crew_races where id = '${race}'`)
  })

  it('never hands the captaincy to someone kept apart or banned, and a banned rider can’t join', async () => {
    await api.a.community.block(uid.e)
    await expect(api.a.community.makeCrewCaptain(crew, uid.e)).rejects.toThrow(/someone in the crew/)
    await api.a.community.unblock(uid.e)
    sql(`insert into public.community_bans (user_id, reason) values ('${uid.e}', 'live test')`)
    await expect(api.a.community.makeCrewCaptain(crew, uid.e)).rejects.toThrow(/someone in the crew/)
    await expect(api.e.community.joinCrewByCode(code)).rejects.toThrow(/can.t join a crew/)
    sql(`delete from public.community_bans where user_id = '${uid.e}'`)
  })
})
