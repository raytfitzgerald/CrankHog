import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import type { RideExtras } from '../../src/core/community/extras'
import { launchApp, type Launched } from '../e2e/launch'
import { signIn, stack, type LocalStack } from '../e2e/local-supabase'
import { activityRow, seedRider, type Rider, type Seeded } from './community-seed'

/**
 * The README's Community pictures, into docs/screenshots/: the feed, a
 * friend's profile, the same friend out riding with a wave from her, a crew
 * and Wrapped. Part of `npm run screenshots`, but
 * only when a Supabase stack runs on this machine, never the hosted project:
 *
 *   npx supabase start -x studio,edge-runtime,logflare,vector,supavisor,imgproxy,realtime,postgres-meta
 *   npm run build
 *   CRANKHOG_LIVE_SUPABASE=1 npx playwright test --config=playwright.screenshots.config.ts --project=readme tests/screenshots/community.spec.ts
 *
 * Everyone in them is made up (community-seed.ts). You and Marta are two Mac
 * app profiles, each with a year of rides, signed in to the local stack: the
 * app works out their trophy cases, profile cards and feed cards itself and
 * puts them up the way it always does. Kofi, Ines and Tom exist only in the
 * database, with a few weeks of rides each. Friendships, the crew, a duel,
 * kudos, reactions and comments are written straight into the database, as if
 * each of them had pressed the buttons.
 */

test.describe.configure({ mode: 'serial' })
test.skip(!process.env.CRANKHOG_LIVE_SUPABASE, 'opt-in: needs a local Supabase (npx supabase start)')

const OUT = join(__dirname, '../../docs/screenshots')
const WIDTH = 1600
const HEIGHT = 1000
/** The profile's totals down to the bottom of the power curve. */
const STATS_HEIGHT = 1220
const DAY = 86_400_000
const run = Date.now().toString(36)

let s: LocalStack
let you: Launched | null = null
const ids: Record<string, string> = {}

// --- The riders ----------------------------------------------------------------

const MARTA: Rider = {
  key: 'marta',
  seed: 7,
  ftp: [246, 268],
  weightKg: 61,
  lthr: 172,
  skip: 0.15,
  week: {
    1: { session: ['vo2', 'threshold', 'vo2', 'anaerobic'], hour: 6 },
    2: { session: 'drop', hour: 6 },
    3: { session: ['sweetspot', 'tempo'], hour: 6 },
    5: { session: 'long', hour: 8 },
    6: { session: 'endurance', hour: 8 },
  },
  grand: { from: '2026-06-27', courses: ['lejog', 'danube', 'pacific-coast'] },
  drops: ['ventoux', 'golden-gate', 'alpe-dhuez'],
  todayDrop: 'stelvio',
  todayScene: 'mountains',
}

const SAM: Rider = {
  key: 'sam',
  seed: 11,
  ftp: [226, 243],
  weightKg: 76,
  lthr: 168,
  skip: 0.2,
  week: {
    1: { session: ['threshold', 'vo2', 'sweetspot'], hour: 18 },
    3: { session: ['sweetspot', 'tempo'], hour: 18 },
    5: { session: 'long', hour: 9 },
    6: { session: 'drop', hour: 9 },
  },
  grand: { from: '2026-09-05', courses: ['danube'] },
  drops: ['golden-gate', 'central-park', 'tower-bridge'],
}

/** The riders who exist only in the database: their name, FTP and weight, and a seed for their rides. */
const OTHERS = [
  { key: 'kofi', name: 'Kofi Asante', ftp: 281, weightKg: 74, lthr: 170, seed: 23, status: 'Base miles till March' },
  { key: 'ines', name: 'Ines Duarte', ftp: 214, weightKg: 58, lthr: 176, seed: 31, status: null },
  { key: 'tom', name: 'Tom Okafor', ftp: 252, weightKg: 82, lthr: 165, seed: 47, status: 'New baby, slow legs' },
] as const

// --- The database, as the service role ---------------------------------------------

