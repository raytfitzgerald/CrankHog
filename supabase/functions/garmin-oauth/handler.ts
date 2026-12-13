// CrankHog's Garmin Connect server: the only place CrankHog's Garmin client
// secret is used and Garmin tokens are kept (Garmin's rules: the code swap and
// refreshes happen on a server, never in an app). Three doors:
//
// - POST { op: 'start' | 'disconnect' | 'sendWorkout' | 'removeWorkout' | 'sendCourse' | 'removeCourse' } from
//   a signed-in rider's app (its CrankHog session in Authorization). Start makes
//   a PKCE verifier, keeps it here, and answers with Garmin's consent page to
//   open. Disconnect tells Garmin (DELETE registration, refreshing the token
//   first when it's stale) and deletes the tokens, the activities and the
//   rider's synced copies. sendWorkout puts a workout the app built
//   (core/workout/garmin-workout.ts) in the rider's Garmin Connect and on its
//   day there (Training API: create, then schedule), in place of the copy sent
//   before when given its id; removeWorkout takes one sent before away;
//   sendCourse and removeCourse do the same for a route (Courses API,
//   core/routes/garmin-course.ts), which Garmin syncs to the rider's devices.
// - GET /callback, where Garmin sends the rider's browser back: the code is
//   swapped for tokens (in Vault, never sent to an app), the rider's Garmin id
//   and permissions are read, and the browser goes on to crankhog.app/garmin/.
// - POST /webhook, where Garmin pushes activities, their details,
//   deregistrations and permission changes, and (Health API) each day's sleep,
//   overnight HRV, resting heart rate, stress, Body Battery and VO2 max, of
//   which a few numbers a day are kept (`healthRows`), and the one-time links to
//   ride files (`activityFiles`): an outdoor ride's or a multisport's FIT file
//   is fetched into the rider's own storage as garmin/<id>.fit and kept 30 days
//   for race pace (`keepRideFiles`), deleted when they disconnect. Answered 200 at once, as Garmin
//   requires; the work carries on after (`defer`). Only the summary numbers of
//   each activity are kept (core/sport/garmin-activity.ts `GarminSummary`):
//   the details' samples are read for power, moving time and heart rate, and
//   dropped, GPS and all.
//
// Plain web APIs only (Request, Response, fetch, crypto), so the tests run it
// under Node; index.ts serves it on Supabase's Deno runtime. The database is
// reached through `Db`: security-definer functions in
// supabase/migrations/*_garmin.sql, as service_role.

export interface GarminApp {
  clientId: string
  clientSecret: string
  /** Where Garmin sends the browser back: exactly the OAuth redirect URL set in Garmin's developer portal. */
  callbackUrl: string
  /** The page the browser lands on afterwards (crankhog.app/garmin/), with ?connected=1 or ?error=… */
  doneUrl: string
}

export interface Db {
  rpc<T = unknown>(fn: string, args: Record<string, unknown>): Promise<T>
  /** The CrankHog rider a session token belongs to, or null. */
  user(jwt: string): Promise<string | null>
}

export interface GarminUrls {
  authorize: string
  token: string
  userId: string
  permissions: string
  registration: string
  /** Training API: a new workout (POST), one workout by id (`/{id}`: DELETE), and a workout on a day (POST). */
  workoutCreate: string
  workout: string
  schedule: string
  /** Courses API: a new course (POST), one course by id (`/{id}`: DELETE). */
  course: string
}

export const GARMIN_URLS: GarminUrls = {
  authorize: 'https://connect.garmin.com/oauth2Confirm',
  token: 'https://diauth.garmin.com/di-oauth2-service/oauth/token',
  userId: 'https://apis.garmin.com/partner-gateway/rest/user/id',
  permissions: 'https://apis.garmin.com/partner-gateway/rest/user/permissions',
  registration: 'https://apis.garmin.com/partner-gateway/rest/user/registration',
  workoutCreate: 'https://apis.garmin.com/workoutportal/workout/v2',
  workout: 'https://apis.garmin.com/training-api/workout/v2',
  schedule: 'https://apis.garmin.com/training-api/schedule',
  course: 'https://apis.garmin.com/training-api/courses/v1/course',
}

/** The rider's own storage folder (the `crankhog` bucket, `<user id>/…`), as the service role reaches it. */
export interface FileStore {
  put(path: string, bytes: Uint8Array): Promise<void>
  /** Files directly under `prefix`, with when each was made (ms). */
  list(prefix: string): Promise<{ name: string; createdAt: number }[]>
  remove(paths: readonly string[]): Promise<void>
}

