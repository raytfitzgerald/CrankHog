// Course prep for the rider's saved routes (src/core/journeys/prep.ts): the
// map's bridges, water and towns along a route, and its heights checked
// against the terrain, worked out once and kept with the route, so it syncs.
//
// Reading the tiles along a route tells the map's hosts where it is, so it
// only runs where the real map is allowed for that route (Settings → Journeys
// → Real map): a crew race's course, which is public, unless the map is off;
// the rider's own imported route only under "For my imported routes too".
// Offline, or if anything fails, the route rides as it always has and is tried
// again later: at the next start, when the device is back online, after a
// sync, or when the setting changes.
import { gunzipSync } from 'fflate'
import { terrariumToHeights } from '@core/journeys/carve'
import { decodeTile } from '@core/journeys/mvt'
import { courseTiles, emptyCourseMap, finishPrep, planPrep, readCourseTile, terrainPositions, terrainSampler, terrainTiles, PREP_VERSION, ROAD_ZOOM, TERRAIN_ZOOM, type TileKey } from '@core/journeys/prep'
import { TERRAIN_TILES, VECTOR_TILEJSON } from '@shared/map-tiles'
import { db } from '../db/db'
import { afterEachSync } from '../cloud/runtime'
import { realMapAllowed } from '../features/ride/ride-views'
import { settingsStore } from '../stores/settings'
import { unpackPoints, type StoredRoute } from './route-codec'
import { onRouteAdded, saveRoutePrep } from './routes-repo'

/** Tiles fetched at once. */
const PARALLEL = 6
/** A route whose prep failed isn't tried again for this long, unless the device comes back online. */
const RETRY_MS = 10 * 60_000
/** After the app starts, the first look waits this long: the first screen comes first. */
const START_DELAY_MS = 8_000

const failedAt = new Map<string, number>()
/** Routes seen prepared (or never to be) this session, so a sweep after every sync doesn't read them all again. */
const settled = new Set<string>()
let running: Promise<void> | null = null
let again = false

/** Whether this route still wants its prep, and may have it. */
export function wantsPrep(row: Pick<StoredRoute, 'id' | 'source' | 'prep' | 'public'>, realMap: Parameters<typeof realMapAllowed>[0]): boolean {
  if (row.source === 'synthetic' || row.prep?.v === PREP_VERSION) return false
  return realMapAllowed(realMap, `route:${row.id}`, row.public === true)
}

/** Looks over the library and prepares what wants it, one route at a time; asked again while running, it goes round once more. */
export function prepRoutesSoon(): void {
  if (running) {
    again = true
    return
  }
  running = (async () => {
    do {
      again = false
      await sweep()
    } while (again)
  })()
    .catch((e: unknown) => console.warn('[course prep]', e))
    .finally(() => {
      running = null
    })
}

async function sweep(): Promise<void> {
  if (settingsStore.getState().journeys.realMap === 'off' || !navigator.onLine) return
  const ids = (await db().routes.toCollection().primaryKeys()) as string[]
  for (const id of ids) {
    if (settled.has(id)) continue
    const realMap = settingsStore.getState().journeys.realMap
    const row = await db().routes.get(id)
    if (!row) continue
    if (row.source === 'synthetic' || row.prep?.v === PREP_VERSION) settled.add(id)
    if (!wantsPrep(row, realMap)) continue
    const failed = failedAt.get(id)
    if (failed !== undefined && Date.now() - failed < RETRY_MS) continue
    try {
      const prep = await prepare(row)
      if (await saveRoutePrep(id, prep, row.points.n)) settled.add(id)
      failedAt.delete(id)
    } catch (e) {
      failedAt.set(id, Date.now())
      console.warn(`[course prep] ${row.name}: not this time`, e)
    }
  }
}

