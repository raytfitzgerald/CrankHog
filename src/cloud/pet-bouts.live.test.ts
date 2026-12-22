// Opt-in checks of pet bouts with friends (supabase/migrations/*_pet_bouts*.sql, *_pet_live.sql) between
// two accounts, against a Supabase stack running on this machine, never the hosted project:
//
//   npx supabase start
//   CRANKHOG_LIVE_SUPABASE=1 npx vitest run src/cloud/pet-bouts.live.test.ts
import { execFileSync } from 'node:child_process'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { boutView, type BoutRow, type TeamPick, type Turn } from '@core/battles/match'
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


const DOG: TeamPick[] = [{ id: 'pet.dog', level: 30 }, { id: 'pet.crab', level: 20 }, { id: 'pet.pigeon', level: 20 }] as TeamPick[]
const CRAB: TeamPick[] = [{ id: 'pet.crab', level: 5 }, { id: 'pet.dog', level: 5 }, { id: 'pet.pigeon', level: 5 }] as TeamPick[]
const rest: Turn = { kind: 'rest' }
const push: Turn = { kind: 'move', moveId: 'push-on' }

describe.skipIf(!LIVE)('Pet bouts, against a local Supabase', () => {
  let cfg: CloudConfig & { mail: string }
  const run = `p${Date.now().toString(36)}`
  const who = ['a', 'b', 'c'] as const
  type Who = (typeof who)[number]
  const emails = { a: `ana-${run}@crankhog.test`, b: `bo-${run}@crankhog.test`, c: `cy-${run}@crankhog.test` }
  const api: Record<Who, CloudApi> = {} as never
  const uid: Record<Who, string> = {} as never
  const bouts = (w: Who) => api[w].community.petBouts
  const see = async (w: Who, id: string): Promise<BoutRow> => (await bouts(w).mine()).find((r) => r.id === id)!
  const late = (id: string) => sql(`update public.pet_bouts set due_at = now() - interval '1 second' where id = '${id}'`)
  const secsLeft = (id: string) => Number(sql(`select round(extract(epoch from due_at - now())) from public.pet_bouts where id = '${id}'`))
  const start = async (opts: Parameters<ReturnType<typeof bouts>['ask']>[2] = {}) => {
    const id = await bouts('a').ask(uid.b, DOG, opts)
    await bouts('b').answer(id, CRAB)
    return id
  }
  const round = async (id: string, n: number, a: Turn = rest, b: Turn = rest) => {
    await bouts('a').turn(id, n, a)
    await bouts('b').turn(id, n, b)
  }

  beforeAll(async () => {
    cfg = localStack()
    for (const w of who) {
      const a = new CloudApi(cfg, memoryStorage())
      const at = Date.now()
      await a.sendCode(emails[w])
      await a.verifyCode(emails[w], await codeFor(cfg.mail, emails[w], at))
      api[w] = a
      await a.community.saveProfile({ displayName: { a: 'Ana Ames', b: 'Bo Burr', c: 'Cy Cole' }[w], photo: null, ftpW: 250, weightKg: 75, shareRides: true, status: null, card: null })
      uid[w] = (await a.community.profile())!.userId
    }
    await api.a.community.addFriend(emails.b)
    await api.b.community.addFriend(emails.a)
  }, 90_000)
  // the day's twenty asks are counted over every test here
  beforeEach(() => void sql(`update public.pet_bouts set created_at = now() - interval '2 days' where a = '${uid.a}'`))

  it('fights a ranked bout to its end, the same on both sides, each turn hidden until both are in', async () => {
    const id = await start({ ranked: true })
    await bouts('a').turn(id, 1, push)
    const bo = await see('b', id)
    expect(bo.theirsIn).toBe(true)
    expect(JSON.stringify(bo)).not.toContain('push-on')
    // the answer to the first got lost: the same turn again is fine, another isn't
    await bouts('a').turn(id, 1, push)
    await expect(bouts('a').turn(id, 1, rest)).rejects.toThrow(/already gone/)
    await bouts('b').turn(id, 1, rest)
    let a = await see('a', id)
    for (let n = 2; n < 60 && !boutView(a, uid.a)!.bout!.winner; n++) {
      const v = boutView(a, uid.a)!
      const me = v.bout!.a
      await round(id, n, me.pets[me.active]!.legs > 0 ? push : { kind: 'swap', to: me.pets.findIndex((p) => p.legs > 0) }, boutTurn(v.bout!.b))
      a = await see('a', id)
    }
    const b = await see('b', id)
    const won = boutView(a, uid.a)!.bout!
    expect(boutView(b, uid.b)!.bout).toEqual(won)
    expect(won.winner).toBe('a')
    expect(await bouts('a').result(id, 'a')).toBe('on')
    expect(boutView(await see('a', id), uid.a)!.next).toBe('settling')
    expect(await bouts('b').result(id, 'a')).toBe('over')
    expect(await see('a', id)).toMatchObject({ status: 'over', winner: 'a', ended: 'won' })
    const board = await bouts('b').board()
    expect(board.find((r) => r.userId === uid.a)).toMatchObject({ rating: 1216, wins: 1, losses: 0 })
    expect(board.find((r) => r.userId === uid.b)).toMatchObject({ rating: 1184, wins: 0, losses: 1 })
  }, 60_000)

  it('is for friends, and only the two in it can see or touch it', async () => {
    await expect(bouts('c').ask(uid.a, DOG)).rejects.toThrow(/fight a friend/)
    const id = await start()
    expect(await see('c', id)).toBeUndefined()
    await expect(bouts('c').turn(id, 1, rest)).rejects.toThrow(/isn.t on/)
    await expect(bouts('c').resign(id)).rejects.toThrow(/isn.t on/)
    await expect(bouts('c').result(id, 'a')).rejects.toThrow(/No such bout/)
    await expect(bouts('c').timeout(id)).rejects.toThrow(/No such bout/)
  })

  it('takes back an ask, turns one down, and lets one run out', async () => {
    const mine = await bouts('a').ask(uid.b, DOG)
    await expect(bouts('b').cancel(mine)).rejects.toThrow()
    await bouts('a').cancel(mine)
    expect((await see('b', mine)).status).toBe('cancelled')
    await expect(bouts('b').answer(mine, CRAB)).rejects.toThrow(/isn.t waiting/)
    const no = await bouts('a').ask(uid.b, DOG)
    await bouts('b').answer(no, null)
    expect((await see('a', no)).status).toBe('declined')
    const old = await bouts('a').ask(uid.b, DOG, { clock: 'live' })
    expect(secsLeft(old)).toBeLessThanOrEqual(900)
    late(old)
    await expect(bouts('b').answer(old, CRAB)).rejects.toThrow(/run out/)
    expect(await bouts('a').timeout(old)).toBe('gone')
  })

  it('can’t be taken by an app with other rules', async () => {
    const id = await bouts('a').ask(uid.b, DOG)
    sql(`update public.pet_bouts set rules = 2 where id = '${id}'`)
    await expect(bouts('b').answer(id, CRAB)).rejects.toThrow(/different versions/)
    expect(boutView(await see('b', id), uid.b)!.next).toBe('update')
    await bouts('b').answer(id, null)
  })

  it('gives a bout up to the other side', async () => {
    const id = await start()
    await bouts('b').resign(id)
    expect(await see('a', id)).toMatchObject({ status: 'over', winner: 'a', ended: 'resigned' })
    await expect(bouts('a').resign(id)).rejects.toThrow(/isn.t on/)
  })

  it('lets a win stand when the other side never says, and counts for nobody when they disagree', async () => {
    const id = await start()
    await expect(bouts('a').result(id, 'a')).rejects.toThrow(/only just started/)
    await round(id, 1)
    expect(await bouts('a').result(id, 'a')).toBe('on')
    expect(await bouts('b').timeout(id)).toBe('on')
    late(id)
    expect(await bouts('a').timeout(id)).toBe('over')
    expect(await see('b', id)).toMatchObject({ winner: 'a', ended: 'won' })
    const said = await start()
    await round(said, 1)
    await bouts('a').result(said, 'a')
    expect(await bouts('b').result(said, 'b')).toBe('disputed')
    const fought = await start()
    await round(fought, 1)
    await bouts('a').result(fought, 'a')
    await bouts('b').turn(fought, 2, push)
    expect(await see('a', fought)).toMatchObject({ status: 'disputed', winner: null })
  })

  it('gives a round to whoever went when the clock runs out', async () => {
    const id = await start({ clock: 'quick' })
    await bouts('b').turn(id, 1, rest)
    late(id)
    await expect(bouts('a').turn(id, 1, rest)).rejects.toThrow(/ran out/)
    expect(await bouts('b').timeout(id)).toBe('over')
    expect(await see('a', id)).toMatchObject({ winner: 'b', ended: 'timeout' })
  })

  it('fights live on the bike: time to get on, a ridden move’s Clean kept, and no loss for never getting on', async () => {
    const id = await start({ clock: 'live' })
    expect(secsLeft(id)).toBeGreaterThan(500)
    const ridden: Turn = { kind: 'move', moveId: 'snap', clean: 1.12 }
    await round(id, 1, ridden)
    expect(secsLeft(id)).toBeLessThanOrEqual(210)
    const row = await see('b', id)
    expect(row.rounds[0]?.[0]).toEqual(ridden)
    expect(boutView(row, uid.b)!.bout!.round).toBe(2)
    await bouts('a').turn(id, 2, rest)
    late(id)
    expect(await bouts('a').timeout(id)).toBe('over')
    const never = await start({ clock: 'live' })
    await bouts('a').turn(never, 1, rest)
    late(never)
    expect(await bouts('a').timeout(never)).toBe('gone')
  })

  it('settles both apps’ turns arriving at once into one round', async () => {
    const id = await start()
    await Promise.all([bouts('a').turn(id, 1, rest), bouts('b').turn(id, 1, rest), bouts('a').turn(id, 1, rest)])
    expect((await see('a', id)).round).toBe(2)
  })
})

/** Bo's side rests, or brings in whoever still stands. */
function boutTurn(side: { active: number; pets: readonly { legs: number }[] }): Turn {
  return side.pets[side.active]!.legs > 0 ? rest : { kind: 'swap', to: side.pets.findIndex((p) => p.legs > 0) }
}