export interface Deps {
  app: GarminApp | null
  db: Db
  /** Where ride files go; without it they're left (tests, a server set up without Storage). */
  files?: FileStore
  urls?: GarminUrls
  fetch?: typeof fetch
  /** Work that goes on after the answer (EdgeRuntime.waitUntil). */
  defer?: (work: Promise<unknown>) => void
  now?: () => number
}

const MAX_OP_BODY = 2_000
/** A workout of 100 steps is well under this, and a course of 10,000 points (about 70 bytes each) under it too. */
const MAX_WORKOUT_BODY = 1_000_000
/** An activity's details hold a sample a second, so a long ride's push is big; past this it's refused. */
const MAX_PUSH_BODY = 40_000_000
/** Refresh a token this close to its end (Garmin's advice: 600 s or more). */
const REFRESH_EARLY_MS = 15 * 60_000

export async function handle(req: Request, deps: Deps): Promise<Response> {
  const path = new URL(req.url).pathname.replace(/\/+$/, '')
  if (path.endsWith('/callback')) return req.method === 'GET' ? callback(req, deps) : json(405, { message: 'GET only' })
  if (path.endsWith('/webhook')) return req.method === 'POST' ? webhook(req, deps) : json(405, { message: 'POST only' })
  if (req.method !== 'POST') return json(405, { message: 'POST only' })
  return op(req, deps)
}

// The rider's app ------------------------------------------------------------------------------

async function op(req: Request, deps: Deps): Promise<Response> {
  const { app, db } = deps
  if (!app) return json(503, { message: 'Garmin Connect isn’t set up on this server' })
  const jwt = /^Bearer\s+(\S+)$/i.exec(req.headers.get('authorization') ?? '')?.[1]
  const user = jwt ? await db.user(jwt).catch(() => null) : null
  if (!user) return json(401, { message: 'Sign in to CrankHog first' })
  const text = await req.text()
  if (text.length > MAX_WORKOUT_BODY) return json(413, { message: 'Too big' })
  let body: { op?: unknown; workout?: unknown; date?: unknown; replace?: unknown; workoutId?: unknown; course?: unknown; courseId?: unknown }
  try {
    body = JSON.parse(text) as typeof body
  } catch {
    return json(400, { message: 'Bad request' })
  }
  if (text.length > MAX_OP_BODY && body.op !== 'sendWorkout' && body.op !== 'sendCourse') return json(413, { message: 'Too big' })
  try {
    if (body.op === 'start') return json(200, { url: await start(user, deps) })
    if (body.op === 'disconnect') return json(200, await disconnect(user, deps))
    if (body.op === 'sendWorkout') return await sendWorkout(user, body, deps)
    if (body.op === 'removeWorkout') return await removeWorkout(user, body, deps)
    if (body.op === 'sendCourse') return await sendCourse(user, body, deps)
    if (body.op === 'removeCourse') return await removeCourse(user, body, deps)
  } catch {
    return json(502, { message: 'Garmin or the database didn’t answer' })
  }
  return json(400, { message: 'Bad request' })
}

// Workouts to the rider's Garmin (Training API) -------------------------------------------------------

const DAY = /^\d{4}-\d{2}-\d{2}$/
const isId = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v > 0

/** The rider's token for a Training API call, or a response saying why there isn't one. */
async function trainingToken(user: string, deps: Deps): Promise<string | Response> {
  const rows = await deps.db.rpc<TokenRow[]>('garmin_tokens', { p_user: user })
  const row = rows?.[0]
  if (!row) return json(409, { message: 'Garmin Connect isn’t connected' })
  const access = await usableToken(user, row, deps)
  return access ?? json(401, { message: 'Garmin needs you to connect again: disconnect and connect Garmin Connect in Settings → Connections' })
}