async function admin<T>(path: string, init: { method?: string; body?: unknown; prefer?: string } = {}): Promise<T> {
  const method = init.method ?? (init.body === undefined ? 'GET' : 'POST')
  const res = await fetch(`${s.url}${path}`, {
    method,
    headers: {
      apikey: s.service,
      authorization: `Bearer ${s.service}`,
      'content-type': 'application/json',
      ...(init.prefer ? { prefer: init.prefer } : {}),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  })
  const text = await res.text()
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${text}`)
  return (text ? JSON.parse(text) : null) as T
}

const insert = <T = unknown>(table: string, rows: unknown) => admin<T[]>(`/rest/v1/${table}`, { body: rows, prefer: 'return=representation' })

async function createUser(email: string): Promise<string> {
  const u = await admin<{ id: string }>('/auth/v1/admin/users', { body: { email, email_confirm: true } })
  return u.id
}

async function userIdOf(email: string): Promise<string> {
  const page = await admin<{ users: { id: string; email: string }[] }>(`/auth/v1/admin/users?per_page=200`)
  return page.users.find((u) => u.email === email)!.id
}

/** The pairs as accepted friendships. */
async function befriend(pairs: [string, string][]): Promise<void> {
  const at = new Date(Date.now() - 120 * DAY).toISOString()
  await insert('friendships', pairs.map(([a, b]) => ({ requester: ids[a], addressee: ids[b], status: 'accepted', created_at: at, accepted_at: at })))
}

// --- An app profile with a history -----------------------------------------------------

/** Writes a seeded history into a fresh profile's database, then reloads so every store reads it. */
async function seedProfile(page: Page, seeded: Seeded, extra: { name: string; weightKg: number; sex: 'female' | 'male'; lthr: number; race?: { date: string; name: string } }): Promise<void> {
  const streams = [...seeded.streams].map(([rideId, st]) => ({ rideId, startedAt: seeded.rides.find((r) => r.id === rideId)!.startedAt, ...st }))
  await page.evaluate(
    ({ rides, streams, ftp, journeys, extra }) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('freegaz')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const database = open.result
          const tx = database.transaction(['rides', 'rideStreams', 'ftpHistory', 'profile', 'kv', 'journeys', 'dayMarks'], 'readwrite')
          for (const r of rides) tx.objectStore('rides').put(r)
          for (const st of streams) {
            const n = st.power.length
            const f32 = (xs: number[]) => (xs.length === n ? Float32Array.from(xs) : new Float32Array(n).fill(Number.NaN))
            const ts = new Float64Array(n)
            for (let i = 0; i < n; i++) ts[i] = st.startedAt + (i + 1) * 1000
            const none = () => new Float32Array(n).fill(Number.NaN)
            tx.objectStore('rideStreams').put({
              rideId: st.rideId,
              length: n,
              ts,
              power: f32(st.power),
              cadence: f32(st.cadence),
              hr: f32(st.hr),
              speed: f32(st.speed),
              distance: f32(st.distance),
              altitude: none(),
              grade: none(),
              targetW: f32(st.targetW),
              lrBalance: none(),
              coreTemp: none(),
              skinTemp: none(),
              smo2: none(),
              lap: new Uint16Array(n),
              rr: new Float32Array(0),
              rrOffsets: new Uint32Array(n + 1),
            })
          }
          // whatever a fresh profile starts with gives way to the rider's own history
          tx.objectStore('ftpHistory').clear()
          for (const f of ftp) tx.objectStore('ftpHistory').add(f)
          tx.objectStore('profile').clear()
          tx.objectStore('profile').add({ from: ftp[0]!.date - 86_400_000, weightKg: extra.weightKg, lthr: extra.lthr, sex: extra.sex })
          tx.objectStore('kv').put({ key: 'rider.identity', value: { name: extra.name, photo: null } })
          for (const j of journeys) tx.objectStore('journeys').put(j)
          if (extra.race) tx.objectStore('dayMarks').put({ id: 'shots-race', date: extra.race.date, kind: 'event', name: extra.race.name, priority: 'A' })
          tx.oncomplete = () => {
            database.close()
            resolve()
          }
          tx.onerror = () => reject(tx.error)
        }
      }),
    { rides: seeded.rides, streams, ftp: seeded.ftp, journeys: seeded.journeys, extra },
  )
  await page.reload()
  await page.waitForLoadState('domcontentloaded')
}

async function launchRider(): Promise<Launched> {
  const app = await launchApp({ units: null, env: { CRANKHOG_CLOUD_URL: s.url, CRANKHOG_CLOUD_KEY: s.key, CRANKHOG_SHOW: '1' } })
  await app.app.evaluate(({ BrowserWindow }, size) => {
    BrowserWindow.getAllWindows()[0]?.setContentSize(size.w, size.h)
  }, { w: WIDTH, h: HEIGHT })
  await app.page.evaluate(() => window.speechSynthesis?.cancel())
  return app
}

/** Waits until the rider's profile card and rides are up, which the app does after its first sync. */
async function published(userId: string, rides: number): Promise<void> {
  await expect
    .poll(async () => (await admin<{ card: unknown }[]>(`/rest/v1/profiles?user_id=eq.${userId}&select=card`))[0]?.card ?? null, { timeout: 120_000, intervals: [1000] })
    .not.toBeNull()
  await expect
    .poll(async () => (await admin<unknown[]>(`/rest/v1/activities?user_id=eq.${userId}&select=id`)).length, { timeout: 60_000, intervals: [1000] })
    .toBeGreaterThanOrEqual(rides)
}

const recent = (seeded: Seeded) => seeded.rides.filter((r) => r.startedAt >= Date.now() - 35 * DAY).length

async function clearToasts(page: Page): Promise<void> {
  const dismiss = page.locator('button[aria-label="Dismiss"]')
  for (let left = await dismiss.count(); left > 0; left = await dismiss.count()) {
    await dismiss.first().click()
    await expect(dismiss).toHaveCount(left - 1)
  }
}

async function shot(page: Page, name: string, height = HEIGHT): Promise<void> {
  await clearToasts(page)
  await page.mouse.move(WIDTH - 10, height - 10)
  await page.waitForTimeout(800)
  await page.screenshot({ path: join(OUT, `${name}.png`), clip: { x: 0, y: 0, width: WIDTH, height } })
}

/** Scrolls the page's own scroller (the window doesn't scroll) until the card the element is in sits at the top, under the device pill. */
async function scrollToTop(el: ReturnType<Page['locator']>): Promise<void> {
  await el.evaluate((node) => {
    let card: HTMLElement | null = node as HTMLElement
    while (card && getComputedStyle(card).borderTopWidth === '0px') card = card.parentElement
    const target = card ?? (node as HTMLElement)
    target.scrollIntoView({ block: 'start' })
    let box = target.parentElement
    while (box && !(box.scrollHeight > box.clientHeight && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement
    ;(box ?? document.scrollingElement)?.scrollBy(0, -40)
  })
}

const nav = (page: Page, name: string) => page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name, exact: true }).click()

// --- The pictures ----------------------------------------------------------------------

test.beforeAll(() => {
  mkdirSync(OUT, { recursive: true })
  s = stack()
})

test.afterAll(async () => {
  await you?.close()
})

test('Marta: a year of rides, signed in, her profile card up', async () => {
  test.setTimeout(300_000)
  const seeded = seedRider(MARTA)
  // today's ride over the Stelvio: Sir Loin beaten, and her coach's line about a best on the climb
  const today = seeded.rides.at(-1)!
  const x: RideExtras = today.extras ?? {}
  x.hog = { gapM: -140, lead: 'you', waited: false, seconds: today.movingS }
  const best20 = today.mmp.find((p) => p.durationS === 1200)!.watts
  x.shoutout = { coachId: 'angry-goose', coachName: 'Angry Goose', text: `Twenty minutes at ${best20} watts up the Stelvio. I still want my bread back.`, for: 'curve:1200' }
  today.extras = x

  const marta = await launchRider()
  try {
    const email = `marta-${run}@crankhog.test`
    // her coach, her next race on her profile, and the coach's shout-outs going with her rides
    // and what her rider wears, all of it opened by her year of riding
    await marta.page.evaluate(() =>
      window.crankhog.invoke('settings.patch', {
        coach: { personaId: 'angry-goose' },
        community: { shareRace: true, shoutouts: true },
        wardrobe: { outfit: { helmet: 'helmet.cap', jersey: 'jersey.hoops-green', pants: 'pants.bibs-black', bike: 'bike.steel-green' }, eyewear: 'eyewear.classic', hair: 'auburn' },
      }),
    )
    const race = new Date(Date.now() + 101 * DAY)
    const raceKey = `${race.getFullYear()}-${String(race.getMonth() + 1).padStart(2, '0')}-${String(race.getDate()).padStart(2, '0')}`
    await seedProfile(marta.page, seeded, { name: 'Marta Lindqvist', weightKg: MARTA.weightKg, sex: 'female', lthr: MARTA.lthr, race: { date: raceKey, name: 'Lakes Spring Classic' } })
    await signIn(marta.page, s.mail, email)
    ids.marta = await userIdOf(email)
    await published(ids.marta, recent(seeded))
  } finally {
    await marta.close()
  }
})

test('Kofi, Ines and Tom: friends who only exist in the database', async () => {
  for (const o of OTHERS) {
    ids[o.key] = await createUser(`${o.key}-${run}@crankhog.test`)
    await insert('profiles', { user_id: ids[o.key], display_name: o.name, ftp_w: o.ftp, weight_kg: o.weightKg, status: o.status })
    const seeded = seedRider({
      key: o.key,
      seed: o.seed,
      ftp: [o.ftp - 10, o.ftp],
      weightKg: o.weightKg,
      lthr: o.lthr,
      skip: 0.25,
      week: { 0: { session: 'endurance', hour: 7 }, 2: { session: ['threshold', 'vo2'], hour: 19 }, 4: { session: 'sweetspot', hour: 7 }, 5: { session: 'long', hour: 9 } },
    })
    // nothing from today, so Marta's Stelvio this morning tops the feed whatever time the pictures are taken
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const last5 = seeded.rides.filter((r) => r.startedAt >= Date.now() - 35 * DAY && r.startedAt < today.getTime())
    await insert('activities', last5.map((r) => activityRow(ids[o.key]!, r, seeded.streams.get(r.id)?.power)))
  }
})

test('you: a year of rides, signed in, and friends with all of them', async () => {
  test.setTimeout(300_000)
  const seeded = seedRider(SAM)
  you = await launchRider()
  const email = `sam-${run}@crankhog.test`
  await seedProfile(you.page, seeded, { name: 'Sam Carter', weightKg: SAM.weightKg, sex: 'male', lthr: SAM.lthr })
  await signIn(you.page, s.mail, email)
  ids.sam = await userIdOf(email)
  await published(ids.sam, recent(seeded))

  await befriend([
    ['sam', 'marta'],
    ['sam', 'kofi'],
    ['sam', 'ines'],
    ['sam', 'tom'],
    ['marta', 'kofi'],
    ['marta', 'ines'],
    ['kofi', 'ines'],
  ])

  // the week's duel: you against Marta, on distance, Monday to Monday
  const monday = new Date()
  monday.setHours(0, 0, 0, 0)
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
  await insert('duels', {
    challenger: ids.sam,
    opponent: ids.marta,
    metric: 'distance',
    starts_at: monday.toISOString(),
    ends_at: new Date(monday.getTime() + 7 * DAY).toISOString(),
    status: 'accepted',
    answered_at: new Date(monday.getTime() + 3_600_000).toISOString(),
  })

  // the crew, riding the Pacific Coast together for a fortnight or so; Tom's been asked
  const [crew] = await insert<{ id: string }>('crews', { owner: ids.sam, name: 'Lakeside Wheelers', journey_course: 'pacific-coast', journey_started_at: new Date(Date.now() - 16 * DAY).toISOString() })
  const joined = new Date(Date.now() - 30 * DAY).toISOString()
  await insert('crew_members', [
    ...['sam', 'marta', 'kofi', 'ines'].map((k) => ({ crew_id: crew!.id, user_id: ids[k], invited_by: k === 'sam' ? null : ids.sam, status: 'member', joined_at: joined })),
    { crew_id: crew!.id, user_id: ids.tom, invited_by: ids.sam, status: 'invited', joined_at: null },
  ])

  // Marta's ride this morning: kudos, reactions and two comments from her friends
  const [stelvio] = await admin<{ id: string }[]>(`/rest/v1/activities?user_id=eq.${ids.marta}&order=started_at.desc&limit=1&select=id`)
  const recently = (min: number) => new Date(Date.now() - min * 60_000).toISOString()
  await insert('kudos', ['kofi', 'ines', 'sam'].map((k, i) => ({ activity_id: stelvio!.id, user_id: ids[k], created_at: recently(90 - i * 20) })))
  await insert('reactions', [
    { activity_id: stelvio!.id, user_id: ids.kofi, kind: 'fire' },
    { activity_id: stelvio!.id, user_id: ids.ines, kind: 'hog' },
    { activity_id: stelvio!.id, user_id: ids.tom, kind: 'hog' },
    { activity_id: stelvio!.id, user_id: ids.sam, kind: 'chapeau' },
  ])
  await insert('comments', [
    { activity_id: stelvio!.id, user_id: ids.kofi, body: 'The Stelvio before work. Who does that.', created_at: recently(75) },
    { activity_id: stelvio!.id, user_id: ids.ines, body: 'Save something for Saturday.', created_at: recently(40) },
  ])
  // and the rest of the feed gets a little love too
  const others = await admin<{ id: string; user_id: string }[]>(`/rest/v1/activities?user_id=in.(${ids.kofi},${ids.ines},${ids.sam})&order=started_at.desc&limit=8&select=id,user_id`)
  const fans = ['marta', 'kofi', 'ines']
  await insert(
    'kudos',
    others.flatMap((a) => fans.filter((k) => ids[k] !== a.user_id).slice(0, 2).map((k) => ({ activity_id: a.id, user_id: ids[k] }))),
  )
})

test('the feed, with reactions and a Pixel Road still', async () => {
  const page = you!.page
  // a fresh launch reads friends, crews and duels before anything is drawn
  await page.reload()
  await page.waitForLoadState('domcontentloaded')
  await nav(page, 'Community')
  const card = page.getByTestId('feed-card').first()
  await expect(card.getByTestId('feed-rider')).toHaveText('Marta Lindqvist', { timeout: 30_000 })
  await expect(card.getByTestId('shoutout')).toBeVisible()
  await expect(card.locator('canvas')).toBeVisible()
  await shot(page, 'community-feed')
})

test('a friend’s profile: avatar, totals, trophy case and power curve', async () => {
  const page = you!.page
  await page.getByTestId('feed-card').first().getByTestId('feed-rider').click()
  await expect(page.getByTestId('profile-header')).toContainText('Marta Lindqvist')
  await expect(page.getByTestId('profile-header')).toContainText('Lakes Spring Classic')
  await shot(page, 'community-profile')
  // further down (her totals and form are up top, beside her avatar): a year of training, her levels, and her power curve beside yours. All of
  // it is taller than the window, which can't be taller than the screen, so the page gets a taller viewport
  // (through CDP: Playwright's setViewportSize would also drop the screen's scale the other pictures have)
  const scale = await page.evaluate(() => window.devicePixelRatio)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: STATS_HEIGHT, deviceScaleFactor: scale, mobile: false })
  await scrollToTop(page.getByText('A year of training', { exact: true }))
  await shot(page, 'community-profile-stats', STATS_HEIGHT)
  await cdp.send('Emulation.clearDeviceMetricsOverride')
  await cdp.detach()
})

test('a friend out riding now, and a wave from her', async () => {
  test.setTimeout(180_000)
  const page = you!.page
  // Marta's out riding: the stamp her app renews every five minutes while she pedals
  await admin(`/rest/v1/profiles?user_id=eq.${ids.marta}`, { method: 'PATCH', body: { riding_at: new Date().toISOString() } })
  await page.reload()
  await page.waitForLoadState('domcontentloaded')
  await nav(page, 'Community')
  await page.getByTestId('feed-card').first().getByTestId('feed-rider').click()
  const header = page.getByTestId('profile-header')
  await expect(header).toContainText('Riding now', { timeout: 30_000 })
  await expect(header.getByTestId('wave-open')).toBeVisible()
  // and she waves first: the app asks every minute while it's on screen and nobody here is riding
  await insert('waves', { from_user: ids.marta, to_user: ids.sam })
  await expect(page.getByTestId('toast-wave')).toBeVisible({ timeout: 90_000 })
  // the wave stays up for its note: no clearing the toasts for this one
  await page.mouse.move(WIDTH - 10, HEIGHT - 10)
  await page.waitForTimeout(1200)
  await page.screenshot({ path: join(OUT, 'community-wave.png'), clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT } })
  await clearToasts(page)
  await admin(`/rest/v1/profiles?user_id=eq.${ids.marta}`, { method: 'PATCH', body: { riding_at: null } })
})

test('a crew, on a journey together', async () => {
  const page = you!.page
  await nav(page, 'Community')
  await page.getByRole('tab', { name: /Crews/ }).click()
  await page.getByTestId('crew').filter({ hasText: 'Lakeside Wheelers' }).click()
  await expect(page.getByTestId('crew-member')).toHaveCount(4, { timeout: 20_000 })
  await expect(page.getByText(/of [\d,.]+ (km|mi) \(\d+ %\)/)).toBeVisible({ timeout: 20_000 })
  await shot(page, 'community-crew')
})

test('CrankHog Wrapped', async () => {
  const page = you!.page
  const d = new Date()
  test.skip(!(d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 14)), 'Wrapped is on Home from December 1 to January 14')
  await nav(page, 'Home')
  await page.getByTestId('wrapped-home-open').click()
  await expect(page).toHaveURL(/community\/wrapped/)
  await shot(page, 'community-wrapped')
})
