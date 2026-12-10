// A made-up crew with a race, a book and a smack board, put into a local
// Supabase for looking at the Race tab (never the hosted project):
//
//   CRANKHOG_SEED_CREW=you@crankhog.test npx vitest run src/cloud/crew-demo.seed.test.ts
//
// The rider whose email is given runs the crew; sign in as them in the web
// preview (the code is in Mailpit). Everyone else is made up.
import { execFileSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { avatarCard } from '@core/avatar/card'
import { shareCourse } from '@core/crew-race/course'
import { courseRoute } from '@core/crew-race/course'
import { nextRaceCard, type RaceCard } from '@core/crew-race/card'
import { predictionSpread, predictSplit } from '@core/crew-race/predict'
import { lineMenu, h2hOdds, parlayOdds } from '@core/crew-race/odds'
import { syntheticPoints } from '@core/routes/synthetic'
import { addDays } from '@core/workout/schedule'
import { CloudApi, type CloudConfig } from './api'

const SEED = process.env.CRANKHOG_SEED_CREW

function localStack(): CloudConfig & { mail: string } {
  const out = execFileSync('npx', ['-y', 'supabase@3.4.0', 'status', '-o', 'json'], { encoding: 'utf8' })
  const s = JSON.parse(out.slice(out.indexOf('{'))) as Record<string, string>
  return { url: s.API_URL!, key: s.PUBLISHABLE_KEY ?? s.ANON_KEY!, mail: s.MAILPIT_URL ?? s.INBUCKET_URL! }
}
const memoryStorage = () => {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
}
async function codeFor(mail: string, email: string, after: number): Promise<string> {
  for (let i = 0; i < 40; i++) {
    const list = (await (await fetch(`${mail}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)).json()) as { messages?: { ID: string; Created: string }[] }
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

describe.skipIf(!SEED)('a made-up crew race', () => {
  it('seeds it', async () => {
    const cfg = localStack()
    const run = Date.now().toString(36)
    const riders = [
      { email: SEED!, name: 'Ray', ftp: 265, kg: 78, look: { helmet: 'helmet.aero', jersey: 'jersey.flames', pants: 'pants.bibs-black', bike: 'bike.tt' }, body: { sex: 'male' as const, skin: 'fair', hair: 'brown' } },
      { email: `jack-${run}@crankhog.test`, name: 'Jack', ftp: 280, kg: 82, look: { helmet: 'helmet.road-red', jersey: 'jersey.stripes', pants: 'pants.panel', bike: 'bike.road-red' }, body: { sex: 'male' as const, skin: 'tan', hair: 'black' } },
      { email: `meghan-${run}@crankhog.test`, name: 'Meghan', ftp: 230, kg: 60, look: { helmet: 'helmet.road-white', jersey: 'jersey.ocean', pants: 'pants.tights-navy', bike: 'bike.aero' }, body: { sex: 'female' as const, skin: 'peach', hair: 'auburn' } },
      { email: `sam-${run}@crankhog.test`, name: 'Sam', ftp: 240, kg: 72, look: { helmet: 'helmet.climber', jersey: 'jersey.dots', pants: 'pants.bibs-navy', bike: 'bike.steel' }, body: { sex: 'male' as const, skin: 'brown', hair: 'black' } },
    ]
    const api: CloudApi[] = []
    const ids: string[] = []
    for (const r of riders) {
      const a = new CloudApi(cfg, memoryStorage())
      const at = Date.now()
      await a.sendCode(r.email)
      await a.verifyCode(r.email, await codeFor(cfg.mail, r.email, at))
      await a.community.saveProfile({ displayName: r.name, photo: null, ftpW: r.ftp, weightKg: r.kg, shareRides: true, status: null, card: null, avatar: avatarCard(r.look as never, r.body) })
      ids.push((await a.community.profile())!.userId)
      api.push(a)
    }
    const [ray, jack, meghan, sam] = api as [CloudApi, CloudApi, CloudApi, CloudApi]
    for (const [i, a] of [jack, meghan, sam].entries()) {
      await ray.community.addFriend(riders[i + 1]!.email)
      await a.community.addFriend(SEED!)
    }
    const crew = await ray.community.createCrew('Saturday hammer')
    for (const [i, a] of [jack, meghan, sam].entries()) {
      await ray.community.inviteToCrew(crew, ids[i + 1]!)
      await a.community.answerCrew(crew, true)
    }
    // a rolling 90 km loop and a 21 km run, made up (a real race's GPX goes here)
    const origin = { lat: 33.17, lon: -96.92 }
    const bikePoints = syntheticPoints({
      origin,
      shape: 'loop',
      spacingM: 20,
      segments: Array.from({ length: 9 }, () => [
        { kind: 'rolling' as const, lengthM: 7_000, amplitudeM: 12, wavelengthM: 1_800 },
        { kind: 'climb' as const, lengthM: 1_500, gradePct: 3 },
        { kind: 'climb' as const, lengthM: 1_500, gradePct: -3 },
      ]).flat(),
    })
    const runPoints = syntheticPoints({ origin, shape: 'loop', spacingM: 20, segments: [{ kind: 'rolling', lengthM: 21_100, amplitudeM: 6, wavelengthM: 2_500 }] })
    const bike = shareCourse('Lakeside bike course', bikePoints)
    const raceOn = addDays(new Date().toISOString().slice(0, 10), 95)
    const race = await ray.community.race.setRace(crew, {
      name: 'Lakeside 70.3',
      raceOn,
      startsAt: new Date(`${raceOn}T07:00:00`).getTime(),
      kind: 'tri-70.3',
      bunch: false,
      bikeCourse: bike,
      runCourse: shareCourse('Lakeside run course', runPoints),
      info: {
        location: 'Little Elm, Texas',
        startTime: '07:00',
        swim: { distanceM: 1931, venue: 'Lake', wetsuit: 'Legal below 76.1 °F' },
        bike: { distanceM: 90_123, terrain: 'Rolling', aidStationsKm: [24, 45, 68], cutoff: '5 h 30 min after your start' },
        run: { distanceM: 21_082, terrain: 'Rolling', cutoff: '8 h 30 min after your start' },
        weather: { highC: 28.3, lowC: 17.2, waterC: 18.9, wind: 'Often a south wind on the open roads' },
        notes: ['Two transitions: bags go to T1 the day before', 'The lake swim starts in waves from the beach', 'No drafting: 12 m between bikes'],
      },
    })
    const route = courseRoute(bike, 'seed')
    const notes = ['Long rides held up all month. Under looks fair.', 'Missed two weeks in November. I’d lean over.', 'Climbs like a mountain goat on a course with no mountains.', 'Quiet, steady, dangerous. Bet against them at your peril.']
    const cards: RaceCard[] = []
    for (const [i, r] of riders.entries()) {
      const p = predictSplit(route.profile, { ftpW: r.ftp, weightKg: r.kg, bikeKg: 8.5, cda: 0.32 }, { kind: 'tri-70.3', bunch: false, tempC: 28 })!
      const sigma = predictionSpread(p.seconds, { weeksOut: 13, ftpAgeWeeks: 3, kind: 'tri-70.3', bunch: false })
      // three weeks of predictions, moving a little each week
      const today = new Date().toISOString().slice(0, 10)
      let card: RaceCard | null = null
      for (const [w, drift] of [[-14, 240], [-7, [90, -60, 150, 30][i]!], [0, 0]] as const) {
        card = nextRaceCard(card, { seconds: p.seconds + drift, sigmaS: sigma }, (['building', 'behind', 'building', 'on-track'] as const)[i]!, { shiftPct: 0, spread: 1, note: notes[i]!, coachName: ['Drill sergeant', 'Zen master', 'Sir Loin', 'The professor'][i]!, at: Date.now() }, { today: addDays(today, w), now: Date.now() + w * 86_400_000, basis: 'seed' })
      }
      await api[i]!.community.race.join(race, true)
      await api[i]!.community.race.saveCard(race, card!, true)
      cards.push(card!)
    }
    await ray.community.race.askBookie(race, ids[2]!)
    await meghan.community.race.answerBookie(race, true)
    const line = (i: number) => ({ userId: ids[i]!, centerS: cards[i]!.line!.centerS, sigmaS: cards[i]!.line!.sigmaS })
    const rayMain = lineMenu(line(0)).main!
    await jack.community.race.placeBet(race, 'book', [{ market: 'ou', rider: ids[0]!, side: 'under', lineS: rayMain.lineS, odds: rayMain.under }], rayMain.under, 10)
    const h = h2hOdds(line(1), line(3))!
    await ray.community.race.placeBet(race, 'offer', [{ market: 'h2h', rider: ids[1]!, other: ids[3]!, odds: h.a }], h.a, 20)
    const megMain = lineMenu(line(2)).main!
    const legs = [
      { market: 'ou' as const, rider: ids[0]!, side: 'under' as const, lineS: rayMain.lineS, odds: rayMain.under },
      { market: 'ou' as const, rider: ids[2]!, side: 'over' as const, lineS: megMain.lineS, odds: megMain.over },
    ]
    await sam.community.race.placeBet(race, 'offer', legs, parlayOdds(legs.map((l) => l.odds)), 5)
    await jack.community.race.post(crew, { id: crypto.randomUUID(), body: 'Ray has been on the trainer every night this week. I’m scared @Ray', sticker: null, picture: false, mentions: [ids[0]!] })
    await sam.community.race.post(crew, { id: crypto.randomUUID(), body: null, sticker: 'broom-wagon', picture: false, mentions: [] })
    await meghan.community.race.post(crew, { id: crypto.randomUUID(), body: 'The book is open. Lines move every Monday.', sticker: null, picture: false, mentions: [] })
    expect(race).toBeTruthy()
  }, 120_000)
})