/** Garmin's refusal in the rider's words (412: they didn't allow workouts, or courses; 429: too many today). */
async function garminRefused(res: Response, what: 'workout' | 'course' = 'workout'): Promise<Response> {
  if (res.status === 412) return json(412, { message: `Garmin isn’t letting CrankHog send ${what}s: allow ${what === 'course' ? 'Courses' : 'Workouts'} for CrankHog in Garmin Connect, under Connected apps` })
  if (res.status === 429) return json(429, { message: `Garmin has had enough ${what}s from you for now. Try again later` })
  if (res.status === 401 || res.status === 403) return json(401, { message: 'Garmin needs you to connect again: disconnect and connect Garmin Connect in Settings → Connections' })
  let detail = ''
  try {
    const b = (await res.json()) as { message?: unknown; errorMessage?: unknown }
    const m = typeof b.errorMessage === 'string' ? b.errorMessage : typeof b.message === 'string' ? b.message : ''
    detail = m ? `: ${m.slice(0, 200)}` : ''
  } catch {
    // no words from Garmin
  }
  return json(502, { message: `Garmin didn’t take the ${what}${detail}` })
}

async function sendWorkout(user: string, body: { workout?: unknown; date?: unknown; replace?: unknown }, deps: Deps): Promise<Response> {
  const { urls = GARMIN_URLS } = deps
  const f = deps.fetch ?? fetch
  const w = body.workout
  if (!w || typeof w !== 'object' || Array.isArray(w) || typeof body.date !== 'string' || !DAY.test(body.date)) return json(400, { message: 'Bad request' })
  const workout = w as Record<string, unknown>
  if (typeof workout.workoutName !== 'string' || !Array.isArray(workout.segments)) return json(400, { message: 'Bad request' })
  const token = await trainingToken(user, deps)
  if (typeof token !== 'string') return token
  const auth = { authorization: `Bearer ${token}`, accept: 'application/json' }
  // the copy sent before goes first, so a moved or changed session is one workout there, not two
  if (isId(body.replace)) {
    const old = await f(`${urls.workout}/${body.replace}`, { method: 'DELETE', headers: auth })
    if (!old.ok && old.status !== 404) return garminRefused(old)
  }
  // Garmin fills in its own ids and estimates
  const clean = Object.fromEntries(Object.entries(workout).filter(([k]) => k !== 'workoutId' && k !== 'ownerId'))
  const made = await f(urls.workoutCreate, { method: 'POST', headers: { ...auth, 'content-type': 'application/json' }, body: JSON.stringify(clean) })
  if (!made.ok) return garminRefused(made)
  const workoutId = ((await made.json()) as { workoutId?: unknown }).workoutId
  if (!isId(workoutId)) return json(502, { message: 'Garmin didn’t say which workout it made' })
  const placed = await f(urls.schedule, { method: 'POST', headers: { ...auth, 'content-type': 'application/json' }, body: JSON.stringify({ workoutId, date: body.date }) })
  if (!placed.ok) return garminRefused(placed)
  const scheduleId = await placed
    .json()
    .then((b: unknown) => (b && typeof b === 'object' ? (b as { scheduleId?: unknown }).scheduleId : typeof b === 'number' ? b : null))
    .catch(() => null)
  return json(200, { workoutId, scheduleId: isId(scheduleId) ? scheduleId : null })
}

async function removeWorkout(user: string, body: { workoutId?: unknown }, deps: Deps): Promise<Response> {
  const { urls = GARMIN_URLS } = deps
  const f = deps.fetch ?? fetch
  if (!isId(body.workoutId)) return json(400, { message: 'Bad request' })
  const token = await trainingToken(user, deps)
  if (typeof token !== 'string') return token
  const res = await f(`${urls.workout}/${body.workoutId}`, { method: 'DELETE', headers: { authorization: `Bearer ${token}` } })
  // gone already (deleted in Garmin Connect) is gone
  if (!res.ok && res.status !== 404) return garminRefused(res)
  return json(200, { removed: true })
}

async function sendCourse(user: string, body: { course?: unknown; replace?: unknown }, deps: Deps): Promise<Response> {
  const { urls = GARMIN_URLS } = deps
  const f = deps.fetch ?? fetch
  const c = body.course
  if (!c || typeof c !== 'object' || Array.isArray(c)) return json(400, { message: 'Bad request' })
  const course = c as Record<string, unknown>
  if (typeof course.courseName !== 'string' || !Array.isArray(course.geoPoints) || course.geoPoints.length < 2 || course.geoPoints.length > 10_000) return json(400, { message: 'Bad request' })
  const token = await trainingToken(user, deps)
  if (typeof token !== 'string') return token
  const auth = { authorization: `Bearer ${token}`, accept: 'application/json' }
  // the copy sent before goes first, so a course sent again is one course there
  if (isId(body.replace)) {
    const old = await f(`${urls.course}/${body.replace}`, { method: 'DELETE', headers: auth })
    if (!old.ok && old.status !== 404) return garminRefused(old, 'course')
  }
  const clean = Object.fromEntries(Object.entries(course).filter(([k]) => k !== 'courseId'))
  const made = await f(urls.course, { method: 'POST', headers: { ...auth, 'content-type': 'application/json' }, body: JSON.stringify(clean) })
  if (!made.ok) return garminRefused(made, 'course')
  const courseId = ((await made.json()) as { courseId?: unknown }).courseId
  if (!isId(courseId)) return json(502, { message: 'Garmin didn’t say which course it made' })
  return json(200, { courseId })
}

