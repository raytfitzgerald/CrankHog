import { describe, expect, it } from 'vitest'
import { challengeOf, detailsRow, fromSamples, handle, healthRows, keepRideFile, summaryRow, type Db, type FileStore, type GarminUrls } from './handler'

const app = { clientId: 'client-1', clientSecret: 'the-secret', callbackUrl: 'https://fn.test/garmin-oauth/callback', doneUrl: 'https://crankhog.test/garmin/' }
const urls: GarminUrls = {
  authorize: 'https://garmin.test/oauth2Confirm',
  token: 'https://garmin.test/token',
  userId: 'https://garmin.test/user/id',
  permissions: 'https://garmin.test/user/permissions',
  registration: 'https://garmin.test/user/registration',
  workoutCreate: 'https://garmin.test/workoutportal/workout/v2',
  workout: 'https://garmin.test/training-api/workout/v2',
  schedule: 'https://garmin.test/training-api/schedule',
  course: 'https://garmin.test/courses/v1/course',
}
const NOW = Date.UTC(2026, 11, 12, 12)

interface Call {
  url: string
  init: RequestInit
}

function fakeGarmin(reply: (call: Call) => Response) {
  const calls: Call[] = []
  const fetchImpl = (async (url: string, init: RequestInit = {}) => {
    const call = { url, init }
    calls.push(call)
    return reply(call)
  }) as unknown as typeof fetch
  return { calls, fetchImpl }
}

function fakeDb(answers: Record<string, unknown> = {}, users: Record<string, string> = { 'jwt-ray': 'user-ray' }) {
  const calls: { fn: string; args: Record<string, unknown> }[] = []
  const db: Db = {
    async rpc<T>(fn: string, args: Record<string, unknown>) {
      calls.push({ fn, args })
      const a = answers[fn]
      return (typeof a === 'function' ? (a as (x: Record<string, unknown>) => unknown)(args) : (a ?? null)) as T
    },
    async user(jwt: string) {
      return users[jwt] ?? null
    },
  }
  return { db, calls }
}

const post = (body: unknown, jwt: string | null = 'jwt-ray') =>
  new Request('https://fn.test/garmin-oauth', { method: 'POST', body: JSON.stringify(body), headers: jwt ? { authorization: `Bearer ${jwt}` } : {} })

const tokens = { access_token: 'a1', refresh_token: 'r1', expires_in: 86_400, refresh_token_expires_in: 7_775_998, token_type: 'bearer', scope: 'PARTNER_READ' }

describe('start', () => {
  it('needs a signed-in rider', async () => {
    const { db } = fakeDb()
    expect((await handle(post({ op: 'start' }, null), { app, db })).status).toBe(401)
    expect((await handle(post({ op: 'start' }, 'jwt-nobody'), { app, db })).status).toBe(401)
  })

  it('keeps the PKCE verifier on the server and answers with Garmin’s consent page', async () => {
    const { db, calls } = fakeDb()
    const res = await handle(post({ op: 'start' }), { app, db, urls })
    expect(res.status).toBe(200)
    const { url } = (await res.json()) as { url: string }
    const begin = calls.find((c) => c.fn === 'garmin_begin')!
    expect(begin.args.p_user).toBe('user-ray')
    const verifier = begin.args.p_verifier as string
    expect(verifier).toMatch(/^[A-Za-z0-9_-]{64}$/)
    const q = new URL(url).searchParams
    expect(url.startsWith(urls.authorize)).toBe(true)
    expect(Object.fromEntries(q)).toEqual({
      response_type: 'code',
      client_id: 'client-1',
      code_challenge: await challengeOf(verifier),
      code_challenge_method: 'S256',
      redirect_uri: app.callbackUrl,
      state: begin.args.p_state,
    })
    // the verifier never goes to the app
    expect(url).not.toContain(verifier)
  })

  it('says so when the server has no Garmin app set up', async () => {
    expect((await handle(post({ op: 'start' }), { app: null, db: fakeDb().db })).status).toBe(503)
  })
})

