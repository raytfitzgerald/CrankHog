// Opt-in checks of crew-mates asking each other to be friends
// (supabase/migrations/*_crew_friends.sql) against a Supabase stack running on
// this machine, never the hosted project:
//
//   npx supabase start
//   CRANKHOG_LIVE_SUPABASE=1 npx vitest run src/cloud/crew-friends.live.test.ts
import { execFileSync } from 'node:child_process'
import { beforeAll, describe, expect, it } from 'vitest'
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

describe.skipIf(!LIVE)('crew-mates asking each other to be friends, against a local Supabase', () => {
  let cfg: CloudConfig & { mail: string }
  const run = `f${Date.now().toString(36)}`
  const who = ['a', 'b', 'c', 'd', 'e'] as const
  type Who = (typeof who)[number]
  const emails = { a: `ana-${run}@crankhog.test`, b: `bo-${run}@crankhog.test`, c: `cy-${run}@crankhog.test`, d: `di-${run}@crankhog.test`, e: `ed-${run}@crankhog.test` }
  const api: Record<Who, CloudApi> = {} as never
  const stores = { a: memoryStorage(), b: memoryStorage(), c: memoryStorage(), d: memoryStorage(), e: memoryStorage() }
  const uid: Record<Who, string> = {} as never
  let crew = ''
  let other = ''
  const friendsOf = async (w: Who) => (await api[w].community.friends()).map((f) => [f.userId, f.direction])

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
    // Ana's crew: Bo, Cy and Di in it by its code, Ed only in another crew of Di's
    crew = await api.a.community.createCrew('Friendly crew')
    const code = (await api.a.community.crewCode(crew))!
    for (const w of ['b', 'c', 'd'] as const) await api[w].community.joinCrewByCode(code)
    other = await api.d.community.createCrew('Other crew')
    await api.e.community.joinCrewByCode((await api.d.community.crewCode(other))!)
  }, 90_000)

  it('lists crew-mates who aren’t friends, with the crews they share', async () => {
    const mates = await api.a.community.crewmates()
    expect(mates.map((m) => m.name).sort()).toEqual(['Bo', 'Cy', 'Di'])
    expect(mates.every((m) => m.crewIds.length === 1 && m.crewIds[0] === crew)).toBe(true)
    // Di is in both crews, and sees Ed only through the other
    const di = await api.d.community.crewmates()
    expect(di.find((m) => m.userId === uid.e)?.crewIds).toEqual([other])
  })

  it('asks a crew-mate by who they are, and their yes makes it a friendship', async () => {
    expect(await api.a.community.askCrewmate(uid.b)).toBe('requested')
    expect(await api.a.community.askCrewmate(uid.b)).toBe('pending')
    expect(await friendsOf('b')).toContainEqual([uid.a, 'incoming'])
    // asked (either way), they're off the list
    expect((await api.a.community.crewmates()).map((m) => m.userId)).not.toContain(uid.b)
    expect((await api.b.community.crewmates()).map((m) => m.userId)).not.toContain(uid.a)
    // Bo asking back says yes
    expect(await api.b.community.askCrewmate(uid.a)).toBe('accepted')
    expect(await friendsOf('a')).toContainEqual([uid.b, 'friend'])
    expect(await api.a.community.askCrewmate(uid.b)).toBe('already')
  })

  it('asks nobody outside this rider’s crews, nor this rider, nor anyone kept apart', async () => {
    // Ana and Ed share no crew
    expect(await api.a.community.askCrewmate(uid.e)).toBe('not_found')
    expect(await api.a.community.askCrewmate(uid.a)).toBe('self')
    // Cy blocks Ana: Ana sees "not found", Cy "blocked"
    await api.c.community.block(uid.a)
    expect(await api.a.community.askCrewmate(uid.c)).toBe('not_found')
    expect(await api.c.community.askCrewmate(uid.a)).toBe('blocked')
    expect((await api.a.community.crewmates()).map((m) => m.userId)).not.toContain(uid.c)
    // asked in but not joined isn't in the crew
    await api.d.community.leaveCrew(crew)
    expect(await api.a.community.askCrewmate(uid.d)).toBe('not_found')
  })

  it('counts fifty new requests a day, never a yes', async () => {
    sql(`insert into public.community_limits (user_id, what, n) values ('${uid.e}', 'friend_ask', 50)`)
    await expect(api.e.community.askCrewmate(uid.d)).rejects.toThrow(/a lot of friend requests/)
    // Di asks Ed instead, and Ed's yes still goes through
    expect(await api.d.community.askCrewmate(uid.e)).toBe('requested')
    expect(await api.e.community.askCrewmate(uid.d)).toBe('accepted')
  })

  it('keeps the helper and the tables out of the app’s reach', () => {
    expect(sql(`select has_function_privilege('authenticated', 'public.share_a_crew(uuid, uuid)', 'execute')`)).toBe('f')
    expect(sql(`select has_function_privilege('anon', 'public.ask_crewmate(uuid)', 'execute')`)).toBe('f')
    expect(sql(`select has_function_privilege('anon', 'public.my_crewmates()', 'execute')`)).toBe('f')
    expect(sql(`select has_function_privilege('authenticated', 'public.ask_crewmate(uuid)', 'execute')`)).toBe('t')
  })
})