async function removeCourse(user: string, body: { courseId?: unknown }, deps: Deps): Promise<Response> {
  const { urls = GARMIN_URLS } = deps
  const f = deps.fetch ?? fetch
  if (!isId(body.courseId)) return json(400, { message: 'Bad request' })
  const token = await trainingToken(user, deps)
  if (typeof token !== 'string') return token
  const res = await f(`${urls.course}/${body.courseId}`, { method: 'DELETE', headers: { authorization: `Bearer ${token}` } })
  if (!res.ok && res.status !== 404) return garminRefused(res, 'course')
  return json(200, { removed: true })
}

async function start(user: string, { app, db, urls = GARMIN_URLS }: Deps): Promise<string> {
  const verifier = randomToken(48)
  const state = randomToken(24)
  await db.rpc('garmin_begin', { p_user: user, p_state: state, p_verifier: verifier })
  const q = new URLSearchParams({
    response_type: 'code',
    client_id: app!.clientId,
    code_challenge: await challengeOf(verifier),
    code_challenge_method: 'S256',
    redirect_uri: app!.callbackUrl,
    state,
  })
  return `${urls.authorize}?${q.toString()}`
}

interface TokenRow {
  garmin_user_id: string
  access: string | null
  refresh: string | null
  access_expires_at: string | null
  refresh_expires_at: string | null
}

/** Tells Garmin, then forgets everything. `garmin`: whether Garmin took it (if not, the rider is told to remove CrankHog in Garmin Connect too). */
async function disconnect(user: string, deps: Deps): Promise<{ connected: false; garmin: 'removed' | 'not-reached' | 'none' }> {
  const { db, urls = GARMIN_URLS } = deps
  const f = deps.fetch ?? fetch
  const rows = await db.rpc<TokenRow[]>('garmin_tokens', { p_user: user })
  const row = rows?.[0]
  if (!row) return { connected: false, garmin: 'none' }
  let garmin: 'removed' | 'not-reached' = 'not-reached'
  try {
    const access = await usableToken(user, row, deps)
    if (access) {
      const res = await f(urls.registration, { method: 'DELETE', headers: { authorization: `Bearer ${access}` } })
      // gone already (removed in Garmin Connect) counts as removed
      if (res.ok || res.status === 404) garmin = 'removed'
    }
  } catch {
    // Garmin unreachable: everything here still goes, and the rider is told to finish in Garmin Connect
  }
  await db.rpc('garmin_unlink', { p_user: user })
  await dropRideFiles(user, deps).catch(() => undefined)
  return { connected: false, garmin }
}

/** An access token good for a while yet, refreshed (and the new pair kept) when it's near its end; null when it can't be. */
async function usableToken(user: string, row: TokenRow, deps: Deps): Promise<string | null> {
  const now = (deps.now ?? Date.now)()
  const expires = row.access_expires_at ? Date.parse(row.access_expires_at) : 0
  if (row.access && expires - REFRESH_EARLY_MS > now) return row.access
  if (!row.refresh) return null
  const t = await tokenRequest(deps, { grant_type: 'refresh_token', refresh_token: row.refresh })
  if (!t) return null
  await deps.db.rpc('garmin_save_tokens', { p_user: user, ...tokenArgs(t, now) })
  return t.access_token
}

interface Tokens {
  access_token: string
  refresh_token: string
  expires_in: number
  refresh_token_expires_in?: number
}