describe('callback', () => {
  const cb = (q: string) => new Request(`https://fn.test/garmin-oauth/callback?${q}`)
  const goodGarmin = () =>
    fakeGarmin((c) => {
      if (c.url === urls.token) return Response.json(tokens)
      if (c.url === urls.userId) return Response.json({ userId: 'g-user-1' })
      if (c.url === urls.permissions) return Response.json({ permissions: ['ACTIVITY_EXPORT', 'WORKOUT_IMPORT'] })
      return new Response('', { status: 404 })
    })
  const state = 'S'.repeat(32)

  it('swaps the code with the secret and the verifier, keeps the tokens, and sends the browser on', async () => {
    const { db, calls } = fakeDb({ garmin_take: [{ user_id: 'user-ray', verifier: 'v'.repeat(64) }], garmin_link: 'ok' })
    const g = goodGarmin()
    const res = await handle(cb(`code=abc123&state=${state}`), { app, db, urls, fetch: g.fetchImpl, now: () => NOW })
    expect(res.status).toBe(302)
    expect(res.headers.get('location')).toBe('https://crankhog.test/garmin/?connected=1')
    const tokenCall = g.calls.find((c) => c.url === urls.token)!
    expect((tokenCall.init.headers as Record<string, string>).authorization).toBe(`Basic ${btoa('client-1:the-secret')}`)
    expect(Object.fromEntries(new URLSearchParams(tokenCall.init.body as string))).toEqual({ grant_type: 'authorization_code', code: 'abc123', code_verifier: 'v'.repeat(64), redirect_uri: app.callbackUrl })
    expect(calls.find((c) => c.fn === 'garmin_link')!.args).toEqual({
      p_user: 'user-ray',
      p_garmin_user: 'g-user-1',
      p_permissions: ['ACTIVITY_EXPORT', 'WORKOUT_IMPORT'],
      p_access: 'a1',
      p_refresh: 'r1',
      p_access_expires: new Date(NOW + 86_400_000).toISOString(),
      p_refresh_expires: new Date(NOW + 7_775_998_000).toISOString(),
    })
  })

  it('sends the browser on with what went wrong: an old or unknown sign-in, a decline, Garmin refusing, another account', async () => {
    const run = async (q: string, answers: Record<string, unknown>, g = goodGarmin()) =>
      (await handle(cb(q), { app, db: fakeDb(answers).db, urls, fetch: g.fetchImpl, now: () => NOW })).headers.get('location')
    const pending = { garmin_take: [{ user_id: 'user-ray', verifier: 'v'.repeat(64) }] }
    expect(await run(`code=abc&state=${state}`, { garmin_take: [] })).toBe('https://crankhog.test/garmin/?error=expired')
    expect(await run('code=abc&state=bad', pending)).toBe('https://crankhog.test/garmin/?error=expired')
    expect(await run(`error=access_denied&state=${state}`, pending)).toBe('https://crankhog.test/garmin/?error=declined')
    expect(await run(`code=abc&state=${state}`, pending, fakeGarmin(() => new Response('no', { status: 400 })))).toBe('https://crankhog.test/garmin/?error=garmin')
    expect(await run(`code=abc&state=${state}`, { ...pending, garmin_link: 'taken' })).toBe('https://crankhog.test/garmin/?error=taken')
  })
})

describe('disconnect', () => {
  const row = (extra: Record<string, unknown> = {}) => ({ garmin_user_id: 'g-user-1', access: 'a1', refresh: 'r1', access_expires_at: new Date(NOW + 3_600_000).toISOString(), refresh_expires_at: null, ...extra })

  it('tells Garmin, then forgets everything', async () => {
    const { db, calls } = fakeDb({ garmin_tokens: [row()] })
    const g = fakeGarmin(() => new Response(null, { status: 204 }))
    const res = await handle(post({ op: 'disconnect' }), { app, db, urls, fetch: g.fetchImpl, now: () => NOW })
    expect(await res.json()).toEqual({ connected: false, garmin: 'removed' })
    expect(g.calls).toHaveLength(1)
    expect(g.calls[0]!.url).toBe(urls.registration)
    expect(g.calls[0]!.init.method).toBe('DELETE')
    expect((g.calls[0]!.init.headers as Record<string, string>).authorization).toBe('Bearer a1')
    expect(calls.map((c) => c.fn)).toEqual(['garmin_tokens', 'garmin_unlink'])
  })

  it('refreshes a stale token first and keeps the new pair', async () => {
    const { db, calls } = fakeDb({ garmin_tokens: [row({ access_expires_at: new Date(NOW + 60_000).toISOString() })] })
    const g = fakeGarmin((c) => (c.url === urls.token ? Response.json({ ...tokens, access_token: 'a2', refresh_token: 'r2' }) : new Response(null, { status: 204 })))
    await handle(post({ op: 'disconnect' }), { app, db, urls, fetch: g.fetchImpl, now: () => NOW })
    expect(Object.fromEntries(new URLSearchParams(g.calls[0]!.init.body as string))).toEqual({ grant_type: 'refresh_token', refresh_token: 'r1' })
    expect((g.calls[1]!.init.headers as Record<string, string>).authorization).toBe('Bearer a2')
    expect(calls.find((c) => c.fn === 'garmin_save_tokens')!.args).toMatchObject({ p_user: 'user-ray', p_access: 'a2', p_refresh: 'r2' })
  })

  it('still forgets everything when Garmin can’t be reached, and says so', async () => {
    const { db, calls } = fakeDb({ garmin_tokens: [row()] })
    const g = fakeGarmin(() => {
      throw new Error('offline')
    })
    const res = await handle(post({ op: 'disconnect' }), { app, db, urls, fetch: g.fetchImpl, now: () => NOW })
    expect(await res.json()).toEqual({ connected: false, garmin: 'not-reached' })
    expect(calls.map((c) => c.fn)).toContain('garmin_unlink')
  })

  it('has nothing to do for a rider who isn’t connected', async () => {
    const { db } = fakeDb({ garmin_tokens: [] })
    expect(await (await handle(post({ op: 'disconnect' }), { app, db, urls })).json()).toEqual({ connected: false, garmin: 'none' })
  })
})