/** Reads the tiles along the route and works out its prep. Throws when a tile won't come. */
async function prepare(row: StoredRoute) {
  const points = unpackPoints(row.points)
  const template = await vectorTemplate()
  const map = emptyCourseMap()
  await each(courseTiles(points), async (key) => {
    const bytes = await fetchTile(template, key)
    if (!bytes) return
    readCourseTile(key, decodeTile(bytes, key.z === ROAD_ZOOM ? ['transportation', 'transportation_name', 'water'] : ['place']), map)
  })
  const plan = planPrep(points, map)
  const tiles = new Map<string, { size: number; heights: Float32Array }>()
  await each(terrainTiles(terrainPositions(plan)), async (key) => {
    tiles.set(`${key.x}/${key.y}`, await terrainTile(key))
  })
  return finishPrep(
    plan,
    terrainSampler(TERRAIN_ZOOM, (x, y) => tiles.get(`${x}/${y}`)),
    Date.now(),
  )
}

let template: Promise<string> | null = null

/** The vector tiles' URL template for the map's current build, from its TileJSON (asked once a session). */
function vectorTemplate(): Promise<string> {
  template ??= (async () => {
    const res = await fetch(VECTOR_TILEJSON)
    if (!res.ok) throw new Error(`no tile list (${res.status})`)
    const url = ((await res.json()) as { tiles?: unknown[] }).tiles?.[0]
    if (typeof url !== 'string' || !url.startsWith(new URL(VECTOR_TILEJSON).origin)) throw new Error('an odd tile list')
    return url
  })()
  template.catch(() => (template = null))
  return template
}

const tileUrl = (template: string, { z, x, y }: TileKey) => template.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y))

/** A vector tile's bytes; null where the map has none (the open sea). */
async function fetchTile(template: string, key: TileKey): Promise<Uint8Array | null> {
  const res = await fetch(tileUrl(template, key))
  if (res.status === 204 || res.status === 404) return null
  if (!res.ok) throw new Error(`tile ${key.z}/${key.x}/${key.y}: ${res.status}`)
  const bytes = new Uint8Array(await res.arrayBuffer())
  // served gzipped without saying so, the browser leaves it to us
  return bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes) : bytes
}

/** A terrain tile's heights, exactly as encoded (no colour management, nothing premultiplied: the tiles are opaque). */
async function terrainTile(key: TileKey): Promise<{ size: number; heights: Float32Array }> {
  const res = await fetch(tileUrl(TERRAIN_TILES, key))
  if (!res.ok) throw new Error(`terrain ${key.z}/${key.x}/${key.y}: ${res.status}`)
  const bitmap = await createImageBitmap(await res.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
  const size = bitmap.width
  const canvas = new OffscreenCanvas(size, bitmap.height)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx || bitmap.height !== size) {
    bitmap.close()
    throw new Error('terrain tile not square')
  }
  ctx.drawImage(bitmap, 0, 0)
  bitmap.close()
  const heights = new Float32Array(size * size)
  terrariumToHeights(ctx.getImageData(0, 0, size, size).data, heights)
  return { size, heights }
}

/** Runs `fn` over the keys, PARALLEL at a time; the first failure fails the lot. */
async function each(keys: readonly TileKey[], fn: (key: TileKey) => Promise<void>): Promise<void> {
  const queue = [...keys]
  await Promise.all(
    Array.from({ length: Math.min(PARALLEL, queue.length) }, async () => {
      for (let key = queue.shift(); key; key = queue.shift()) await fn(key)
    }),
  )
}

/** Prepares saved routes in the background: soon after start, after each import or sync, back online, and when Real map changes. */
export function startCoursePrep(): () => void {
  const first = window.setTimeout(prepRoutesSoon, START_DELAY_MS)
  const offAdded = onRouteAdded(() => {
    // a route deleted and imported again is the same id without its prep; one just marked public may have it now
    settled.clear()
    prepRoutesSoon()
  })
  const offSettings = settingsStore.subscribe((s, prev) => {
    if (s.journeys.realMap !== prev.journeys.realMap) prepRoutesSoon()
  })
  const online = () => {
    failedAt.clear()
    prepRoutesSoon()
  }
  window.addEventListener('online', online)
  afterEachSync(async () => prepRoutesSoon())
  return () => {
    window.clearTimeout(first)
    offAdded()
    offSettings()
    window.removeEventListener('online', online)
  }
}