/** POSTs to Garmin's token endpoint with the client id and secret as Basic auth (Garmin's OAuth 2.0 spec). */
async function tokenRequest({ app, urls = GARMIN_URLS, fetch: f = fetch }: Deps, form: Record<string, string>): Promise<Tokens | null> {
  const res = await f(urls.token, {
    method: 'POST',
    headers: { authorization: `Basic ${btoa(`${app!.clientId}:${app!.clientSecret}`)}`, 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
    body: new URLSearchParams(form).toString(),
  })
  if (!res.ok) return null
  const t = (await res.json()) as Partial<Tokens>
  if (typeof t.access_token !== 'string' || typeof t.refresh_token !== 'string' || typeof t.expires_in !== 'number') return null
  return t as Tokens
}

const tokenArgs = (t: Tokens, now: number) => ({
  p_access: t.access_token,
  p_refresh: t.refresh_token,
  p_access_expires: new Date(now + t.expires_in * 1000).toISOString(),
  p_refresh_expires: typeof t.refresh_token_expires_in === 'number' ? new Date(now + t.refresh_token_expires_in * 1000).toISOString() : null,
})

// Garmin sends the browser back ------------------------------------------------------------------

async function callback(req: Request, deps: Deps): Promise<Response> {
  const { app, db, urls = GARMIN_URLS } = deps
  const f = deps.fetch ?? fetch
  const done = (q: string) => (app ? redirect(`${app.doneUrl}?${q}`) : json(503, { message: 'Garmin Connect isn’t set up on this server' }))
  if (!app) return done('')
  const p = new URL(req.url).searchParams
  const state = p.get('state') ?? ''
  if (!/^[A-Za-z0-9_-]{20,200}$/.test(state)) return done('error=expired')
  let pending: { user_id: string; verifier: string }[]
  try {
    pending = await db.rpc<{ user_id: string; verifier: string }[]>('garmin_take', { p_state: state })
  } catch {
    return done('error=server')
  }
  const sign = pending?.[0]
  if (!sign) return done('error=expired')
  const code = p.get('code') ?? ''
  if (p.get('error') || !/^[A-Za-z0-9._~+/=-]{1,500}$/.test(code)) return done('error=declined')
  try {
    const now = (deps.now ?? Date.now)()
    const t = await tokenRequest(deps, { grant_type: 'authorization_code', code, code_verifier: sign.verifier, redirect_uri: app.callbackUrl })
    if (!t) return done('error=garmin')
    const auth = { authorization: `Bearer ${t.access_token}`, accept: 'application/json' }
    const idRes = await f(urls.userId, { headers: auth })
    const garminUser = idRes.ok ? ((await idRes.json()) as { userId?: unknown }).userId : null
    if (typeof garminUser !== 'string' || !/^[A-Za-z0-9-]{1,100}$/.test(garminUser)) return done('error=garmin')
    const permRes = await f(urls.permissions, { headers: auth })
    const permissions = permRes.ok ? permissionsOf(await permRes.json()) : []
    const linked = await db.rpc<string>('garmin_link', { p_user: sign.user_id, p_garmin_user: garminUser, p_permissions: permissions, ...tokenArgs(t, now) })
    if (linked === 'taken') return done('error=taken')
    return done('connected=1')
  } catch {
    return done('error=server')
  }
}

/** Garmin's permissions answer: `{ "permissions": [...] }`, or a bare list. */
function permissionsOf(body: unknown): string[] {
  const list = Array.isArray(body) ? body : body && typeof body === 'object' ? (body as { permissions?: unknown }).permissions : null
  return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string' && /^[A-Z_]{1,60}$/.test(x)).slice(0, 20) : []
}

// Garmin's pushes ---------------------------------------------------------------------------------

async function webhook(req: Request, deps: Deps): Promise<Response> {
  const { app, db } = deps
  if (!app) return json(503, { message: 'Garmin Connect isn’t set up on this server' })
  // every push names the client it's for
  if (req.headers.get('garmin-client-id') !== app.clientId) return json(401, { message: 'Not for this client' })
  const text = await req.text()
  if (text.length > MAX_PUSH_BODY) return json(413, { message: 'Too big' })
  let body: Record<string, unknown>
  try {
    body = JSON.parse(text) as Record<string, unknown>
  } catch {
    return json(400, { message: 'Bad request' })
  }
  const work = processPush(body, db, deps)
  // Garmin wants its 200 before any processing; on Deno the work goes on after the answer
  if (deps.defer) deps.defer(work)
  else await work
  return json(200, {})
}

/** Everything one push asks for, one Garmin user at a time. Failures are logged (no rider data) and dropped: Garmin has its 200. */
export async function processPush(body: Record<string, unknown>, db: Db, deps: Partial<Deps> = {}): Promise<void> {
  const tasks: Promise<unknown>[] = []
  const byUser = new Map<string, Record<string, unknown>[]>()
  const add = (userId: unknown, row: Record<string, unknown> | null) => {
    if (!row || typeof userId !== 'string') return
    byUser.set(userId, [...(byUser.get(userId) ?? []), row])
  }
  for (const key of ['activities', 'manuallyUpdatedActivities'] as const) {
    for (const a of list(body[key])) add(a.userId, summaryRow(a))
  }
  for (const d of list(body.activityDetails)) add(d.userId, detailsRow(d))
  for (const [userId, rows] of byUser) tasks.push(db.rpc('garmin_put_activities', { p_garmin_user: userId, p_rows: mergeBy(rows, 'activityId') }))
  const full = { ...deps, db } as Deps
  // whose files a Garmin user's are, asked before the database forgets them
  const owner = (garminUser: string) => (deps.files ? db.rpc<string | null>('garmin_user_of', { p_garmin_user: garminUser }).catch(() => null) : Promise.resolve(null))
  for (const d of list(body.deregistrations)) {
    if (typeof d.userId !== 'string') continue
    const garminUser = d.userId
    tasks.push(
      owner(garminUser).then(async (uid) => {
        await db.rpc('garmin_deregister', { p_garmin_user: garminUser })
        if (uid) await dropRideFiles(uid, full)
      }),
    )
  }
  for (const c of list(body.userPermissionsChange)) {
    if (typeof c.userId !== 'string') continue
    const garminUser = c.userId
    const permissions = permissionsOf(c.permissions)
    tasks.push(
      owner(garminUser).then(async (uid) => {
        await db.rpc('garmin_set_permissions', { p_garmin_user: garminUser, p_permissions: permissions })
        if (uid && !permissions.includes('ACTIVITY_EXPORT')) await dropRideFiles(uid, full)
      }),
    )
  }
  if (deps.files) for (const f of list(body.activityFiles)) tasks.push(keepRideFile(f, full))
  for (const [userId, rows] of healthRows(body)) tasks.push(db.rpc('garmin_put_health', { p_garmin_user: userId, p_rows: mergeBy(rows, 'day') }))
  const results = await Promise.allSettled(tasks)
  const failed = results.filter((r) => r.status === 'rejected').length
  if (failed > 0) console.error(`[garmin] ${failed} of ${results.length} push updates failed`)
}

/**
 * One row per `key`, later rows' fields over earlier ones': the database can't take the same activity (or day) twice
 * in one upsert, and Garmin sends a day's sleep, HRV and dailies in one push.
 */
export function mergeBy(rows: readonly Record<string, unknown>[], key: string): Record<string, unknown>[] {
  const by = new Map<unknown, Record<string, unknown>>()
  for (const r of rows) by.set(r[key], { ...(by.get(r[key]) ?? {}), ...r })
  return [...by.values()]
}

const list = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => !!x && typeof x === 'object').slice(0, 1000) : [])

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const str = (v: unknown, max = 200): string | null => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null)