describe('webhook', () => {
  const push = (body: unknown, client = 'client-1') => new Request('https://fn.test/garmin-oauth/webhook', { method: 'POST', body: JSON.stringify(body), headers: { 'garmin-client-id': client } })
  const summary = {
    userId: 'g-user-1',
    summaryId: '5001968355',
    activityId: 5001968355,
    activityType: 'RUNNING',
    activityName: 'Norfolk Running',
    startTimeInSeconds: 1_797_058_800,
    startTimeOffsetInSeconds: -18_000,
    durationInSeconds: 2500,
    distanceInMeters: 8000.5,
    averageHeartRateInBeatsPerMinute: 150,
    maxHeartRateInBeatsPerMinute: 171,
    totalElevationGainInMeters: 40,
    startingLatitudeInDegree: 36.85,
    startingLongitudeInDegree: -76.29,
    deviceName: 'Forerunner 965',
  }

  it('refuses a push for another client', async () => {
    const { db, calls } = fakeDb()
    expect((await handle(push({ activities: [summary] }, 'someone-else'), { app, db })).status).toBe(401)
    expect(calls).toEqual([])
  })

  it('answers 200 first and keeps each activity’s numbers, never where it started', async () => {
    const { db, calls } = fakeDb()
    const deferred: Promise<unknown>[] = []
    const res = await handle(push({ activities: [summary] }), { app, db, defer: (p) => deferred.push(p) })
    expect(res.status).toBe(200)
    await Promise.all(deferred)
    expect(calls).toEqual([
      {
        fn: 'garmin_put_activities',
        args: {
          p_garmin_user: 'g-user-1',
          p_rows: [{ activityId: '5001968355', type: 'RUNNING', name: 'Norfolk Running', start: 1_797_058_800, durationS: 2500, distanceM: 8000.5, avgHr: 150, maxHr: 171, climbM: 40, device: 'Forerunner 965' }],
        },
      },
    ])
    expect(JSON.stringify(calls)).not.toContain('36.85')
  })

  it('passes on deregistrations and permission changes', async () => {
    const { db, calls } = fakeDb()
    await handle(push({ deregistrations: [{ userId: 'g-user-1' }], userPermissionsChange: [{ userId: 'g-user-2', permissions: ['WORKOUT_IMPORT', 'bad perm'] }] }), { app, db })
    expect(calls).toEqual([
      { fn: 'garmin_deregister', args: { p_garmin_user: 'g-user-1' } },
      { fn: 'garmin_set_permissions', args: { p_garmin_user: 'g-user-2', p_permissions: ['WORKOUT_IMPORT'] } },
    ])
  })
})

