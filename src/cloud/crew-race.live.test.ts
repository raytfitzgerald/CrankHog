// Opt-in checks of the crew race, the book and the smack board
// (supabase/migrations/*_crew_races.sql) against a Supabase stack running on
// this machine, never the hosted project:
//
//   npx supabase start
//   CRANKHOG_LIVE_SUPABASE=1 npx vitest run src/cloud/crew-race.live.test.ts
import { execFileSync } from 'node:child_process'
import { beforeAll, describe, expect, it } from 'vitest'
import { shareCourse } from '@core/crew-race/course'
import { nextRaceCard } from '@core/crew-race/card'
import { syntheticPoints } from '@core/routes/synthetic'
import type { Leg } from '@core/crew-race/types'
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

describe.skipIf(!LIVE)('crew races, the book and the smack board, against a local Supabase', () => {
  let cfg: CloudConfig & { mail: string }
  const run = `r${Date.now().toString(36)}`
  const who = ['a', 'b', 'c', 'd'] as const
  type Who = (typeof who)[number]
  const emails = { a: `ada-${run}@crankhog.test`, b: `ben-${run}@crankhog.test`, c: `cat-${run}@crankhog.test`, d: `dan-${run}@crankhog.test` }
  const stores = { a: memoryStorage(), b: memoryStorage(), c: memoryStorage(), d: memoryStorage() }
  const api: Record<Who, CloudApi> = {} as never
  const uid: Record<Who, string> = {} as never
  const token = (w: Who) => (JSON.parse(stores[w].getItem('crankhog-cloud')!) as { access_token: string }).access_token
  const rest = (w: Who, path: string) => fetch(`${cfg.url}/rest/v1/${path}`, { headers: { apikey: cfg.key, authorization: `Bearer ${token(w)}` } })
  const course = shareCourse('Hill loop', syntheticPoints({ segments: [{ kind: 'flat', lengthM: 20_000 }, { kind: 'climb', lengthM: 5_000, gradePct: 5 }], spacingM: 20 }))
  const today = () => new Date().toISOString().slice(0, 10)
  let crew = ''
  let race = ''

  beforeAll(async () => {
    cfg = localStack()
    for (const w of who) {
      const a = new CloudApi(cfg, stores[w])
      const at = Date.now()
      await a.sendCode(emails[w])
      await a.verifyCode(emails[w], await codeFor(cfg.mail, emails[w], at))
      api[w] = a
      await a.community.saveProfile({ displayName: { a: 'Ada', b: 'Ben', c: 'Cat', d: 'Dan' }[w], photo: null, ftpW: 250, weightKg: 75, shareRides: true, status: null, card: null })
      uid[w] = (await a.community.profile())!.userId
    }
    // Ada is friends with Ben and Cat; Ben and Cat aren't friends; Dan isn't in the crew
    for (const y of ['b', 'c'] as const) {
      await api.a.community.addFriend(emails[y])
      await api[y].community.addFriend(emails.a)
    }
    crew = await api.a.community.createCrew('Race crew')
    for (const y of ['b', 'c'] as const) {
      await api.a.community.inviteToCrew(crew, uid[y])
      await api[y].community.answerCrew(crew, true)
    }
  }, 90_000)

  it('sets a race only for whoever runs the crew, and shows it only to the crew', async () => {
    const patch = { name: 'Hogback 70.3', raceOn: '2027-03-14', startsAt: Date.parse('2027-03-14T13:00:00Z'), kind: 'tri-70.3' as const, bunch: false, bikeCourse: course, swimCourse: course, info: { location: 'Dallas, TX', startTime: '07:00', swim: { distanceM: 1931, venue: 'Lake', wetsuit: null }, bike: { distanceM: 90_123, terrain: 'Rolling', aidStationsKm: [25], cutoff: null }, run: null, weather: { highC: 28, lowC: 17, waterC: 19, wind: null }, notes: [], schedule: [{ on: '2027-03-12', text: 'Packet pickup, 12 to 6 pm' }] } }
    await expect(api.b.community.race.setRace(crew, patch)).rejects.toThrow(/Only whoever runs the crew/)
    race = await api.a.community.race.setRace(crew, patch)
    const seen = await api.c.community.race.race(crew)
    expect(seen).toEqual(expect.objectContaining({ name: 'Hogback 70.3', kind: 'tri-70.3', raceOn: '2027-03-14' }))
    expect(seen!.bikeCourse!.pts.length).toBe(course.pts.length)
    expect(seen!.swimCourse!.pts.length).toBe(course.pts.length)
    expect(seen!.info.swim?.venue).toBe('Lake')
    expect(seen!.info.schedule).toEqual([{ on: '2027-03-12', text: 'Packet pickup, 12 to 6 pm' }])
    expect(await api.d.community.race.race(crew)).toBeNull()
    // what everyone wears, for the banner: the crew only
    expect((await api.c.community.race.avatars(crew)).map((r) => r.userId).sort()).toEqual([uid.a, uid.b, uid.c].sort())
    expect(await api.d.community.race.avatars(crew)).toEqual([])
    // nobody reads the tables themselves
    expect(await (await rest('b', 'crew_races?select=id')).json()).not.toEqual(expect.arrayContaining([expect.objectContaining({ id: race })]))
  })

  it('shows a crew-mate who isn’t a friend the card only while it’s shared, and never anything else', async () => {
    for (const w of ['a', 'b', 'c'] as const) {
      await api[w].community.race.join(race, true)
      const card = nextRaceCard(null, { seconds: { a: 9_000, b: 9_600, c: 10_200 }[w], sigmaS: 500 }, 'building', null, { today: today(), now: Date.now(), basis: 'live' })
      await api[w].community.race.saveCard(race, card, true)
    }
    const fromCat = await api.c.community.race.entries(race)
    expect(fromCat.map((e) => e.name).sort()).toEqual(['Ada', 'Ben', 'Cat'])
    expect(fromCat.find((e) => e.userId === uid.b)!.card!.line!.centerS).toBe(9_600)
    await api.b.community.race.join(race, false)
    expect((await api.c.community.race.entries(race)).find((e) => e.userId === uid.b)!.card).toBeNull()
    expect((await api.b.community.race.entries(race)).find((e) => e.userId === uid.b)!.card).not.toBeNull()
    await api.b.community.race.join(race, true)
    expect(await api.d.community.race.entries(race)).toEqual([])
    // joining went on the smack board
    expect((await api.c.community.race.posts(crew, null, 50)).filter((p) => p.kind === 'joined')).toHaveLength(3)
  })

  it('counts everyone’s hours in the race by whole UTC week, from shared rides, for the crew only', async () => {
    const ride = (rideId: string, startedAt: number, movingS: number) => ({ rideId, startedAt, name: 'Endurance', kind: 'workout', movingS, distanceM: 30_000, climbM: 100, kj: 600, tss: 50, avgPower: 180, np: 190, avgHr: 135, ftpW: 250, weightKg: 75, powerTrace: [180, 190], detail: null, streamsPath: null })
    const now = new Date()
    const monday = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - ((now.getUTCDay() + 6) % 7))
    const mondayKey = new Date(monday).toISOString().slice(0, 10)
    // Ben, who isn't Cat's friend, rides this week and last
    await api.b.community.publish([ride('h1', monday + Math.min(3_600_000, (Date.now() - monday) / 2), 5_400), ride('h2', monday - 6 * 86_400_000, 3_600)])
    const ben = (await api.c.community.race.hours(race)).filter((r) => r.userId === uid.b).sort((x, y) => x.week.localeCompare(y.week))
    expect(ben).toHaveLength(12)
    expect(ben.at(-1)).toEqual({ userId: uid.b, week: mondayKey, movingS: 5_400 })
    expect(ben.at(-2)!.movingS).toBe(3_600)
    expect(ben[0]!.movingS).toBe(0)
    // everyone in the race, and nobody outside the crew
    expect(new Set((await api.c.community.race.hours(race)).map((r) => r.userId))).toEqual(new Set([uid.a, uid.b, uid.c]))
    expect(await api.d.community.race.hours(race)).toEqual([])
    // a rider who stops sharing rides counts nothing
    await api.b.community.saveProfile({ displayName: 'Ben', photo: null, ftpW: 250, weightKg: 75, shareRides: false, status: null, card: null })
    expect((await api.c.community.race.hours(race)).filter((r) => r.userId === uid.b).every((r) => r.movingS === 0)).toBe(true)
    await api.b.community.saveProfile({ displayName: 'Ben', photo: null, ftpW: 250, weightKg: 75, shareRides: true, status: null, card: null })
  })

  it('adds lines to the race lists for whoever runs the crew, and lets anyone else ask', async () => {
    const cleats = await api.a.community.race.addListItem(race, 'pack', 'bike', 'Spare cleats')
    const dinner = await api.c.community.race.addListItem(race, 'week', '2027-03-13', 'Crew dinner, 7 pm')
    // what's added, everyone sees; an ask, only its asker and whoever runs the crew
    expect((await api.b.community.race.list(race)).map((l) => l.body)).toEqual(['Spare cleats'])
    expect((await api.c.community.race.list(race)).find((l) => l.id === dinner)).toMatchObject({ status: 'asked', authorName: 'Cat', slot: '2027-03-13' })
    expect((await api.a.community.race.listAsks()).map((x) => x.id)).toEqual([dinner])
    expect(await api.b.community.race.listAsks()).toEqual([])
    await expect(api.b.community.race.answerListItem(dinner, true)).rejects.toThrow(/Only whoever runs the crew/)
    await api.a.community.race.answerListItem(dinner, true)
    expect((await api.b.community.race.list(race)).map((l) => l.body).sort()).toEqual(['Crew dinner, 7 pm', 'Spare cleats'])
    expect(await api.a.community.race.listAsks()).toEqual([])
    // only whoever runs the crew takes a line off; anyone takes back their own ask
    await api.b.community.race.dropListItem(cleats)
    expect(await api.b.community.race.list(race)).toHaveLength(2)
    const glide = await api.b.community.race.addListItem(race, 'pack', null, 'Anti-chafe')
    await api.b.community.race.dropListItem(glide)
    expect((await api.a.community.race.list(race)).some((l) => l.id === glide)).toBe(false)
    const no = await api.b.community.race.addListItem(race, 'pack', 'run', 'A second pair of shoes')
    await api.a.community.race.answerListItem(no, false)
    expect((await api.b.community.race.list(race)).some((l) => l.id === no)).toBe(false)
    // nobody outside the crew adds or reads
    await expect(api.d.community.race.addListItem(race, 'pack', null, 'Gels')).rejects.toThrow()
    expect(await api.d.community.race.list(race)).toEqual([])
    // a reported line is held back from everyone but whoever wrote it, and goes once the moderator takes it down
    await api.b.community.report('crew_list_item', dinner, 'offensive', null)
    expect((await api.b.community.race.list(race)).some((l) => l.id === dinner)).toBe(false)
    expect((await api.a.community.race.list(race)).some((l) => l.id === dinner)).toBe(false)
    expect((await api.c.community.race.list(race)).some((l) => l.id === dinner)).toBe(true)
    sql(`select public.moderate((select id from public.reports where kind = 'crew_list_item' and target_id = '${dinner}'), 'remove')`)
    expect((await api.c.community.race.list(race)).some((l) => l.id === dinner)).toBe(false)
  })

  it('never pays anyone for their own slow ride, and puts bets on the smack board', async () => {
    const over = (rider: string): Leg => ({ market: 'ou', rider, side: 'over', lineS: 9_600, odds: 100 })
    const under = (rider: string): Leg => ({ market: 'ou', rider, side: 'under', lineS: 10_200, odds: 100 })
    await expect(api.b.community.race.placeBet(race, 'offer', [over(uid.b)], 100, 10)).rejects.toThrow(/betting on yourself going slower|bet on yourself going slower/)
    await expect(api.b.community.race.placeBet(race, 'offer', [{ market: 'h2h', rider: uid.a, other: uid.b, odds: 150 }], 150, 10)).rejects.toThrow(/yourself going slower/)
    await expect(api.b.community.race.placeBet(race, 'offer', [under(uid.c), under(uid.c)], 300, 10)).rejects.toThrow(/different rider/)
    await expect(api.b.community.race.placeBet(race, 'offer', [under(uid.c)], 100, 101)).rejects.toThrow(/\$1 to \$100/)
    const offer = await api.b.community.race.placeBet(race, 'offer', [under(uid.c)], 120, 10)
    await expect(api.c.community.race.takeBet(offer)).rejects.toThrow(/win by riding slower/)
    await expect(api.b.community.race.takeBet(offer)).rejects.toThrow(/your own bet/)
    await expect(api.d.community.race.takeBet(offer)).rejects.toThrow()
    await api.a.community.race.takeBet(offer)
    await expect(api.a.community.race.takeBet(offer)).rejects.toThrow(/took that bet already/)
    const bets = await api.c.community.race.bets(race)
    expect(bets.find((x) => x.id === offer)).toEqual(expect.objectContaining({ bettor: uid.b, counter: uid.a, via: 'offer', stake: 10, odds: 120 }))
    const lines = (await api.c.community.race.posts(crew, null, 50)).map((p) => p.kind)
    expect(lines).toContain('bet')
    expect(lines).toContain('took')
    // a parlay of two riders
    await api.c.community.race.placeBet(race, 'offer', [under(uid.a), over(uid.b)], 300, 5)
  })

  it('asks a bookie, who says yes, and keeps the bookie out of bets that name them', async () => {
    await expect(api.b.community.race.askBookie(race, uid.c)).rejects.toThrow(/picks the bookie/)
    await api.a.community.race.askBookie(race, uid.b)
    expect((await api.b.community.race.bookieAsks()).map((x) => x.raceId)).toContain(race)
    await expect(api.c.community.race.placeBet(race, 'book', [under(uid.a)], 100, 10)).rejects.toThrow(/no bookie/)
    await api.b.community.race.answerBookie(race, true)
    expect((await api.c.community.race.race(crew))!.bookieStatus).toBe('accepted')
    const booked = await api.c.community.race.placeBet(race, 'book', [under(uid.a)], 100, 10)
    expect((await api.a.community.race.bets(race)).find((x) => x.id === booked)!.counter).toBe(uid.b)
    await expect(api.c.community.race.placeBet(race, 'book', [under(uid.b)], 100, 10)).rejects.toThrow(/names the bookie/)
    await expect(api.b.community.race.placeBet(race, 'book', [under(uid.c)], 100, 10)).rejects.toThrow(/bookie bets person to person/)
    await expect(api.a.community.race.askBookie(race, uid.c)).rejects.toThrow(/stays until the race is over/)
    await expect(api.b.community.race.dropBookie(race)).rejects.toThrow(/stays until the race is over/)

    function under(rider: string): Leg {
      return { market: 'ou', rider, side: 'under', lineS: 10_200, odds: 100 }
    }
  })

  it('closes betting at the start, takes results from race day, and lets whoever is owed mark it settled', async () => {
    await expect(api.c.community.race.saveResult(race, 'finished', 9_500)).rejects.toThrow(/race day/)
    sql(`update public.crew_races set starts_at = now() - interval '1 hour', race_on = current_date where id = '${race}'`)
    await expect(api.c.community.race.placeBet(race, 'offer', [{ market: 'fastest', rider: uid.a, odds: 150 }], 150, 5)).rejects.toThrow(/Betting closed/)
    await api.c.community.race.saveResult(race, 'finished', 9_500)
    await api.b.community.race.saveResult(race, 'dnf', null)
    expect((await api.a.community.race.entries(race)).find((e) => e.userId === uid.c)!.result).toEqual({ userId: uid.c, status: 'finished', seconds: 9_500 })
    await expect(api.c.community.race.markSquare(race, uid.c, 10, true)).rejects.toThrow()
    await api.c.community.race.markSquare(race, uid.a, 22, true)
    expect(await api.a.community.race.squares(race)).toEqual([expect.objectContaining({ payer: uid.a, payee: uid.c, amount: 22 })])
    expect((await api.a.community.race.posts(crew, null, 50)).map((p) => p.kind)).toEqual(expect.arrayContaining(['result', 'square']))
  })

  it('keeps the smack board in the crew, mentions in the Inbox, and reported posts held back', async () => {
    const id = crypto.randomUUID()
    await api.b.community.race.post(crew, { id, body: 'See you on the climb @Cat', sticker: 'chapeau', picture: false, mentions: [uid.c, uid.d] })
    const cat = await api.c.community.race.posts(crew, null, 50)
    expect(cat.find((p) => p.id === id)).toEqual(expect.objectContaining({ body: 'See you on the climb @Cat', sticker: 'chapeau', mentions: [uid.c] }))
    expect((await api.c.community.race.mentions(Date.now() - 60_000)).map((m) => m.id)).toContain(id)
    expect(await api.d.community.race.posts(crew, null, 50)).toEqual([])
    await api.a.community.race.react(id, 'fire', true)
    expect((await api.c.community.race.posts(crew, null, 50)).find((p) => p.id === id)!.reactions).toEqual([{ userId: uid.a, kind: 'fire' }])
    // a reported post is held back from everyone but its author, then taken down
    await api.c.community.report('crew_post', id, 'offensive', null)
    expect((await api.a.community.race.posts(crew, null, 50)).map((p) => p.id)).not.toContain(id)
    expect((await api.b.community.race.posts(crew, null, 50)).map((p) => p.id)).toContain(id)
    sql(`select public.moderate((select id from public.reports where kind = 'crew_post' and target_id = '${id}'), 'remove')`)
    expect((await api.b.community.race.posts(crew, null, 50)).map((p) => p.id)).not.toContain(id)
    // whoever runs the crew takes a post down; nobody else can take down someone else's
    const cats = crypto.randomUUID()
    await api.c.community.race.post(crew, { id: cats, body: 'Ben is sandbagging', sticker: null, picture: false, mentions: [] })
    await api.b.community.race.deletePost(cats)
    expect((await api.a.community.race.posts(crew, null, 50)).map((p) => p.id)).toContain(cats)
    await api.a.community.race.deletePost(cats)
    expect((await api.c.community.race.posts(crew, null, 50)).map((p) => p.id)).not.toContain(cats)
    expect(await (await rest('b', 'crew_posts?select=id')).json()).not.toEqual(expect.arrayContaining([expect.anything()]))
  })

  it('shows a smack board picture to the crew while its post is up, and to nobody else', async () => {
    const id = crypto.randomUUID()
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9])
    await api.b.putBlob(`crew/${id}.jpg`, jpeg)
    await api.b.community.race.post(crew, { id, body: null, sticker: null, picture: true, mentions: [] })
    const path = `${uid.b}/crew/${id}.jpg`
    expect(Array.from((await api.c.community.race.picture(path)) ?? [])).toEqual(Array.from(jpeg))
    expect(await api.d.community.race.picture(path)).toBeNull()
    await api.b.community.race.deletePost(id)
    expect(await api.c.community.race.picture(path)).toBeNull()
  })

  it('hides a blocked rider’s posts, card and bets', async () => {
    const id = crypto.randomUUID()
    await api.b.community.race.post(crew, { id, body: 'Hello', sticker: null, picture: false, mentions: [] })
    await api.c.community.block(uid.b)
    expect((await api.c.community.race.posts(crew, null, 50)).map((p) => p.author)).not.toContain(uid.b)
    expect((await api.c.community.race.entries(race)).map((e) => e.userId)).not.toContain(uid.b)
    expect((await api.c.community.race.bets(race)).some((x) => x.bettor === uid.b || x.counter === uid.b)).toBe(false)
    await api.c.community.unblock(uid.b)
  })

  it('holds a reported race name back, and keeps it down once the moderator takes it down', async () => {
    await api.c.community.report('crew_race', race, 'offensive', null)
    expect((await api.c.community.race.race(crew))!.name).toBe('Race')
    expect((await api.a.community.race.race(crew))!.name).toBe('Hogback 70.3')
    sql(`select public.moderate((select id from public.reports where kind = 'crew_race' and target_id = '${race}'), 'remove')`)
    expect((await api.b.community.race.race(crew))!.name).toBe('Race')
    await expect(api.a.community.race.setRace(crew, { name: 'Hogback again' })).rejects.toThrow(/taken down/)
    // clearing the race takes its entries and bets with it
    await api.a.community.race.clearRace(crew)
    expect(await api.b.community.race.race(crew)).toBeNull()
    expect(sql(`select count(*) from public.crew_bets where race_id = '${race}'`)).toBe('0')
  })
})