/** Garmin Connect's activity id: `activityId`, else the summary id without a details or file suffix. */
function activityIdOf(a: Record<string, unknown>): string | null {
  const raw = a.activityId ?? (typeof a.summaryId === 'string' ? a.summaryId.replace(/-(detail|file)$/, '') : null)
  const id = typeof raw === 'number' ? String(Math.trunc(raw)) : typeof raw === 'string' ? raw : null
  return id && /^[0-9A-Za-z_-]{1,40}$/.test(id) ? id : null
}

/** Only the fields that are there: a later push adds to a row and never blanks one (the database merges them). */
const present = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined && v !== false))

/** The numbers CrankHog keeps of an activity summary (GarminSummary): never where it started. */
export function summaryRow(a: Record<string, unknown>): Record<string, unknown> | null {
  const activityId = activityIdOf(a)
  const start = num(a.startTimeInSeconds)
  const type = str(a.activityType, 60)
  const durationS = num(a.durationInSeconds)
  if (!activityId || start === null || !type || durationS === null) return null
  return present({
    activityId,
    type,
    name: str(a.activityName),
    start,
    durationS,
    distanceM: num(a.distanceInMeters),
    avgHr: num(a.averageHeartRateInBeatsPerMinute),
    maxHr: num(a.maxHeartRateInBeatsPerMinute),
    climbM: num(a.totalElevationGainInMeters),
    device: str(a.deviceName, 100),
    manual: a.manual === true,
    parent: a.isParent === true,
    // a multisport leg's parent: its file holds the whole race (race pace reads the bike from it)
    parentId: typeof a.parentSummaryId === 'string' || typeof a.parentSummaryId === 'number' ? activityIdOf({ summaryId: String(a.parentSummaryId) }) : null,
  })
}