describe('activity details', () => {
  it('reads moving time, power and heart rate from the samples, and keeps none of them', () => {
    // a minute at 200 W, then a 2-minute pause (the gap counts for nothing), then a minute at 300 W
    const samples = [
      ...Array.from({ length: 60 }, (_, i) => ({ startTimeInSeconds: 1000 + i, powerInWatts: 200, heartRate: 140, movingDurationInSeconds: i, latitudeInDegree: 36.8 })),
      ...Array.from({ length: 60 }, (_, i) => ({ startTimeInSeconds: 1180 + i, powerInWatts: 300, heartRate: 160, movingDurationInSeconds: 60 + i })),
    ]
    const r = fromSamples(samples)
    expect(r.movingS).toBe(119)
    expect(r.avgW).toBe(250)
    expect(r.npW).toBeGreaterThan(250)
    expect(r.hrSq).toBe(Math.round((140 * 140 * 60 + 160 * 160 * 60) / 120))
    const row = detailsRow({ userId: 'g', summaryId: '77-detail', activityId: 77, summary: { activityType: 'ROAD_BIKING', startTimeInSeconds: 1000, durationInSeconds: 240 }, samples })
    expect(row).toMatchObject({ activityId: '77', type: 'ROAD_BIKING', avgW: 250, movingS: 119 })
    expect(JSON.stringify(row)).not.toContain('36.8')
  })

  it('leaves power out of an activity without it', () => {
    expect(fromSamples([{ startTimeInSeconds: 1, heartRate: 120 }, { startTimeInSeconds: 2, heartRate: 121 }])).toMatchObject({ avgW: null, npW: null })
  })

  it('refuses a summary without an id, a start, a type or a length', () => {
    expect(summaryRow({ activityType: 'RUNNING', startTimeInSeconds: 1, durationInSeconds: 1 })).toBeNull()
    expect(summaryRow({ activityId: 1, activityType: 'RUNNING', durationInSeconds: 1 })).toBeNull()
  })
})

describe('workouts to Garmin', () => {
  const tokenRow = [{ garmin_user_id: 'g-user-1', access: 'a1', refresh: 'r1', access_expires_at: new Date(NOW + 3_600_000).toISOString(), refresh_expires_at: null }]
  const workout = { workoutName: 'Sweet spot', sport: 'CYCLING', segments: [{ segmentOrder: 1, sport: 'CYCLING', steps: [] }], workoutId: 99, ownerId: 7 }

  it('makes the workout, puts it on its day, and replaces the copy sent before', async () => {
    const { db } = fakeDb({ garmin_tokens: tokenRow })
    const g = fakeGarmin((c) => {
      if (c.url === `${urls.workout}/41` && c.init.method === 'DELETE') return new Response(null, { status: 204 })
      if (c.url === urls.workoutCreate) return Response.json({ workoutId: 42 })
      if (c.url === urls.schedule) return Response.json({ scheduleId: 7001, workoutId: 42, date: '2026-12-20' })
      return new Response('', { status: 404 })
    })
    const res = await handle(post({ op: 'sendWorkout', workout, date: '2026-12-20', replace: 41 }), { app, db, urls, fetch: g.fetchImpl, now: () => NOW })
    expect(await res.json()).toEqual({ workoutId: 42, scheduleId: 7001 })
    expect(g.calls.map((c) => [c.init.method, c.url])).toEqual([
      ['DELETE', `${urls.workout}/41`],
      ['POST', urls.workoutCreate],
      ['POST', urls.schedule],
    ])
    // Garmin's own ids never go with a new workout
    expect(JSON.parse(g.calls[1]!.init.body as string)).toEqual({ workoutName: 'Sweet spot', sport: 'CYCLING', segments: workout.segments })
    expect(JSON.parse(g.calls[2]!.init.body as string)).toEqual({ workoutId: 42, date: '2026-12-20' })
    expect((g.calls[1]!.init.headers as Record<string, string>).authorization).toBe('Bearer a1')
  })

  it('says so when the rider didn’t allow workouts, or isn’t connected', async () => {
    const g = fakeGarmin(() => new Response('', { status: 412 }))
    const refused = await handle(post({ op: 'sendWorkout', workout, date: '2026-12-20' }), { app, db: fakeDb({ garmin_tokens: tokenRow }).db, urls, fetch: g.fetchImpl, now: () => NOW })
    expect(refused.status).toBe(412)
    expect(((await refused.json()) as { message: string }).message).toMatch(/allow Workouts/)
    const none = await handle(post({ op: 'sendWorkout', workout, date: '2026-12-20' }), { app, db: fakeDb({ garmin_tokens: [] }).db, urls, now: () => NOW })
    expect(none.status).toBe(409)
  })

  it('refuses a malformed workout or day before Garmin sees it', async () => {
    const g = fakeGarmin(() => Response.json({}))
    const db = fakeDb({ garmin_tokens: tokenRow }).db
    expect((await handle(post({ op: 'sendWorkout', workout: { name: 'x' }, date: '2026-12-20' }), { app, db, urls, fetch: g.fetchImpl })).status).toBe(400)
    expect((await handle(post({ op: 'sendWorkout', workout, date: 'tomorrow' }), { app, db, urls, fetch: g.fetchImpl })).status).toBe(400)
    expect(g.calls).toEqual([])
  })

  it('removes a workout sent before, and counts one already gone as removed', async () => {
    const g = fakeGarmin(() => new Response('', { status: 404 }))
    const res = await handle(post({ op: 'removeWorkout', workoutId: 42 }), { app, db: fakeDb({ garmin_tokens: tokenRow }).db, urls, fetch: g.fetchImpl, now: () => NOW })
    expect(await res.json()).toEqual({ removed: true })
    expect(g.calls[0]).toMatchObject({ url: `${urls.workout}/42`, init: { method: 'DELETE' } })
  })
})