/** An activity's details: its summary, plus what its samples say (moving time, power, heart rate). The samples go no further. */
export function detailsRow(d: Record<string, unknown>): Record<string, unknown> | null {
  const summary = d.summary && typeof d.summary === 'object' ? (d.summary as Record<string, unknown>) : {}
  const row = summaryRow({ ...summary, activityId: d.activityId ?? summary.activityId, summaryId: d.summaryId })
  if (!row) return null
  return { ...row, ...present(fromSamples(list(d.samples))) }
}

// Ride files ----------------------------------------------------------------------------------------

/** How long a ride's file is kept: long enough for a device to read a race's pace from it. */
export const RIDE_FILE_DAYS = 30
/** A ride file bigger than this isn't kept (race pace reads up to 30 MB). */
const MAX_FILE_BYTES = 30_000_000
/** Outdoor rides, and multisport (a triathlon's file holds its bike): the files race pace reads. */
const FILE_TYPES = /^(CYCLING|ROAD_BIKING|GRAVEL_CYCLING|CYCLOCROSS|MOUNTAIN_BIKING|RECUMBENT_CYCLING|TRACK_CYCLING|MULTI_SPORT)$/

const filesOf = (uid: string) => `${uid}/garmin/`

/**
 * Fetches one pushed ride file into the rider's storage, and lets ones past their 30 days go. Only an outdoor ride or
 * a multisport recorded on a device, only a FIT, and only from Garmin's own API host (a push names the link).
 */