describe('courses to Garmin', () => {
  const tokenRow = [{ garmin_user_id: 'g-user-1', access: 'a1', refresh: 'r1', access_expires_at: new Date(NOW + 3_600_000).toISOString(), refresh_expires_at: null }]
  const course = { courseName: 'Dismal Swamp', distance: 5000, elevationGain: 50, elevationLoss: 0, activityType: 'ROAD_CYCLING', coordinateSystem: 'WGS84', geoPoints: [{ latitude: 1, longitude: 2, elevation: 3 }, { latitude: 1.1, longitude: 2, elevation: 3 }], courseId: 5 }

  it('makes the course in place of the one sent before', async () => {
    const g = fakeGarmin((c) => (c.init.method === 'DELETE' ? new Response(null, { status: 204 }) : Response.json({ courseId: 777 })))
    const res = await handle(post({ op: 'sendCourse', course, replace: 776 }), { app, db: fakeDb({ garmin_tokens: tokenRow }).db, urls, fetch: g.fetchImpl, now: () => NOW })
    expect(await res.json()).toEqual({ courseId: 777 })
    expect(g.calls.map((c) => [c.init.method, c.url])).toEqual([
      ['DELETE', `${urls.course}/776`],
      ['POST', urls.course],
    ])
    expect(JSON.parse(g.calls[1]!.init.body as string)).not.toHaveProperty('courseId')
  })

  it('says so when the rider didn’t allow courses', async () => {
    const g = fakeGarmin(() => new Response('', { status: 412 }))
    const res = await handle(post({ op: 'sendCourse', course }), { app, db: fakeDb({ garmin_tokens: tokenRow }).db, urls, fetch: g.fetchImpl, now: () => NOW })
    expect(((await res.json()) as { message: string }).message).toMatch(/allow Courses/)
  })
})

describe('health', () => {
  it('keeps a few numbers a day from sleep, HRV, the day and user metrics, by Garmin user', () => {
    const rows = healthRows({
      dailies: [{ userId: 'g1', calendarDate: '2026-12-12', restingHeartRateInBeatsPerMinute: 48, averageStressLevel: -1, bodyBatteryChargedValue: 60, bodyBatteryDrainedValue: 55, steps: 9000 }],
      sleeps: [{ userId: 'g1', calendarDate: '2026-12-12', durationInSeconds: 27000, deepSleepDurationInSeconds: 5400, lightSleepDurationInSeconds: 14400, remSleepInSeconds: 5400, awakeDurationInSeconds: 1800, overallSleepScore: { value: 82, qualifierKey: 'GOOD' }, sleepLevelsMap: { deep: [] } }],
      hrv: [{ userId: 'g1', calendarDate: '2026-12-12', lastNightAvg: 44, lastNight5MinHigh: 72, hrvValues: { '300': 32 } }],
      userMetrics: [{ userId: 'g2', calendarDate: '2026-12-11', vo2Max: 52.5, vo2MaxCycling: 55 }],
    })
    expect(rows.get('g1')).toEqual([
      { day: '2026-12-12', restingHr: 48, bbCharged: 60, bbDrained: 55 },
      { day: '2026-12-12', sleepS: 25200, deepS: 5400, remS: 5400, sleepScore: 82 },
      { day: '2026-12-12', hrv: 44, hrvHigh: 72 },
    ])
    expect(rows.get('g2')).toEqual([{ day: '2026-12-11', vo2Max: 52.5, vo2MaxCycling: 55 }])
  })

  it('passes each Garmin user’s days on, after the 200', async () => {
    const { db, calls } = fakeDb()
    const push = new Request('https://fn.test/garmin-oauth/webhook', { method: 'POST', body: JSON.stringify({ hrv: [{ userId: 'g1', calendarDate: '2026-12-12', lastNightAvg: 44 }] }), headers: { 'garmin-client-id': 'client-1' } })
    expect((await handle(push, { app, db })).status).toBe(200)
    expect(calls).toEqual([{ fn: 'garmin_put_health', args: { p_garmin_user: 'g1', p_rows: [{ day: '2026-12-12', hrv: 44 }] } }])
  })

  it('sends one row a day, so the database never sees a day twice in one go', async () => {
    const { db, calls } = fakeDb()
    const body = { hrv: [{ userId: 'g1', calendarDate: '2026-12-12', lastNightAvg: 44 }], sleeps: [{ userId: 'g1', calendarDate: '2026-12-12', durationInSeconds: 27000 }] }
    await handle(new Request('https://fn.test/garmin-oauth/webhook', { method: 'POST', body: JSON.stringify(body), headers: { 'garmin-client-id': 'client-1' } }), { app, db })
    expect(calls[0]!.args.p_rows).toEqual([{ day: '2026-12-12', sleepS: 27000, hrv: 44 }])
  })
})