export async function keepRideFile(f: Record<string, unknown>, deps: Deps): Promise<void> {
  const { db, files } = deps
  const id = activityIdOf(f)
  const link = typeof f.callbackURL === 'string' ? f.callbackURL : ''
  if (!files || !id || typeof f.userId !== 'string' || f.manual === true || f.fileType !== 'FIT' || !FILE_TYPES.test(String(f.activityType ?? ''))) return
  if (!/^https:\/\/apis\.garmin\.com\//.test(link)) return
  const uid = await db.rpc<string | null>('garmin_user_of', { p_garmin_user: f.userId })
  if (!uid) return
  const rows = await db.rpc<TokenRow[]>('garmin_tokens', { p_user: uid })
  const token = rows?.[0] ? await usableToken(uid, rows[0], deps) : null
  const res = await (deps.fetch ?? fetch)(link, token ? { headers: { authorization: `Bearer ${token}` } } : {})
  if (!res.ok) return
  const bytes = new Uint8Array(await res.arrayBuffer())
  if (bytes.length === 0 || bytes.length > MAX_FILE_BYTES) return
  await files.put(`${filesOf(uid)}${id}.fit`, bytes)
  // the rider's files past their days go now (no job runs on its own)
  const cutoff = (deps.now ?? Date.now)() - RIDE_FILE_DAYS * 86_400_000
  const old = (await files.list(filesOf(uid))).filter((x) => x.createdAt < cutoff).map((x) => `${filesOf(uid)}${x.name}`)
  if (old.length > 0) await files.remove(old)
}

/** Every Garmin ride file of the rider's goes (they disconnected, or took back activities). */
async function dropRideFiles(uid: string, deps: Deps): Promise<void> {
  if (!deps.files) return
  const all = (await deps.files.list(filesOf(uid))).map((x) => `${filesOf(uid)}${x.name}`)
  if (all.length > 0) await deps.files.remove(all)
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

/**
 * The few numbers a day CrankHog keeps of Garmin's health summaries (core/health/readiness.ts `HealthDay`), by
 * Garmin user: never the minute-by-minute data, the sleep stages' times or where anything was.
 */
export function healthRows(body: Record<string, unknown>): Map<string, Record<string, unknown>[]> {
  const out = new Map<string, Record<string, unknown>[]>()
  const add = (s: Record<string, unknown>, fields: Record<string, unknown>) => {
    const day = typeof s.calendarDate === 'string' && DAY_RE.test(s.calendarDate) ? s.calendarDate : null
    const kept = present(fields)
    if (typeof s.userId !== 'string' || !day || Object.keys(kept).length === 0) return
    out.set(s.userId, [...(out.get(s.userId) ?? []), { day, ...kept }])
  }
  for (const d of list(body.dailies)) {
    add(d, { restingHr: num(d.restingHeartRateInBeatsPerMinute), stressAvg: positive(d.averageStressLevel), bbCharged: num(d.bodyBatteryChargedValue), bbDrained: num(d.bodyBatteryDrainedValue) })
  }
  for (const s of list(body.sleeps)) {
    const stages = [num(s.deepSleepDurationInSeconds), num(s.lightSleepDurationInSeconds), num(s.remSleepInSeconds)]
    const asleep = stages.some((x) => x !== null) ? stages.reduce<number>((a, b) => a + (b ?? 0), 0) : num(s.durationInSeconds)
    const score = s.overallSleepScore && typeof s.overallSleepScore === 'object' ? num((s.overallSleepScore as Record<string, unknown>).value) : null
    add(s, { sleepS: asleep, deepS: num(s.deepSleepDurationInSeconds), remS: num(s.remSleepInSeconds), sleepScore: score })
  }
  for (const h of list(body.hrv)) add(h, { hrv: num(h.lastNightAvg), hrvHigh: num(h.lastNight5MinHigh) })
  for (const m of list(body.userMetrics)) add(m, { vo2Max: num(m.vo2Max), vo2MaxCycling: num(m.vo2MaxCycling) })
  return out
}

/** Garmin marks a stress average it couldn't work out as negative. */
const positive = (v: unknown): number | null => {
  const n = num(v)
  return n !== null && n >= 0 ? n : null
}

/** A sample's value holds until the next one; past a longer gap than this (a pause) it holds for its own second only. */
const MAX_GAP_S = 5

/** Moving time, average and normalized power, and the mean of heart rate squared, from an activity's samples. */
export function fromSamples(samples: readonly Record<string, unknown>[]): { movingS: number | null; avgW: number | null; npW: number | null; hrSq: number | null } {
  const s = samples
    .map((x) => ({ t: num(x.startTimeInSeconds), w: num(x.powerInWatts), hr: num(x.heartRate), moving: num(x.movingDurationInSeconds) }))
    .filter((x): x is { t: number; w: number | null; hr: number | null; moving: number | null } => x.t !== null)
    .sort((a, b) => a.t - b.t)
  let movingS: number | null = null
  for (const x of s) if (x.moving !== null) movingS = Math.max(movingS ?? 0, x.moving)
  // each sample's value for each whole second until the next sample (the last one counts for a second)
  const watts: number[] = []
  let hrSum = 0
  let hrSeconds = 0
  for (let i = 0; i < s.length; i++) {
    const next = i + 1 < s.length ? s[i + 1]!.t - s[i]!.t : 1
    if (next <= 0) continue
    const gap = next > MAX_GAP_S ? 1 : Math.round(next)
    const { w, hr } = s[i]!
    if (w !== null && w >= 0 && w < 3000) for (let k = 0; k < gap; k++) watts.push(w)
    if (hr !== null && hr > 0 && hr < 250) {
      hrSum += hr * hr * gap
      hrSeconds += gap
    }
  }
  const avgW = watts.length > 0 ? Math.round(watts.reduce((a, b) => a + b, 0) / watts.length) : null
  return { movingS: movingS !== null ? Math.round(movingS) : null, avgW, npW: normalizedPower(watts), hrSq: hrSeconds > 0 ? Math.round(hrSum / hrSeconds) : null }
}

/** Normalized power from one reading a second: the 30-second rolling average, to the fourth power, averaged, and the fourth root. Null under 30 s. */
function normalizedPower(watts: readonly number[]): number | null {
  if (watts.length < 30) return null
  let rolling = 0
  let sum4 = 0
  let n = 0
  for (let i = 0; i < watts.length; i++) {
    rolling += watts[i]!
    if (i >= 30) rolling -= watts[i - 30]!
    if (i >= 29) {
      sum4 += (rolling / 30) ** 4
      n++
    }
  }
  return Math.round((sum4 / n) ** 0.25)
}

// Bits ----------------------------------------------------------------------------------------------

const base64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

/** A random URL-safe token of `bytes` random bytes (48 make a 64-character PKCE verifier). */
export function randomToken(bytes: number): string {
  return base64url(crypto.getRandomValues(new Uint8Array(bytes)))
}

/** PKCE S256: base64url(sha256(verifier)). */
export async function challengeOf(verifier: string): Promise<string> {
  return base64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))))
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

function redirect(location: string): Response {
  return new Response(null, { status: 302, headers: { location, 'cache-control': 'no-store' } })
}