describe('ride files', () => {
  const NOW2 = Date.UTC(2026, 11, 12, 12)
  const tokenRow = [{ garmin_user_id: 'g1', access: 'a1', refresh: 'r1', access_expires_at: new Date(NOW2 + 3_600_000).toISOString(), refresh_expires_at: null }]
  function store(existing: { name: string; createdAt: number }[] = []) {
    const put: string[] = []
    const removed: string[][] = []
    const files: FileStore = {
      put: async (path) => void put.push(path),
      list: async () => existing,
      remove: async (paths) => void removed.push([...paths]),
    }
    return { files, put, removed }
  }
  const push = (extra: Record<string, unknown> = {}) => ({ userId: 'g1', summaryId: '9-file', activityId: 9, fileType: 'FIT', activityType: 'ROAD_BIKING', callbackURL: 'https://apis.garmin.com/wellness-api/rest/activityFile?id=9&token=t', manual: false, ...extra })

  it('fetches an outdoor ride’s file into the rider’s storage, and lets ones past 30 days go', async () => {
    const s = store([{ name: 'old.fit', createdAt: NOW2 - 31 * 86_400_000 }, { name: 'new.fit', createdAt: NOW2 - 86_400_000 }])
    const g = fakeGarmin(() => new Response(new Uint8Array([1, 2, 3])))
    await keepRideFile(push(), { app, db: fakeDb({ garmin_user_of: 'user-ray', garmin_tokens: tokenRow }).db, files: s.files, fetch: g.fetchImpl, now: () => NOW2 })
    expect(s.put).toEqual(['user-ray/garmin/9.fit'])
    expect(s.removed).toEqual([['user-ray/garmin/old.fit']])
    expect((g.calls[0]!.init.headers as Record<string, string>).authorization).toBe('Bearer a1')
  })

  it('leaves runs, indoor rides, manual entries and links off Garmin’s API host', async () => {
    const g = fakeGarmin(() => new Response(new Uint8Array([1])))
    const s = store()
    const db = fakeDb({ garmin_user_of: 'user-ray', garmin_tokens: tokenRow }).db
    for (const extra of [{ activityType: 'RUNNING' }, { activityType: 'INDOOR_CYCLING' }, { manual: true }, { callbackURL: 'http://169.254.169.254/latest' }]) {
      await keepRideFile(push(extra), { app, db, files: s.files, fetch: g.fetchImpl, now: () => NOW2 })
    }
    expect(g.calls).toEqual([])
    expect(s.put).toEqual([])
  })

  it('deletes a rider’s ride files when Garmin says they removed CrankHog', async () => {
    const s = store([{ name: '9.fit', createdAt: NOW2 }])
    const { db, calls } = fakeDb({ garmin_user_of: 'user-ray' })
    const req = new Request('https://fn.test/garmin-oauth/webhook', { method: 'POST', body: JSON.stringify({ deregistrations: [{ userId: 'g1' }] }), headers: { 'garmin-client-id': 'client-1' } })
    await handle(req, { app, db, files: s.files })
    expect(calls.map((c) => c.fn)).toEqual(['garmin_user_of', 'garmin_deregister'])
    expect(s.removed).toEqual([['user-ray/garmin/9.fit']])
  })
})
