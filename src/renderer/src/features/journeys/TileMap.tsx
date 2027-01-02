import 'maplibre-gl/dist/maplibre-gl.css'
import { climbingLook, SKIN, type Look } from '@core/wardrobe'
import type { Emote } from '@core/avatar/animate'
import { coachAvatar } from '@core/avatar/coaches'
import { dressCoachLook } from '@core/avatar/coach-outfits'
import { useWardrobe, wardrobeStore } from '../../wardrobe/store'
import { CrownBanner } from '../wardrobe/CrownBanner'
import { useContext, useEffect, useMemo, useRef, useState } from 'react'
import { LngLat, Map as MapLibre, Marker, setWorkerUrl, type GeoJSONSource, type LngLatBoundsLike, type SkySpecification, type StyleSpecification } from 'maplibre-gl'
import { X } from 'lucide-react'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import { bridgeAt, type JourneyCourse } from '@core/journeys/course'
import { damp, dampAngle, damped, leanInto, turnTo, type Damped } from '@core/journeys/chase'
import { roundBends } from '@core/journeys/bends'
import { boundsOf, headingAt, lineBetween, mapWindow, pointAt, type LonLat, type MapZoom } from '@core/journeys/map'
import type { JourneyTick } from '@core/journeys/types'
import { lappedCourse, lappedTick, lapStart } from '@core/journeys/view-course'
import { SUMMIT_REST_S } from '@core/journeys/expedition'
import { sampleAt } from '@core/routes/lookup'
import type { RoutePoint } from '@core/routes/model'
import { countryOf, fromCountry, pathAt, roadPath } from '@core/nature'
import { teamPlaces } from '@core/nature/everest/team'
import { ENGINE_TICK_MS } from '@core/ride/live-engine'
import { MAP_STYLE_BASE, TERRAIN_ATTRIBUTION, TERRAIN_MAX_ZOOM, TERRAIN_TILES } from '@shared/map-tiles'
import { useTheme, type Theme } from '../../app/theme'
import { avatarColors, monogram } from '../../coach/avatar'
import { useFtp } from '../../db/use-athlete'
import { advanceRideAlong } from '../../coach/ride-along/race'
import { easeCoachGap } from '@core/community/watch'
import { drawnCoachId } from '../watch/watched-coach'
import { toonFor } from '../../coach/toon/heads'
import { coachPack, useCoachPack } from '../../coach/custom'
import { gradeLines } from '../../routes/geometry'
import { GRADE_CLASSES, gradeClass } from '../../routes/grade'
import { liveStore } from '../../stores/live'
import { settingsStore } from '../../stores/settings'
import { cn } from '../../ui/cn'
import { useReducedMotion } from '../../ui/use-reduced-motion'
import { keepCreditsFolded } from './credits'
import { DrawWatch, mayRemake } from './draw-watch'
import { currentPace, frameDue } from './frame-pace'
import { addPhotoLayers, regionalPhotosCover } from './photos'
import { addMadeGround, MADE_STYLE, madeTerrainTiles } from './made-ground'
import { CountryScene } from './nature/country-scene'
import { rideHour } from './nature/ride-hour'
import { LavaRide } from './nature/cindermaw/lava-ride'
import { WormRide } from './nature/rustback/worm-ride'
import { dropCustomLayers, removeMap } from './remove-map'
import { carvedTerrainTiles } from './terrain'
import { tileBox, type Box } from './rider/features'
import { riderLayer, type FriendOnRoad, type Placed } from './rider/rider-layer'
import { friendLookOf, friendsOutWith } from '../../community/ride-with-friends'
import { friendSpot3d, MAX_ON_ROAD, type LiveFriend } from '@core/community/ride-with-friends'
import { rideStore, useRide } from '../../stores/ride'
import { useFriendTags } from '../pixel-road/FriendTags'
import { courseSummits } from '@core/hogbucks/road'
import { burstsNow, crowdNames, roadPacksNow, useRoadPacks } from '../../hogbucks/road'
import { roadPetAct } from '../../hogbucks/pets'
import { sillyCourse3d } from '../../hogbucks/silly'
import { applyPacksToMap, packLook, packSky } from './road-packs-map'
import { markPrivate, viewPrivate } from '../../moments/private'
import type { Grip, Kit } from './rider/rider-rig'
import { tossActOf, type Moment } from '@core/hogbucks/moments'
import { watchHostStore } from '../../community/watch-host'
import { rideCoachId, useRideCoachId } from '../../hogbucks/coach-swap'
import { SkySpotContext, type SkySpot } from '../../hogbucks/sky-spot'
import { coachOutfitNow } from '../../hogbucks/coach'
import { hogbucksStore } from '../../hogbucks/store'
import { dropFrame, nextFrame } from './next-frame'

// The journey on a real map (MapLibre): OpenFreeMap's streets, towns and
// water, hill shading from the AWS terrain tiles, and in 3D the terrain
// itself, with the road coloured by grade, today's trail and the dot on top.
// In 3D on today's stretch, the dot becomes the rider on their bike, seen
// from just behind (rider/), with the coach on the road beside them.
// Loaded only when a map tab is open. If the map can't start (no network,
// no WebGL), onFail hands back to the road drawn offline.

// MapLibre finds its worker next to its own module on http(s) pages only; the
// app is served from app://, so it is pointed at the bundled copy.
setWorkerUrl(workerUrl)

/** Behind the rider, the photos get this long to come in before the note says they're coarse here, ms. */
const PHOTO_GRACE_MS = 8_000
/** Longer where a regional service covers the spot: a few draw each tile on request and take seconds to start (NSW, Ontario). */
const SLOW_PHOTO_GRACE_MS = 30_000
/** Photo tiles this fine or finer count as sharp: zoom 15 is about 5 m a pixel at mid latitudes, the global mosaic stops there. */
const SHARP_PHOTO_ZOOM = 15
/** Journeys whose coarse-photo note the rider has closed, until the app next starts. */
/** No map at all: a made-up country's ground, sky and road are the riders' layer's. */
const NO_STYLE: StyleSpecification = { version: 8, sources: {}, layers: [] }

const photoNoteClosed = new Set<string>()

/** How long the style may take to arrive before the map gives up. */
const START_TIMEOUT_MS = 12_000
/** Hills drawn this much taller than they are in the 3D overview, so they read from far off. */
const EXAGGERATION = 1.4
/** Behind the rider they're true to size, so a 7 % road looks like 7 %. */
const CHASE_EXAGGERATION = 1
/** Draw the trail again after the dot has moved this far, m. */
const TRAIL_STEP_M = 10
/** The whole-journey progress line is redrawn less often: the trail covers its fresh end. */
const DONE_STEP_M = 500
/** The chase camera: this far behind the rider and this high, looking at a point this far ahead, m. */
const CAM_DIST_M = 5.4
/** How far above the road the camera looks down at the rider, degrees, and the height it aims at, m. */
const CAM_PITCH = 15
const CAM_FOCUS_UP_M = 1.1
/** The camera never goes nearer the ground than this, m, so a hillside doesn't swallow it. */
const CAM_CLEAR_M = 0.9
/** After the rider stops dragging the camera round, it waits this long and then drifts back behind them. */
const ORBIT_RETURN_MS = 3_000
/** How gently the drawn rider is eased toward where the ticks put them, s: slow enough to hide uneven ticks. */
// in a made-up country the camera sits a little further back and lower, and looks up the road at the mountains
const COUNTRY_DIST_M = 6
const COUNTRY_PITCH = 11
const COUNTRY_SIDE_M = 0.8
const COUNTRY_LOOK_M = 40
const COUNTRY_LOOK_UP_M = 3
// on foot, in closer behind the climber, and looking up what there is to climb
const CLIMB_DIST_M = 4.3
const CLIMB_RISE_M = 22
const CLIMB_GAZE = 0.48
// on the way down the slope behind lifts the camera well over them, so it looks down after them
const CLIMB_DROP_M = 40
const CLIMB_DOWN_GAZE = 0.85
/** The camera comes down by this at most on the steepest snow, so the sky stays over it and the climber stays whole, m. */
const CLIMB_STOOP_M = 1.5
/** Up out of the Yellow Band the top itself stands over the South Col: the camera looks up at it from here to here, m along, and back. */
const COL_GAZE = [10_300, 10_600, 10_850, 11_150] as const
const COL_GAZE_M = 11
const colGaze = (m: number): number => {
  const t = (from: number, to: number) => Math.max(0, Math.min(1, (m - from) / (to - from)))
  const k = Math.min(t(COL_GAZE[0], COL_GAZE[1]), 1 - t(COL_GAZE[2], COL_GAZE[3]))
  return COL_GAZE_M * k * k * (3 - 2 * k)
}
/** At the top the camera goes once round and on to the way down, over this long, s, from a little further back. */
const SUMMIT_TURN_S = SUMMIT_REST_S - 2
const SUMMIT_TURN_DEG = 540
const SUMMIT_DIST_M = 6.5
/** Level with everything else there is, and a little down on it, m at COUNTRY_LOOK_M. */
const SUMMIT_LOOK_M = -7
/** The climber waves this long, and rests as long, s. */
const SUMMIT_WAVE_S = 4
/** How long turning to the way down takes, ms. */
const SUMMIT_LEAVE_MS = 3_000
const CATCH_UP_S = 3
/** Further than this from where the ticks put them (the ride started, or the position jumped), the drawn rider is moved straight there, m. */
const SNAP_M = 25
/** Further than this between two ticks is a jump, never ridden (a loop's next lap starting over at its start), m. */
const JUMP_M = 200
/** A new grip has to be wanted for this long before the hands move, so they don't flit about. */
const GRIP_HOLD_MS = 1_500
/** A wider lens than MapLibre's 37° while riding: more road and roadside in the picture, and a better sense of speed. */
const CHASE_FOV = 55
const CHASE_PIXEL_RATIO = 1.5
/** The flight down from the journey overview to behind the rider, ms. */
const ZOOM_IN_MS = 1_800
/** And back out to the overview, ms. */
const ZOOM_OUT_MS = 1_600

/** All but steady, only slower at either end. */
const gently = (p: number) => p - (0.6 * Math.sin(2 * Math.PI * p)) / (2 * Math.PI)
const easeInOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2)
const easeOut = (p: number) => 1 - (1 - p) ** 3
const mix = (a: number, b: number, t: number) => a + (b - a) * t

/**
 * Where the map's camera is, and how high, worked out as MapLibre places it (its own copy is private): back from
 * the centre along the bearing and up, by the distance at which the lens shows the window's height at this zoom.
 */
function cameraOf(map: MapLibre): { at: LonLat; alt: number } {
  const c = map.getCenter()
  const fov = (map.getVerticalFieldOfView() * Math.PI) / 180
  const toCentrePx = (0.5 * map.getContainer().clientHeight) / Math.tan(fov / 2)
  const mPerPx = (40_075_016.686 * Math.cos((c.lat * Math.PI) / 180)) / (512 * 2 ** map.getZoom())
  const d = toCentrePx * mPerPx
  const pitch = (map.getPitch() * Math.PI) / 180
  return { at: along([c.lng, c.lat], map.getBearing() + 180, d * Math.sin(pitch)), alt: map.getCameraTargetElevation() + d * Math.cos(pitch) }
}

/** Eases the lens to `to` over `ms` (cancelled by the returned function), so leaving the chase view doesn't snap it. */
function easeLens(map: MapLibre, to: number, ms: number): () => void {
  const from = map.getVerticalFieldOfView()
  const start = performance.now()
  let raf = 0
  const step = (now: number) => {
    const p = Math.min(1, (now - start) / ms)
    map.setVerticalFieldOfView(mix(from, to, easeInOut(p)))
    if (p < 1) raf = nextFrame(step)
  }
  raf = nextFrame(step)
  return () => dropFrame(raf)
}
/** The road's real width, m, drawn to scale once the camera is close enough to see it. */
const ROAD_M = 5
/** Where the rider and the coach ride across it: right of the centre line, the coach on their left, m. */
const RIDER_LINE_M = 1
const COACH_LINE_M = -0.3
/**
 * How far from the rider's line friends riding at the same time ride, m (friendSpot3d): a metre to their right, and on
 * the left well past the coach's line (1.2 m past it), so a coach at any gap never rides through one.
 */
const FRIEND_RIGHT_M = 1
const FRIEND_LEFT_M = RIDER_LINE_M - COACH_LINE_M + 1.2
const M_PER_DEG = 111_319.49
/** Metres per CSS pixel at zoom 0 on MapLibre's 512 px tiles, at the equator. */
const M_PER_PX_Z0 = 78_271.517

// GeoJSON, just the parts drawn here
interface Line {
  type: 'Feature'
  properties: Record<string, number>
  geometry: { type: 'LineString'; coordinates: LonLat[] }
}
interface Lines {
  type: 'FeatureCollection'
  features: Line[]
}
const EMPTY: Lines = { type: 'FeatureCollection', features: [] }
const line = (coords: LonLat[], properties: Record<string, number> = {}): Line => ({
  type: 'Feature',
  properties,
  geometry: { type: 'LineString', coordinates: coords },
})

const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

/** How far a rounded bend may cut inside its corner, m: what the shipped roads were thinned by (scripts/journeys/build.mjs). */
const BEND_M = 6
const BEND_GRAND_M = 12

/** The road's points from `fromM` to `toM`, cut exactly at both ends. */
function pointsWithin(points: readonly RoutePoint[], fromM: number, toM: number): RoutePoint[] {
  const cut = (m: number): RoutePoint => {
    const [lon, lat] = pointAt(points, m)
    return { lon, lat, ele: null, distM: m }
  }
  let lo = 0
  let hi = points.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (points[mid]!.distM <= fromM) lo = mid + 1
    else hi = mid
  }
  const out = [cut(fromM)]
  for (let i = lo; i < points.length && points[i]!.distM < toM; i++) out.push(points[i]!)
  out.push(cut(toM))
  return out
}

/** A CSS colour (any syntax the page knows, oklch included) as rgb(), which three.js reads. */
function rgb(value: string, fallback: string): string {
  const ctx = document.createElement('canvas').getContext('2d')
  if (!ctx) return fallback
  ctx.fillStyle = fallback
  ctx.fillStyle = value
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
  return `rgb(${r}, ${g}, ${b})`
}

/** The theme's colours, read from its tokens: MapLibre paints with values, not CSS variables. */
function palette(theme: Theme, tilt: boolean) {
  return {
    // the 3D view rides through OpenFreeMap's full-colour style: parks, fields, water and buildings
    style: `${MAP_STYLE_BASE}/${tilt ? 'liberty' : theme === 'dark' ? 'dark' : 'positron'}`,
    grades: GRADE_CLASSES.map((_, i) => cssVar(`--color-grade-${i}`)),
    accent: cssVar('--color-accent'),
    // in 3D the road sits on aerial photos: a dusty grey verge rather than the panel colour
    casing: tilt ? '#8d887c' : cssVar(theme === 'dark' ? '--color-bg' : '--color-panel'),
    shadow: cssVar(theme === 'dark' ? '--color-bg' : '--color-ink-dim'),
    highlight: cssVar(theme === 'dark' ? '--color-line-strong' : '--color-panel'),
    // the photos carry their own light and shade: only a touch of hill shading on top
    exaggeration: tilt ? 0.12 : theme === 'dark' ? 0.7 : 0.35,
    tilt,
  }
}

/**
 * A line width that is `px` on the overview zooms and `metres` wide on the
 * ground once the camera is close (zoom 17 on): MapLibre widths are pixels,
 * and a pixel halves in size with each zoom level, so doubling per level holds the width.
 */
function widthExpr(px: [number, number], metres: number, lat: number) {
  const at = (z: number) => (metres * 2 ** z) / (M_PER_PX_Z0 * Math.cos((lat * Math.PI) / 180))
  return ['interpolate', ['exponential', 2], ['zoom'], 5, px[0], 13, px[1], 17, Math.max(px[1], at(17)), 24, at(24)] as unknown as number
}
/** Building colours for the 3D view, picked per building so a street isn't one colour. */
const BUILDINGS = [
  'case',
  ['>', ['coalesce', ['get', 'render_height'], 0], 40],
  ['match', ['%', ['to-number', ['id'], 0], 3], 0, '#aebbc6', 1, '#c3ccd3', '#9eaab4'],
  ['match', ['%', ['to-number', ['id'], 0], 7], 0, '#e9dcc5', 1, '#d9c0a0', 2, '#f0e8da', 3, '#c8977a', 4, '#d6d0c5', 5, '#e3cfb3', '#bf8e72'],
] as unknown as string

/** The base map's layers (OpenMapTiles source layers) left out of the close-up 3D view: its buildings too, which the rider layer draws properly there. */
const HIDDEN_UP_CLOSE = new Set(['transportation', 'transportation_name', 'poi', 'aerodrome_label', 'building'])

/** Fades a layer out (or in) between zoom 16 and 17: the overview's lines give way to the road itself up close. */
const upClose = (near: number, far: number) => ['interpolate', ['linear'], ['zoom'], 16, far, 17, near] as unknown as number

function addLayers(map: MapLibre, p: ReturnType<typeof palette>, lat: number, points: readonly RoutePoint[], course: JourneyCourse, offline: boolean): void {
  map.addSource('ch-dem', {
    type: 'raster-dem',
    tiles: [offline ? madeTerrainTiles(course) : TERRAIN_TILES],
    encoding: 'terrarium',
    tileSize: 256,
    maxzoom: TERRAIN_MAX_ZOOM,
    ...(offline ? {} : { attribution: TERRAIN_ATTRIBUTION }),
  })
  // the 3D surface reads its own copy, as MapLibre recommends alongside hill shading: pressed into the journey's
  // profile along its road, so the slopes drawn are the ones the grade readout goes by (terrain.ts)
  map.addSource('ch-dem-3d', {
    type: 'raster-dem',
    tiles: [
      offline
        ? madeTerrainTiles(course)
        : carvedTerrainTiles(
            `${course.id}:${Math.round(course.lengthM)}`,
            // along the road as it's drawn, its bends rounded
            course.route.profile.map((pt) => {
              const [lon, lat] = pointAt(points, pt.distM)
              return { lon, lat, ele: pt.ele, bridge: bridgeAt(course.bridges, pt.distM) !== null }
            }),
          ),
    ],
    encoding: 'terrarium',
    tileSize: 256,
    maxzoom: TERRAIN_MAX_ZOOM,
  })
  const firstLabel = map.getStyle().layers.find((l) => l.type === 'symbol')?.id
  if (offline) addMadeGround(map, course)
  else if (p.tilt) {
    // the aerial photos go over the style's flat fields, woods and water, and under its buildings
    const buildings = map.getStyle().layers.find((l) => (l as { 'source-layer'?: string })['source-layer'] === 'building')?.id
    // only the services near this journey: each one MapLibre keeps costs it work every frame, near or not
    let [w, s, e, n] = [Infinity, Infinity, -Infinity, -Infinity]
    for (const pt of points) {
      w = Math.min(w, pt.lon)
      e = Math.max(e, pt.lon)
      s = Math.min(s, pt.lat)
      n = Math.max(n, pt.lat)
    }
    addPhotoLayers(map, [w, s, e, n], buildings)
  }
  map.addLayer(
    {
      id: 'ch-hills',
      type: 'hillshade',
      source: 'ch-dem',
      paint: {
        'hillshade-exaggeration': p.exaggeration,
        'hillshade-shadow-color': p.shadow,
        'hillshade-highlight-color': p.highlight,
        'hillshade-accent-color': p.shadow,
      },
    },
    firstLabel,
  )
  for (const id of ['ch-road', 'ch-done', 'ch-trail']) map.addSource(id, { type: 'geojson', data: EMPTY })
  const g = p.grades
  const layout = { 'line-join': 'round', 'line-cap': 'round' } as const
  // up close in 3D, a bridge's road is on its deck (rider/bridges.ts), not draped over the water or the valley under it
  const offBridges = (near: number, far: number) => (p.tilt ? (['interpolate', ['linear'], ['zoom'], 16, far, 17, ['case', ['==', ['get', 'bridge'], 1], 0, near]] as unknown as number) : upClose(near, far))
  // up close in 3D, a town's gardens and its other streets with their pavements (rider/streets.ts), under the journey's road
  if (p.tilt) {
    const at = (z: number, more: number) => ['*', ['+', ['get', 'w'], more], (2 ** z) / (M_PER_PX_Z0 * Math.cos((lat * Math.PI) / 180))]
    const width = (more: number) => ['interpolate', ['exponential', 2], ['zoom'], 14, at(14, more), 24, at(24, more)] as unknown as number
    map.addSource('ch-town', { type: 'geojson', data: EMPTY })
    map.addLayer({ id: 'ch-town-garden', type: 'fill', source: 'ch-town', minzoom: 15, filter: ['==', ['get', 'kind'], 'garden'], paint: { 'fill-color': ['coalesce', ['get', 'color'], '#6f8a45'], 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 16, 0, 17, ['coalesce', ['get', 'share'], 0.5]], 'fill-antialias': false } })
    map.addLayer({ id: 'ch-town-kerb', type: 'line', source: 'ch-town', minzoom: 15, filter: ['==', ['get', 'kind'], 'street'], layout, paint: { 'line-color': '#a8a398', 'line-opacity': upClose(1, 0), 'line-width': width(2.6) } })
    map.addLayer({
      id: 'ch-town-street',
      type: 'line',
      source: 'ch-town',
      minzoom: 15,
      filter: ['!=', ['get', 'kind'], 'garden'],
      layout,
      paint: { 'line-color': ['match', ['get', 'kind'], 'street', '#5a5c60', '#a89a7c'], 'line-opacity': upClose(1, 0), 'line-width': width(0) },
    })
  }
  map.addLayer({
    id: 'ch-road-casing',
    type: 'line',
    source: 'ch-road',
    layout,
    paint: {
      'line-color': p.casing,
      'line-opacity': offBridges(0.9, 0.9),
      'line-width': widthExpr([4, 9], ROAD_M + 1.2, lat),
    },
  })
  map.addLayer({
    id: 'ch-road',
    type: 'line',
    source: 'ch-road',
    layout,
    paint: {
      'line-color': ['match', ['get', 'cls'], 0, g[0]!, 1, g[1]!, 2, g[2]!, 3, g[3]!, 4, g[4]!, g[5]!],
      'line-opacity': offBridges(1, 1),
      'line-width': widthExpr([2.5, 5.5], ROAD_M, lat),
    },
  })
  // up close the road is tarmac, its grade colour left as a stripe down each edge, with a dashed centre line
  map.addLayer({
    id: 'ch-tarmac',
    type: 'line',
    source: 'ch-road',
    layout,
    paint: {
      'line-color': '#55575a',
      'line-opacity': offBridges(1, 0),
      'line-width': widthExpr([2, 4], ROAD_M - 0.6, lat),
    },
  })
  map.addLayer({
    id: 'ch-centre',
    type: 'line',
    source: 'ch-road',
    layout: { 'line-join': 'round', 'line-cap': 'butt' },
    paint: {
      'line-color': '#f3f1e8',
      'line-opacity': offBridges(0.85, 0),
      'line-width': widthExpr([0.5, 0.5], 0.14, lat),
      'line-dasharray': [22, 34],
    },
  })
  map.addLayer({
    id: 'ch-done',
    type: 'line',
    source: 'ch-done',
    layout,
    paint: {
      'line-color': p.accent,
      'line-opacity': upClose(0, 0.45),
      'line-width': ['interpolate', ['linear'], ['zoom'], 5, 2.5, 13, 5.5],
    },
  })
  map.addLayer({
    id: 'ch-trail',
    type: 'line',
    source: 'ch-trail',
    layout,
    paint: {
      'line-color': p.accent,
      'line-opacity': upClose(0, 1),
      'line-width': ['interpolate', ['linear'], ['zoom'], 5, 3, 13, 6.5],
    },
  })
}

const setLine = (map: MapLibre, id: string, data: Line | Lines) => map.getSource<GeoJSONSource>(id)?.setData(data)

function dotElement(): HTMLElement {
  const el = document.createElement('div')
  el.className = 'size-4 rounded-full border-[3px] border-panel bg-accent shadow-[0_0_12px_var(--color-accent)]'
  el.dataset.testid = 'journey-dot'
  return el
}

function milestoneElement(name: string, kind: string, label: boolean): HTMLElement {
  const el = document.createElement('div')
  el.className = 'pointer-events-none flex items-center gap-1.5 whitespace-nowrap text-[11px] font-semibold text-ink [text-shadow:0_0_3px_var(--color-panel),0_0_3px_var(--color-panel)]'
  const pin = document.createElement('span')
  pin.className = kind === 'finish' ? 'size-2.5 rounded-sm border-2 border-panel bg-ink' : 'size-2.5 rounded-full border-2 border-ink-dim bg-panel'
  el.append(pin)
  if (label) el.append(kind === 'summit' ? `▲ ${name}` : name)
  return el
}

/** The point `m` metres from [lon, lat] on a compass bearing (flat-earth: fine over a few hundred metres). */
function along([lon, lat]: LonLat, bearing: number, m: number): LonLat {
  const b = (bearing * Math.PI) / 180
  return [lon + (Math.sin(b) * m) / (M_PER_DEG * Math.cos((lat * Math.PI) / 180)), lat + (Math.cos(b) * m) / M_PER_DEG]
}
/**
 * Whether the rider is out of the saddle: a hard effort (well over FTP), or a
 * steep climb at a grinding cadence. Each way has its own threshold, so the
 * rider doesn't bob up and down on the line.
 */
function standsUp(was: boolean, watts: number | null, cadence: number | null, gradePct: number, ftpW: number): boolean {
  const w = watts ?? 0
  const rpm = cadence ?? 90
  if (was) return w > 1.05 * ftpW || (gradePct > 6 && rpm < 76 && w > 0.6 * ftpW)
  return w > 1.2 * ftpW || (gradePct > 7 && rpm < 70 && w > 0.7 * ftpW)
}

/**
 * Where the hands go: the drops for a hard effort on the flat or at speed, the
 * tops for an easy seated climb, the hoods the rest of the time (and always standing).
 */
function gripFor(standing: boolean, effort: number, speedMps: number, gradePct: number, cadence: number | null): Grip {
  if (standing) return 'hoods'
  if ((effort >= 1.05 && gradePct < 3) || speedMps > 12.5) return 'drops'
  if (gradePct >= 5 && effort < 0.95 && (cadence ?? 90) < 88) return 'tops'
  return 'hoods'
}

/** A coach's kit, and their own look when they're drawn as an avatar (core/avatar/coaches.ts), as on the Pixel Road. */
function coachKits(personaId: string): { coach: Kit; coachLook?: Look } {
  const colours = avatarColors(personaId)
  // a coach drawn as an avatar (core/avatar/coaches.ts) rides in their own look, as on the Pixel Road; the rider's own
  // coach in the outfit the rider put them in from the shop (never a coach a friend swapped in)
  const drawn = coachAvatar(personaId)?.look
  const coachLook = drawn ? dressCoachLook(drawn, personaId === settingsStore.getState().coach.personaId ? coachOutfitNow() : null) : undefined
  const hue = /hsl\((\d+)/.exec(colours.background)?.[1] ?? '200'
  return {
    ...(coachLook ? { coachLook } : {}),
    // a coach drawn as an avatar wears `coachLook`, and the rig then takes only the back patch from this kit
    coach: {
      jersey: `hsl(${hue}, 62%, 44%)`,
      shorts: '#17191e',
      skin: '#c99272',
      helmet: '#1e2128',
      frame: '#ecebe6',
      // their monogram on the back, as on their avatar
      badge: { text: monogram(coachPack(personaId).meta.name), background: colours.background, color: colours.color },
    },
  }
}

/** A rider's kit for their look: the rig draws the look, and the kit's colours are left to looks made from a kit. */
const kitOf = (look: Look): Kit => ({ jersey: look.jersey.base, shorts: look.pants.base, skin: SKIN, helmet: look.helmet.shell, frame: look.bike.colour })

/** The rider's kit and look, and the coach riding now's (a friend's coach swap can have put another in). */
function kits(personaId: string, watched: Look | undefined, onFoot: boolean): { rider: Kit; coach: Kit; look: Look; coachLook?: Look } {
  // the rider wears their wardrobe and their own body (skin, hair), the same look the Pixel Road draws; the kit's
  // colours are left to looks made from a kit (the coach's)
  // a friend's ride being watched (features/watch): them in their own look
  const worn = watched ?? wardrobeStore.getState().look
  const look = onFoot ? climbingLook(worn) : worn
  return { look, ...coachKits(personaId), rider: kitOf(look) }
}

/** The map's sky fogged over by the fog prank (amount 0 to 1), from the sky it has (the road packs', or the everyday one). */
const FOGGED = { 'sky-color': '#cdd5dd', 'horizon-color': '#e1e6eb', 'fog-color': '#dde3e9', 'sky-horizon-blend': 1, 'horizon-fog-blend': 1, 'fog-ground-blend': 0.06 } as const
function mixHex(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16)
  const pb = parseInt(b.slice(1), 16)
  const ch = (s: number) => Math.round(((pa >> s) & 255) + (((pb >> s) & 255) - ((pa >> s) & 255)) * t)
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`
}
function foggedSky(base: SkySpecification, t: number): SkySpecification {
  const b = base as Record<string, unknown>
  const col = (k: 'sky-color' | 'horizon-color' | 'fog-color') => (typeof b[k] === 'string' && /^#[0-9a-f]{6}$/i.test(b[k]) ? mixHex(b[k], FOGGED[k], t) : FOGGED[k])
  const num = (k: 'sky-horizon-blend' | 'horizon-fog-blend' | 'fog-ground-blend') => (typeof b[k] === 'number' ? b[k] + (FOGGED[k] - b[k]) * t : FOGGED[k])
  return {
    'sky-color': col('sky-color'),
    'horizon-color': col('horizon-color'),
    'fog-color': col('fog-color'),
    'sky-horizon-blend': num('sky-horizon-blend'),
    'horizon-fog-blend': num('horizon-fog-blend'),
    'fog-ground-blend': num('fog-ground-blend'),
    'atmosphere-blend': 0,
  }
}

export interface TileMapProps {
  course: JourneyCourse
  tick: JourneyTick
  zoom: MapZoom
  /** The 3D view: terrain, tilted, and on today's stretch the rider seen from behind. */
  tilt: boolean
  /** Country made up on the device from the road alone, in 3D, with nothing downloaded (made-ground.ts), in place of the real map. */
  offline?: boolean
  height: number
  /** Fill the parent instead (the expanded ride view): `height` is ignored. */
  fill?: boolean
  /** Show the riders' name tags: while the mouse moves, as the ride's controls do; they fade when it's still. */
  labels?: boolean
  onFail: () => void
  /** How much of the bottom of the picture is under the ride's numbers, px: a climber is drawn clear of it. */
  covered?: number
  /**
   * A friend's ride being watched (features/watch/WatchPage): them in their own look, at their power and cadence, with
   * their coach where their app says. Left out, it's this rider's own ride.
   */
  watched?: WatchedRider
  /** Where the 3D view last drew the rider on screen, for the sky's flying props (hogbucks/sky-spot.ts); left out, the one SkySpotContext gives. */
  spot?: SkySpot | null
}

/** A friend's ride as the 3D view draws it while watching: their look, and their power and cadence as they come. */
export interface WatchedRider {
  look: Look
  live: () => { power3s: number | null; cadence: number | null }
  ftpW: number
  /** What's playing on their road now (their room's moments: a prank, a wave); left out, nothing. */
  moments?: () => readonly Moment[]
  /** Their wave style from the shop (core/hogbucks/flair.ts), as the database has it; left out, the plain wave. */
  waveStyle?: () => Emote | null
  /** Their coach as their app last said (the tick's `coach`): null, or left out, rides no coach. */
  coach?: () => { id: string | null; gap: number; off3d?: boolean } | null
  /** Friends riding beside them (community/riding-beside.ts), and each one's look once it's in; left out, nobody. */
  beside?: readonly LiveFriend[]
  lookOf?: (userId: string) => Look | null
}

interface Sample {
  t: number
  m: number
  reversed: boolean
  /** The road speed the engine had, m/s. */
  speed: number
}

export function TileMap({ course: given, tick: at, zoom, tilt, offline = false, height, fill = false, labels = false, onFail, covered = 0, watched, spot = null }: TileMapProps) {
  // a loop's road carries on past the end of its lap, into the next (view-course.ts)
  const course = useMemo(() => lappedCourse(given), [given])
  const tick = useMemo(() => (course === given ? at : lappedTick(at, course)), [at, course, given])
  // a made-up country (core/nature) is drawn whole by the riders' layer, with nothing of the map's under it
  const nature = useMemo(() => {
    const country = tilt ? countryOf(given.id) : null
    if (!country) return null
    const { route, lengthM } = given
    return { country, path: roadPath(country, route.points, lengthM, (m) => sampleAt(route.profile, m).ele) }
  }, [given, tilt])
  const bare = !!nature
  const onFoot = !!nature?.country.onFoot
  const box = useRef<HTMLDivElement>(null)
  const ownPet = useWardrobe((w) => w.look.pet)
  // the coach's name tag, moved over their head every frame
  const tag = useRef<HTMLDivElement>(null)
  // and each friend riding at the same time's, with their watts (Ride with friends)
  const { tags: friendTags, onFriendHeads } = useFriendTags(watched?.beside)
  const friendHeads = useRef(onFriendHeads)
  // the coach riding now: a friend's coach swap puts another in for a while
  const personaId = useRideCoachId()
  const coachName = useCoachPack(personaId).meta.name
  const spotFromSky = useContext(SkySpotContext)
  const spotRef = useRef(spot ?? spotFromSky)
  useEffect(() => {
    spotRef.current = spot ?? spotFromSky
  }, [spot, spotFromSky])
  const mapRef = useRef<MapLibre | null>(null)
  const dot = useRef<Marker | null>(null)
  const [ready, setReady] = useState(0)
  // counts up each time the map is made again after losing its graphics or its workers
  const [made, setMade] = useState(0)
  const remakes = useRef<number[]>([])
  // whether the chase view has drawn itself yet on this map: until it has, a cover says it's on its way
  const [drawn, setDrawn] = useState(false)
  const drawWatch = useRef(new DrawWatch())
  const theme = useTheme()
  const reduced = useReducedMotion()
  const reducedNow = useRef(reduced)
  reducedNow.current = reduced
  const coveredNow = useRef(covered)
  coveredNow.current = covered
  // what's left of the stop at the top of a mountain climbed on foot
  const restNow = useRef(0)
  restNow.current = tick.climb?.restS ?? 0
  const failRef = useRef(onFail)
  useEffect(() => {
    failRef.current = onFail
  }, [onFail])
  const { ftpW } = useFtp()
  const ftpRef = useRef(ftpW)
  // the wheel zooms the chase camera only when the map fills the window; on the ride screen it scrolls the page
  const fillRef = useRef(fill)
  useEffect(() => {
    fillRef.current = fill
  }, [fill])
  useEffect(() => {
    ftpRef.current = watched?.ftpW ?? ftpW
  }, [ftpW, watched?.ftpW])
  const watchedRef = useRef(watched)
  useEffect(() => {
    watchedRef.current = watched
  }, [watched])
  // where the rider is on the course, for the shop's statues and named climbs (which way they face the road)
  const tickRef = useRef(tick)
  useEffect(() => {
    tickRef.current = tick
  }, [tick])
  // the road as it's drawn and ridden along here: its bends rounded, every distance along it as it was (a nature route's
  // are drawn round already, and its ground is cut to them)
  const points = useMemo(() => (course.kind === 'nature' ? course.route.points : roundBends(course.route.points, course.kind === 'grand' ? BEND_GRAND_M : BEND_M)), [course])
  // the rider's own road packs (never on a friend's ride being watched): the map's sky and photos here, the rest in the
  // riders' layer
  const allPacks = useRoadPacks()
  const packs = watched ? null : allPacks
  const look = packLook(packs)
  const golden = !!packs?.sunset && !packs.moon
  // what keeps the view out of a ride moment whatever the frame draws (moments/private.ts): the road packs, or the real
  // map of a route of the rider's own; the frame adds friends alongside and the shop's statues and signs
  const ownRoute = course.id.startsWith('route:') && !course.public
  const privateNow = useRef(false)
  useEffect(() => {
    privateNow.current = !watched && viewPrivate({ packs, ownRoute, friends: 0, silly: null })
    markPrivate(box.current, privateNow.current)
    // the chase's frames add to it, and stop when it does (into the overview, say): from what's left, then
  }, [watched, packs, ownRoute, tilt, zoom])
  const summits = useMemo(() => courseSummits(course.route.profile), [course])
  // whether sharp aerial photos have come in where the rider is: the boxes of the fine tiles that arrived from any
  // service but the global mosaic (a service that has no photo somewhere sends none, see the ch-photo protocol)
  const sharpTiles = useRef<Box[]>([])
  const here = useRef<[number, number]>([tick.lon, tick.lat])
  useEffect(() => {
    here.current = [tick.lon, tick.lat]
  }, [tick.lon, tick.lat])
  const [coarsePhotos, setCoarsePhotos] = useState(false)
  const [noteClosed, setNoteClosed] = useState(() => photoNoteClosed.has(course.id))
  const lat0 = points[0]?.lat ?? 0
  // the map whose style is in: effects wait for it, so a map being made again (theme, or 2D and 3D) is left alone until it's ready
  const readyFor = useRef<MapLibre | null>(null)
  // when the chase view last ended (the overview then flies out from it), and the lens easing back as it does
  const leftChase = useRef(-Infinity)
  const lensBack = useRef<(() => void) | null>(null)
  const loaded = () => (mapRef.current && readyFor.current === mapRef.current ? mapRef.current : null)

  // the map itself, made again when the theme flips or 3D comes and goes (its style and colours change with them), or
  // when it lost what it draws with
  useEffect(() => {
    const el = box.current
    if (!el) return
    const p = palette(theme, tilt)
    let map: MapLibre
    try {
      map = new MapLibre({
        container: el,
        style: bare ? NO_STYLE : offline ? MADE_STYLE : p.style,
        interactive: false,
        // 3D credits a long list of photo sources: folded behind the (i) so it doesn't sit over the picture
        attributionControl: offline || bare ? false : { compact: tilt },
        center: [tick.lon, tick.lat],
        zoom: 12,
        maxPitch: 85,
        maxZoom: 24,
        // the 3D view redraws every frame while riding: on a Retina screen it is drawn at 1.5x to hold a steady frame rate
        ...(tilt ? { pixelRatio: Math.min(window.devicePixelRatio, CHASE_PIXEL_RATIO) } : {}),
        fadeDuration: 0,
      })
    } catch {
      // no WebGL
      failRef.current()
      return
    }
    let started = false
    // The computer took the map's graphics away, or MapLibre started its background workers again (it says the same thing
    // for both; a busy computer is enough, when they take over half a second to answer as the window comes back). It
    // puts its own style back but never the riders' layer, so the map is made again whole.
    let remake: ReturnType<typeof setTimeout> | undefined
    map.on('webglcontextlost', () => {
      if (remake !== undefined) return
      dropCustomLayers(map)
      // once MapLibre is done with it
      remake = setTimeout(() => {
        if (mayRemake(remakes.current, performance.now())) setMade((n) => n + 1)
        else failRef.current()
      }, 0)
    })
    const timer = setTimeout(() => {
      if (!started) failRef.current()
    }, START_TIMEOUT_MS)
    // before the style is in, an error means there's no map to be had (offline); after it, a missing tile just stays blank
    map.on('error', () => {
      if (!started) failRef.current()
    })
    // a few of the style's icons (a wood pattern, a dot) aren't in its sprite: drawn as nothing rather than warned about
    sharpTiles.current = []
    map.on('data', (e) => {
      const { sourceId, tile } = e as { sourceId?: string; tile?: { tileID?: { canonical: { z: number; x: number; y: number } } } }
      const c = tile?.tileID?.canonical
      if (!c || c.z < SHARP_PHOTO_ZOOM || !sourceId?.startsWith('ch-photo-') || sourceId === 'ch-photo-eox-s2') return
      sharpTiles.current.push(tileBox(c.z, c.x, c.y))
      if (sharpTiles.current.length > 400) sharpTiles.current.shift()
    })
    map.setMissingStyleImageResolver((id) => {
      if (!map.hasImage(id)) map.addImage(id, { width: 1, height: 1, data: new Uint8Array(4) })
    })
    map.on('style.load', () => {
      // a map about to be made again
      if (remake !== undefined) return
      started = true
      clearTimeout(timer)
      try {
        readyFor.current = map
        if (bare) {
          setReady((n) => n + 1)
          return
        }
        addLayers(map, p, lat0, points, course, offline)
        if (tilt && map.getLayer('building-3d')) {
          // the style's buildings are one pale grey at 80 %: solid, in a mix of plaster, stone and brick, glassier when tall
          map.setPaintProperty('building-3d', 'fill-extrusion-color', BUILDINGS)
          map.setPaintProperty('building-3d', 'fill-extrusion-opacity', 1)
        }
        if (tilt) {
          // up close, the base map's own roads, road names, route shields and shop icons go: its copy of the journey's road
          // sits a few metres off the one drawn to scale here, and a shield along a line repeats every few metres from the saddle
          for (const l of map.getStyle().layers) {
            const from = (l as { 'source-layer'?: string })['source-layer']
            if (from && HIDDEN_UP_CLOSE.has(from)) map.setLayerZoomRange(l.id, l.minzoom ?? 0, 16.5)
          }
        }
        if (tilt) map.setSky(packSky(null))
        setReady((n) => n + 1)
      } catch (e) {
        // no use waiting for a map its road couldn't be drawn on
        console.error('The map could not be set up', e)
        failRef.current()
      }
    })
    dot.current = new Marker({ element: dotElement() }).setLngLat([tick.lon, tick.lat]).addTo(map)
    // the (i) credits bubble starts closed, and stays so until the rider opens it
    const unfold = keepCreditsFolded(el)
    mapRef.current = map
    const ro = new ResizeObserver(() => map.resize())
    ro.observe(el)
    return () => {
      ro.disconnect()
      unfold()
      clearTimeout(timer)
      clearTimeout(remake)
      // the riders' layer with it: map.remove() alone never frees a custom layer (see removeMap)
      removeMap(map)
      mapRef.current = null
      readyFor.current = null
      dot.current = null
      setReady(0)
      setDrawn(false)
    }
    // the dot's first position only places the camera; later ones are the effects' business
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme, tilt, offline, made, bare])

  // the sky and photos as the road packs have them, once the map's style is in (and again when it's made anew)
  useEffect(() => {
    const map = loaded()
    if (!map || !ready || !tilt || bare) return
    applyPacksToMap(map, packs)
    // `look` stands for `packs` here: the map only changes when the look does
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, tilt, look, bare])

  // the road, graded, at full detail; its bridges apart, which the 3D view leaves to their decks up close
  const road = useMemo<Lines>(() => {
    const features: Line[] = []
    const add = (a: number, b: number, bridge: 0 | 1) => {
      if (b - a < 0.5) return
      for (const l of gradeLines(pointsWithin(points, a, b), course.route.profile)) features.push(line(l.coords, { cls: l.cls, bridge }))
    }
    let from = 0
    for (const b of course.bridges) {
      add(from, b.fromM, 0)
      add(b.fromM, b.toM, 1)
      from = b.toM
    }
    add(from, points[points.length - 1]?.distM ?? 0, 0)
    return { type: 'FeatureCollection', features }
  }, [points, course.route.profile, course.bridges])
  useEffect(() => {
    const map = loaded()
    if (map && ready && !bare) setLine(map, 'ch-road', road)
  }, [road, ready, bare])

  // the camera rides behind the rider on today's stretch in 3D; otherwise the map frames its window
  const chase = tilt && (zoom === 'today' || bare)

  // terrain on for 3D (set before the riders and their scenery go in, which stand on it)
  useEffect(() => {
    const map = loaded()
    if (!map || !ready || bare) return
    map.setTerrain(tilt ? { source: 'ch-dem-3d', exaggeration: chase ? CHASE_EXAGGERATION : EXAGGERATION } : null)
  }, [tilt, chase, ready, bare])

  // the progress lines, redrawn as the dot moves on
  const pos = tick.positionM
  const trailFrom = Math.min(tick.startM, pos)
  const trailTo = tick.reversed ? tick.progressM : pos
  const trailKey = Math.round(trailTo / TRAIL_STEP_M)
  // to the last whole step behind the journey's progress, and at least to where today began (the trail takes it from there)
  const doneTo = Math.min(tick.progressM, Math.max(Math.floor(tick.progressM / DONE_STEP_M) * DONE_STEP_M, tick.startM))
  useEffect(() => {
    const map = loaded()
    if (map && ready && !bare) setLine(map, 'ch-trail', trailTo > trailFrom ? line(lineBetween(points, trailFrom, trailTo)) : EMPTY)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trailKey, trailFrom, ready, points, bare])
  useEffect(() => {
    const map = loaded()
    if (map && ready && !bare) setLine(map, 'ch-done', doneTo > 0 ? line(lineBetween(points, 0, doneTo)) : EMPTY)
  }, [doneTo, ready, points, bare])

  // behind the rider: once the photos have had a moment, say so where none sharper than the global mosaic came in
  useEffect(() => {
    if (!chase || bare) return
    const started = performance.now()
    const timer = setInterval(() => {
      const [lon, lat] = here.current
      const pad = 0.0005
      const sharp = sharpTiles.current.some(([w, s, e, n]) => lon >= w - pad && lon <= e + pad && lat >= s - pad && lat <= n + pad)
      setCoarsePhotos(!sharp && performance.now() - started > (regionalPhotosCover(lon, lat) ? SLOW_PHOTO_GRACE_MS : PHOTO_GRACE_MS))
    }, 2_000)
    return () => clearInterval(timer)
  }, [chase, bare])
  const showPhotoNote = chase && !offline && !bare && coarsePhotos && !noteClosed

  // milestones in view, named as on the offline map: only borders, summits and the finish when the whole journey is crowded
  const [fromM, toM] = mapWindow(zoom, pos, course.lengthM)
  useEffect(() => {
    const map = loaded()
    if (!map || !ready || chase) return
    const shown = zoom === 'journey' ? course.milestones.filter((m) => m.kind !== 'halfway') : course.milestones.filter((m) => m.atM >= fromM && m.atM <= toM)
    const crowded = zoom === 'journey' && shown.length > 10
    const markers = shown.map((m) =>
      new Marker({
        element: milestoneElement(m.name, m.kind, !crowded || m.kind !== 'place'),
        anchor: 'left',
        offset: [-5, 0],
      })
        .setLngLat(pointAt(points, m.atM))
        .addTo(map),
    )
    if (zoom === 'journey' && points[0])
      markers.push(
        new Marker({
          element: milestoneElement('Start', 'start', false),
          anchor: 'left',
          offset: [-5, 0],
        })
          .setLngLat([points[0].lon, points[0].lat])
          .addTo(map),
      )
    return () => markers.forEach((m) => m.remove())
  }, [zoom, fromM, toM, ready, course.milestones, points, chase])

  // the dot, which the rider replaces in the chase view
  useEffect(() => {
    dot.current?.setLngLat([tick.lon, tick.lat])
  }, [tick.lon, tick.lat])
  useEffect(() => {
    const el = dot.current?.getElement()
    if (el) el.style.visibility = chase ? 'hidden' : ''
  }, [chase, ready])

  useEffect(() => {
    const map = loaded()
    if (!map || !ready || chase) return
    const bounds = boundsOf(lineBetween(points, fromM, toM, 2_000)) as LngLatBoundsLike
    const fit = map.cameraForBounds(bounds, { padding: 28, maxZoom: 15 })
    if (!fit) return
    const camera = tilt ? { ...fit, zoom: (fit.zoom ?? 10) - 0.3, pitch: 50, bearing: 0 } : { ...fit, pitch: 0, bearing: 0 }
    // out of the chase view: a long arc up and out to the overview, rather than a quick pull back
    if (!reduced && performance.now() - leftChase.current < 500) map.flyTo({ ...camera, duration: ZOOM_OUT_MS, essential: true })
    else map.easeTo({ ...camera, duration: reduced ? 0 : 600 })
    if (!tilt) return
    // the camera's height over the terrain is only right once the terrain under it has loaded
    const settle = () => map.jumpTo(camera)
    map.once('idle', settle)
    return () => void map.off('idle', settle)
  }, [chase, tilt, fromM, toM, ready, points, reduced])

  // where the rider is between ticks: the last two, a tick behind, so they glide rather than jump
  const samples = useRef<Sample[]>([])
  /** Laps the course position has gone back by since the last frame, m (`course.loopM`). */
  const lapShift = useRef(0)
  useEffect(() => {
    const s = samples.current
    // a jump (a route ride's loop going round to its start for the next lap): from there, not gliding back over the road
    const prev = s[s.length - 1]
    const jumped = prev ? tick.positionM - prev.m : 0
    if (course.loopM && Math.abs(Math.abs(jumped) - course.loopM) < Math.min(JUMP_M, course.loopM / 2)) {
      // laps laid end to end: a lap back along the course is the same place, so the glide goes on from there
      const lap = Math.sign(jumped) * course.loopM
      for (const p of s) p.m += lap
      lapShift.current += lap
    } else if (Math.abs(jumped) > JUMP_M) s.length = 0
    s.push({
      t: performance.now(),
      m: tick.positionM,
      reversed: tick.reversed,
      speed: tick.speedMps,
    })
    if (s.length > 6) s.shift()
  }, [tick.positionM, tick.reversed, tick.speedMps, course.loopM])

  // the chase view given up on if it stops drawing, or never starts (draw-watch.ts)
  useEffect(() => {
    if (!chase) return
    const watch = (drawWatch.current = new DrawWatch())
    let raf = nextFrame(function look(now) {
      if (watch.stuck(now, currentPace() === 'full' || currentPace() === 'reduced')) {
        console.error('The 3D view stopped drawing')
        failRef.current()
        return
      }
      raf = nextFrame(look)
    })
    return () => dropFrame(raf)
  }, [chase, theme, made])

  // third person: the rider (and coach) on the road, and the camera just behind, every frame
  useEffect(() => {
    const map = loaded()
    const el = box.current
    if (!map || !el || !ready || !chase) return
    // the coach riding now (a friend's coach swap can have put another in; a friend's ride being watched, theirs as
    // this build draws it, features/watch/watched-coach.ts)
    const coachNow = () => (watchedRef.current ? drawnCoachId(watchedRef.current.coach?.()?.id) : rideCoachId())
    let coachId = coachNow()
    // a friend's coach's gap, eased toward where their ticks put it (null until the first)
    let watchedGap: number | null = null
    const headsOf = (id: string) => {
      const toon = toonFor(id)
      return toon && id ? { personaId: id, heads: toon.heads } : null
    }
    // the bridges: their decks at the journey's own heights, the road painted on them as the map paints it elsewhere
    const deckAt = (m: number) => sampleAt(course.route.profile, m).ele * CHASE_EXAGGERATION
    const grades = GRADE_CLASSES.map((_, i) => rgb(cssVar(`--color-grade-${i}`), '#8d887c'))
    const stripeAt = (m: number) => grades[gradeClass(sampleAt(course.route.profile, m).gradePct)] ?? '#8d887c'
    const gradeAt = (m: number) => sampleAt(course.route.profile, m).gradePct
    const packsNow = { packs: roadPacksNow(), names: crowdNames(), bursts: burstsNow() }
    const sillyNow: { petAct: ReturnType<typeof roadPetAct>; course: ReturnType<typeof sillyCourse3d> } = { petAct: null, course: null }
    const built = kits(coachId, watchedRef.current?.look, onFoot)
    // the country, and where it's seen from: loaded under the cover, which goes once there's a whole picture
    let whole = !nature
    const land = nature
      ? {
          scene: new CountryScene(
            nature.country,
            nature.path,
            () => (whole = true),
            (e) => {
              console.error('The country could not be drawn', e)
              failRef.current()
            },
            rideHour(rideStore.getState().rideId),
          ),
          view: { eye: { lon: 0, lat: 0, ele: 0 }, look: { lon: 0, lat: 0, ele: 0 }, lens: CHASE_FOV, lift: 0 },
        }
      : null
    const lead = lapStart(course)
    /** Where the road is at `m`: along a country's own smooth line, which its ground is cut to, or along the course's points. */
    const roadAt = (m: number): LonLat => {
      if (!nature) return pointAt(points, m)
      const p = pathAt(nature.path, m - lead)
      const g = fromCountry(nature.country, p.x, p.y)
      return [g.lon, g.lat]
    }
    const riders = riderLayer(
      points,
      built,
      headsOf(coachId),
      { bridges: course.bridges, deckAt, stripeAt, gradeAt, summits, drawTown: (g) => map.getSource<GeoJSONSource>('ch-town')?.setData(g), country: land },
      // the rider's own road packs each frame; none on a friend's ride being watched
      () => {
        if (watchedRef.current) return null
        // one object, filled in again each frame
        packsNow.packs = roadPacksNow()
        packsNow.names = crowdNames()
        packsNow.bursts = burstsNow()
        return packsNow
      },
      // the pet's tricks and treats, and the shop's statues and named climbs; on a friend's ride being watched only a
      // treat someone tossed their pet (core/hogbucks/moments.ts), as on the rider's own
      () => {
        const watched = watchedRef.current
        const toss = tossActOf(watched ? (watched.moments?.() ?? []) : watchHostStore.getState().moments, Date.now())
        if (watched) {
          sillyNow.petAct = toss
          sillyNow.course = null
          return sillyNow
        }
        const at = tickRef.current
        sillyNow.petAct = toss ?? roadPetAct()
        sillyNow.course = at && !at.routeRide ? sillyCourse3d(course, at.reversed) : null
        return sillyNow
      },
    )
    // the look the rider wears as last given the layer (a mustache drawn on, or shaved off, mid-ride), and the fog the
    // map's own sky was last set to
    let wornLook = built.look
    let inSuit = false
    let readyFrom: Look | null = null
    let skyFog = 0
    // the way in: from wherever the camera is (the journey overview, say) down to behind the rider. Its eye comes
    // down through the heights evenly (by ratio, so the last metres don't rush), and its gaze settles on the rider
    // early, so they're in the picture as the camera arrives
    lensBack.current?.()
    const from = cameraOf(map)
    const fromCentre = map.getCenter()
    const intro = reduced || nature
      ? null
      : {
          start: performance.now(),
          eye: from.at,
          eyeUp: Math.max(1, from.alt - (map.queryTerrainElevation(from.at) ?? 0)),
          look: [fromCentre.lng, fromCentre.lat] as LonLat,
          lookAlt: map.queryTerrainElevation(fromCentre) ?? 0,
          fov: map.getVerticalFieldOfView(),
        }
    map.addLayer(riders.layer)
    map.setCenterClampedToGround(false)
    const fov = intro?.fov ?? map.getVerticalFieldOfView()
    let raf = 0
    let last = performance.now()
    let groundAt = 0
    const ground = (p: LonLat) => {
      if (land) {
        const at = land.scene.spot(p[0], p[1])
        return (groundAt = land.scene.groundAt(at.x, at.y) ?? groundAt)
      }
      const e = map.queryTerrainElevation(p)
      if (e !== null) groundAt = e
      return e ?? groundAt
    }

    // Rustback Canyon's giant worm: while it carries the rider, where they're drawn instead of on the road
    const worm = land && nature && !watchedRef.current ? WormRide.for(nature.country.courseId, nature.path, (x, y) => land.scene.groundAt(x, y), () => reducedNow.current) : null
    // Cindermaw Island's way over the lava: while the rider's on it, where they're drawn instead of on the road
    const lava = land && nature ? LavaRide.for(nature.country.courseId, nature.path, (x, y) => land.scene.groundAt(x, y)) : null

    // the rider: heading, lean, speed and grade, all smoothed so nothing snaps at a bend in the line
    const shown = { m: null as number | null }
    const rider = { heading: null as Damped | null, lean: damped(0), speed: damped(0), grade: 0, standing: false, grip: 'hoods' as Grip, gripWanted: 'hoods' as Grip, gripSince: 0 }
    const coachHeading = { s: null as Damped | null, lean: damped(0) }
    // the stop at the top of a mountain: how long it's been, s, and when it was over
    const summit = { forS: 0, leftAt: -Infinity }
    // the camera: which way it looks, how high and how far, the lens, and a little lag behind the rider
    const cam = { yaw: null as Damped | null, pitch: damped(CAM_PITCH), dist: damped(CAM_DIST_M), rise: damped(0), fov: damped(CHASE_FOV), lag: { e: damped(0), n: damped(0) }, at: null as LonLat | null }
    // the rider's own camera moves: drag to look around, wheel to zoom (expanded), double-click to come back behind
    const orbit = { yaw: 0, pitch: 0, zoom: 1, touched: -Infinity }
    let drag: { x: number; y: number } | null = null
    const onDown = (e: PointerEvent) => {
      drag = { x: e.clientX, y: e.clientY }
      el.setPointerCapture(e.pointerId)
      orbit.touched = performance.now()
    }
    const onMove = (e: PointerEvent) => {
      if (!drag) return
      orbit.yaw += (e.clientX - drag.x) * 0.35
      orbit.pitch = Math.max(-10, Math.min(55, orbit.pitch + (e.clientY - drag.y) * 0.25))
      drag = { x: e.clientX, y: e.clientY }
      orbit.touched = performance.now()
    }
    const onUp = () => {
      drag = null
      orbit.touched = performance.now()
    }
    const onWheel = (e: WheelEvent) => {
      if (!fillRef.current) return
      e.preventDefault()
      orbit.zoom = Math.max(0.6, Math.min(3.5, orbit.zoom * Math.exp(e.deltaY * 0.0015)))
      orbit.touched = performance.now()
    }
    const onReset = () => {
      orbit.touched = -Infinity
    }
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('dblclick', onReset)
    el.style.cursor = 'grab'

    const sample = (now: number): { m: number; dir: 1 | -1; speed: number } => {
      const s = samples.current
      const lastS = s[s.length - 1]
      if (!lastS) return { m: tick.positionM, dir: tick.reversed ? -1 : 1, speed: 0 }
      const { speed } = lastS
      const dir: 1 | -1 = lastS.reversed ? -1 : 1
      const t = now - ENGINE_TICK_MS * 1.15
      for (let i = s.length - 1; i > 0; i--) {
        const a = s[i - 1]!
        const b = s[i]!
        if (t >= a.t && t <= b.t) return { m: a.m + (b.m - a.m) * ((t - a.t) / Math.max(1, b.t - a.t)), dir, speed }
      }
      return { m: t > lastS.t ? lastS.m : s[0]!.m, dir, speed }
    }
    /** Which way the road runs at `m`, over the 10 m around it (so a single kink in the line doesn't turn the rider). */
    const roadHeading = (m: number, dir: 1 | -1) =>
      nature ? (pathAt(nature.path, m - lead).heading * 180) / Math.PI + (dir < 0 ? 180 : 0) : headingAt(points, m - dir * 5, dir * 10)

    // the map drew a frame the riders were placed for (its own drawing fails apart from this loop)
    let placedOnce = false
    const onRender = () => {
      if (!placedOnce) return
      placedOnce = false
      drawWatch.current.drew()
      if (whole) setDrawn(true)
    }
    map.on('render', onRender)
    let failedOnce = false
    const loop = (now: number) => {
      raf = nextFrame(loop)
      try {
        frame(now)
      } catch (e) {
        // one bad frame never stops the camera for good; a view that keeps failing is given up on (draw-watch.ts)
        if (!failedOnce) console.error('A frame of the 3D view failed', e)
        failedOnce = true
      }
    }

    let drawnAt = -Infinity
    const frame = (now: number) => {
      // out of sight, or another app in use: fewer frames or none (only the drawing; the ride ticks on)
      if (!frameDue(currentPace(), now, drawnAt)) return
      drawnAt = now
      const perf0 = performance.now()
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      const sampled = sample(now)
      const { dir } = sampled
      const speed = damp(rider.speed, sampled.speed, 0.6, dt)
      if (shown.m !== null) shown.m += lapShift.current
      lapShift.current = 0
      // carried on at the road speed every frame, and eased toward where the ticks put them: the ticks
      // come a little unevenly, and following them straight made the rider stop and start
      shown.m = shown.m === null || Math.abs(sampled.m - shown.m) > SNAP_M ? sampled.m : shown.m + dir * speed * dt
      shown.m += (sampled.m - shown.m) * Math.min(1, dt / CATCH_UP_S)
      // at the top the climber stands still, facing the way they came up, while the camera goes round them
      const top = onFoot ? (course.summit?.atM ?? null) : null
      const atTop = top !== null && restNow.current > 0 && Math.abs(sampled.m - top) < 1
      if (atTop) {
        shown.m = Math.min(shown.m, top)
        // with the picture too slow to keep up (dt stops at a tenth), by the ride's own clock
        summit.forS = Math.max(summit.forS + dt, SUMMIT_REST_S - restNow.current - 1)
      } else if (summit.forS > 0) {
        summit.forS = 0
        summit.leftAt = now
      }
      const m = shown.m

      // the rider, on their line across the road, turning and leaning smoothly
      const off = nature && !watchedRef.current && dir > 0 ? (worm?.step(m - lead, dt) ?? lava?.step(m - lead, now, dt) ?? null) : null
      // (right on the turn the way has no one direction: a step short of it, then a step past it)
      const faced = top === null ? m : atTop ? Math.min(m, top - 0.5) : now - summit.leftAt < SUMMIT_LEAVE_MS ? Math.max(m, top + 0.5) : m
      const way = off ? (off.heading * 180) / Math.PI : roadHeading(faced, dir)
      rider.heading ??= damped(way)
      const before = rider.heading.value
      const heading = dampAngle(rider.heading, way, 0.3, dt)
      const lean = damp(rider.lean, dt > 0 && !onFoot ? leanInto(speed, turnTo(before, heading) / dt) : 0, 0.3, dt)
      const place = off && nature ? fromCountry(nature.country, off.x, off.y) : null
      const here = along(place ? [place.lon, place.lat] : roadAt(m), heading + 90, onFoot ? 0 : RIDER_LINE_M)
      // on a bridge, on its deck: the map's ground there is the water or the valley under it
      const height = (at: number, p: LonLat) => (nature ? pathAt(nature.path, at - lead).z : bridgeAt(course.bridges, at) ? deckAt(at) : ground(p))
      // set down at that height as it is, rather than on the map's ground
      const set = (at: number) => bare || !!bridgeAt(course.bridges, at)
      // (the worm rides the road's own ups and downs; the way over the lava has its own)
      const ele = lava && off ? off.z : off ? Math.max(off.z, height(m, here)) : height(m, here)
      const ahead = height(m + dir * 4, roadAt(m + dir * 4))
      const behind = height(m - dir * 4, roadAt(m - dir * 4))
      const slope = off ? Math.max(-0.35, Math.min(0.35, (lava ? 0 : (ahead - behind) / 8) + off.grade)) : (ahead - behind) / 8
      rider.grade += (slope * 100 - rider.grade) * Math.min(1, dt * 4)
      const live = watchedRef.current ? watchedRef.current.live() : liveStore.getState()
      const ftp = ftpRef.current
      const effort = (live.power3s ?? 0) / Math.max(1, ftp)
      const realGrade = rider.grade / CHASE_EXAGGERATION
      rider.standing = standsUp(rider.standing, live.power3s, live.cadence, realGrade, ftp)
      // the hands move only once a new grip has been wanted for a moment
      const wanted = gripFor(rider.standing, effort, speed, realGrade, live.cadence)
      if (wanted !== rider.gripWanted) {
        rider.gripWanted = wanted
        rider.gripSince = now
      } else if (wanted !== rider.grip && now - rider.gripSince > GRIP_HOLD_MS) rider.grip = wanted
      const placed: Placed = {
        lon: here[0],
        lat: here[1],
        ele,
        heading,
        gradePct: rider.grade,
        speedMps: speed,
        cadence: live.cadence,
        standing: rider.standing,
        grip: rider.grip,
        effort,
        lean,
        deck: set(m),
        pose: worm?.pose,
      }

      let coach: Placed | null = null
      const theirs = watchedRef.current ? (watchedRef.current.coach?.() ?? null) : null
      if (theirs) watchedGap = watchedGap === null ? theirs.gap : easeCoachGap(watchedGap, theirs.gap, dt)
      if (onFoot) coach = null
      else if (watchedRef.current ? !!theirs && !theirs.off3d : settingsStore.getState().coach.onRoad !== 'off') {
        // the race moves on every frame, as on the Pixel Road: read off its half-second clock, the coach hopped along
        const cm = m + dir * (watchedRef.current ? (watchedGap ?? 0) : advanceRideAlong(performance.now(), ftpRef.current).gapM)
        coachHeading.s ??= damped(roadHeading(cm, dir))
        const cBefore = coachHeading.s.value
        const ch = dampAngle(coachHeading.s, off ? way : roadHeading(cm, dir), 0.3, dt)
        // on the giant worm's back too, hooked in beside the rider
        const on = worm?.coach(cm - m, COACH_LINE_M - RIDER_LINE_M, speed, dt)
        const at = on ? m + on.alongM : cm
        const c = along(roadAt(at), ch + 90, RIDER_LINE_M + (on ? on.sideM : COACH_LINE_M - RIDER_LINE_M))
        const cLean = damp(coachHeading.lean, dt > 0 ? leanInto(speed, turnTo(cBefore, ch) / dt) : 0, 0.3, dt)
        coach = {
          lon: c[0],
          lat: c[1],
          ele: height(at, c) + (on?.up ?? 0),
          heading: ch,
          gradePct: rider.grade,
          speedMps: speed,
          cadence: 88,
          standing: false,
          grip: 'hoods',
          effort: 0.75,
          lean: cLean,
          deck: set(at),
          pose: on?.pose,
        }
      }
      // what friends watching set off on the road: the room's moments, the rider's or the friend's being watched
      const moments = watchedRef.current ? (watchedRef.current.moments?.() ?? []) : watchHostStore.getState().moments
      // the wave in its style from the shop: the friend's being watched, or the rider's own
      const waveStyle = watchedRef.current ? (watchedRef.current.waveStyle?.() ?? null) : hogbucksStore.getState().flair.wave
      // friends riding at the same time, beside the rider in their own looks once their avatar cards are in (on a
      // friend's ride being watched, those riding beside them): the first on the rider's right, then in pairs a bike ahead (friendSpot3d)
      const friends: FriendOnRoad[] = []
      {
        const theirs = watchedRef.current
        let k = 0
        // on a mountain they're the rider's rope team, ahead of them on a rope of their own
        const half = nature ? nature.path.lapM / 2 : 0
        const team = onFoot && nature ? teamPlaces(nature.path, m, MAX_ON_ROAD) : null
        for (const g of (theirs ? (theirs.beside ?? []) : friendsOutWith(rideStore.getState().rideId)).slice(0, MAX_ON_ROAD)) {
          const own = theirs ? (theirs.lookOf?.(g.userId) ?? null) : friendLookOf(g.userId)
          if (!own) continue
          const look = onFoot ? climbingLook(own) : own
          const roped = team?.[k]
          const spot = friendSpot3d(k++, FRIEND_RIGHT_M, FRIEND_LEFT_M)
          const on = worm?.others(spot.alongM, spot.sideM)
          const fm = roped ? roped.atM : m + dir * (on?.alongM ?? spot.alongM)
          // they keep to the road while the rider's off over the lava
          const theirWay = roped ? roadHeading(fm > half ? Math.max(fm, half + 0.5) : Math.min(fm, half - 0.5), dir) : lava && off ? roadHeading(fm, dir) : heading
          const p = roped ? along(roadAt(fm), theirWay + 90, roped.sideM) : along(roadAt(fm), theirWay + 90, RIDER_LINE_M + (on?.sideM ?? spot.sideM))
          const rolling = !g.paused && g.watts !== 0
          friends.push({
            id: g.userId,
            look,
            kit: kitOf(look),
            atM: fm,
            sideM: roped?.sideM,
            placed: { lon: p[0], lat: p[1], ele: height(fm, p) + (on?.up ?? 0), heading: theirWay, gradePct: rider.grade, speedMps: speed * (roped?.pace ?? 1), cadence: rolling ? 88 : 0, standing: false, grip: 'hoods', effort: rolling ? 0.7 : 0, lean, deck: set(fm) },
          })
        }
      }
      riders.set({ rider: placed, coach, friends, atM: m, dir, moments, waveStyle, waving: atTop && Math.floor(summit.forS / SUMMIT_WAVE_S) % 2 === 0 })
      if (!watchedRef.current) markPrivate(box.current, privateNow.current || viewPrivate({ packs: null, ownRoute: false, friends: friends.length, silly: sillyNow.course }))
      const own = wardrobeStore.getState().look
      const worn = watchedRef.current?.look ?? worm?.look(own) ?? lava?.look(own) ?? own
      const wearing = onFoot ? climbingLook(worn) : worn
      if (wearing !== wornLook) {
        const suited = (!!worm && wearing === worm.suited) || (!!lava && wearing === lava.suited)
        wornLook = wearing
        riders.setLook(wearing, suited || inSuit ? kitOf(wearing) : undefined)
        inSuit = suited
      }
      // what the giant worm's rider wears takes a moment to make: made ahead, under the cover as the view opens
      if (worm && own !== readyFrom && !inSuit) {
        readyFrom = own
        const { look, held } = worm.ready(own)
        riders.getReady(kitOf(look), look, held)
      }
      // a coach swap starting or running out (theirs too, on a friend's ride being watched): only the coach is built again
      {
        const id = coachNow()
        if (id !== coachId) {
          coachId = id
          const k = coachKits(id)
          riders.swapCoach(k.coach, k.coachLook, headsOf(id))
        }
      }
      // the fog prank fogs the map's own sky and ground over too (in steps, so the style isn't set every frame)
      const fog = riders.fog()
      if (!bare && (Math.abs(fog - skyFog) > 0.04 || (fog === 0 && skyFog !== 0) || (fog === 1 && skyFog !== 1))) {
        skyFog = fog
        const own = packSky(watchedRef.current ? null : roadPacksNow())
        map.setSky(fog > 0 ? foggedSky(own, fog) : own)
      }
      // where the rider is on screen, for the sky's flying props
      const at = moments.length > 0 ? riders.riderSpot() : null
      if (at && spotRef.current) {
        const r = map.getCanvas().getBoundingClientRect()
        spotRef.current.set({ hands: { x: r.left + at.hands.x, y: r.top + at.hands.y }, head: { x: r.left + at.head.x, y: r.top + at.head.y }, ahead: { x: r.left + at.ahead.x, y: r.top + at.ahead.y } })
      }
      // friends' name tags over their heads, where the last frame drew them
      friendHeads.current(riders.friendTags().map((f) => ({ id: f.id, x: f.x, top: f.y })))
      // the coach's name tag over their head, where the last frame drew them
      const t = riders.coachTag()
      if (tag.current) {
        tag.current.style.visibility = t ? '' : 'hidden'
        if (t) tag.current.style.transform = `translate3d(${t.x.toFixed(1)}px, ${t.y.toFixed(1)}px, 0)`
      }
      if (import.meta.env.DEV) Object.assign(window, { __ridersCam: riders.dev, __country: land?.scene, __chase: { orbit, cam, drag, shown, samples: samples.current } })

      // the rider's own camera moves drift back behind them a few seconds after they let go
      if (!drag && now - orbit.touched > ORBIT_RETURN_MS) {
        const k = Math.min(1, dt / 0.9)
        orbit.yaw -= turnTo(0, orbit.yaw) * k
        orbit.pitch -= orbit.pitch * k
        orbit.zoom += (1 - orbit.zoom) * k
      }

      // the camera: a spring behind the rider, a touch of lag at speed, looking further up the road the faster they go
      const dc = riders.dev.cam
      cam.yaw ??= damped(heading)
      const lift = worm?.cam ?? null
      const rides = lift?.on ?? 0
      // once round at the top, ending up facing the way down as the climber turns to it
      const turned = atTop && !reducedNow.current ? SUMMIT_TURN_DEG * gently(Math.min(1, summit.forS / SUMMIT_TURN_S)) : 0
      const facing = atTop || now - summit.leftAt < SUMMIT_LEAVE_MS ? way : heading
      const yaw = dampAngle(cam.yaw, facing + turned + orbit.yaw + (lift ? lift.yaw * rides : 0), 0.45, dt)
      const pitch = damp(cam.pitch, dc ? 8 : mix(nature ? COUNTRY_PITCH : CAM_PITCH, lift?.pitch ?? 0, rides) + orbit.pitch, 0.3, dt)
      const dist = damp(cam.dist, dc ? Math.hypot(dc.back, dc.side) : (mix(atTop ? SUMMIT_DIST_M : onFoot ? CLIMB_DIST_M : nature ? COUNTRY_DIST_M : CAM_DIST_M, lift?.dist ?? 0, rides) + Math.min(1.4, speed * 0.09)) * orbit.zoom, 0.4, dt)
      if (cam.at) {
        // how far the rider moved this frame, taken off the lag so the camera trails and then catches up
        const de = (here[0] - cam.at[0]) * M_PER_DEG * Math.cos((here[1] * Math.PI) / 180)
        const dn = (here[1] - cam.at[1]) * M_PER_DEG
        // a jump (the page was busy, or the ride moved on while hidden) snaps the camera rather than leaving it trailing
        if (Math.hypot(de, dn) < 4) {
          cam.lag.e.value -= de
          cam.lag.n.value -= dn
        }
      }
      cam.at = here
      const lagE = damp(cam.lag.e, 0, 0.12, dt)
      const lagN = damp(cam.lag.n, 0, 0.12, dt)
      const focus = along(along(here, 90, lagE), 0, lagN)
      const flat = dist * Math.cos((pitch * Math.PI) / 180)
      const eye = dc ? along(along(here, yaw + 180, dc.back), yaw + 90, dc.side) : along(focus, yaw + 180, flat)
      const eyeAlt = Math.max(dc ? ele + dc.up : ele + CAM_FOCUS_UP_M + dist * Math.sin((pitch * Math.PI) / 180), ground(eye) + CAM_CLEAR_M)
      const lookAhead = (1.5 + Math.min(7, speed * 0.45)) * Math.max(0, Math.cos((orbit.yaw * Math.PI) / 180))
      const look = dc ? here : along(focus, heading, lookAhead)
      const lookAlt = dc ? ele + 0.9 : Math.max(ground(look), ele) + CAM_FOCUS_UP_M - 0.2
      // a slightly wider lens at speed
      let lens = damp(cam.fov, CHASE_FOV + 7 * Math.min(1, speed / 15), 1, dt)
      if (land) {
        // the country is what there is to see: level with the road ahead and up at the mountains, unless the rider looks
        // down at themselves
        const up = Math.max(0, 1 - Math.abs(orbit.pitch) / 25) * (1 - 0.7 * rides)
        // (off over the lava and down a steep drop, further down, or the rider goes out of the bottom of the picture)
        const rise = damp(cam.rise, atTop ? SUMMIT_LOOK_M : lava && off ? Math.max(-15, Math.min(0, off.grade * COUNTRY_LOOK_M)) : Math.max(onFoot ? -CLIMB_DROP_M : -6, Math.min(onFoot ? CLIMB_RISE_M : 4, height(m + dir * COUNTRY_LOOK_M, here) - ele)), 0.8, dt)
        const canvas = map.getCanvas()
        // the climber stands left of the middle, to see past them: on a narrow window they'd be half out of it
        const side = onFoot ? COUNTRY_SIDE_M * Math.max(0, Math.min(1, canvas.clientWidth / Math.max(1, canvas.clientHeight) - 0.6)) : COUNTRY_SIDE_M
        const gaze = dc ? look : along(along(focus, yaw, mix(1.5, COUNTRY_LOOK_M, up)), yaw + 90, mix(0, side, up))
        const from = dc ? eye : along(eye, yaw + 90, side)
        const { view } = land
        const shake = riders.shake()
        view.eye.lon = from[0]
        view.eye.lat = from[1]
        const stoop = onFoot && !dc ? CLIMB_STOOP_M * up * Math.max(0, Math.min(1, rise / CLIMB_RISE_M)) : 0
        view.eye.ele = Math.max(eyeAlt - stoop, ground(from) + CAM_CLEAR_M) - shake
        view.look.lon = gaze[0]
        view.look.lat = gaze[1]
        view.look.ele = (dc ? lookAlt : ele + mix(CAM_FOCUS_UP_M, COUNTRY_LOOK_UP_M + rise * (onFoot ? (rise < 0 ? CLIMB_DOWN_GAZE : CLIMB_GAZE) : 0.7) + (onFoot ? colGaze(m) : 0), up)) - shake
        view.lens = lens
        view.lift = onFoot ? Math.min(0.42, (coveredNow.current + (canvas.clientWidth < 640 ? 44 : 0)) / Math.max(1, canvas.clientHeight)) : 0
        placedOnce = true
        // drawn now, not asked for: the map would draw it on the next display frame, after this loop had already come
        // round and found one waiting, so only every other frame was drawn (30 a second)
        map.redraw()
        return
      }
      const p = intro ? Math.min(1, (now - intro.start) / ZOOM_IN_MS) : 1
      if (intro && p < 1) {
        // on the way in: between where the camera started and where it's going this frame (the rider keeps riding)
        const e = easeInOut(p)
        const g = easeOut(p)
        const at: LonLat = [mix(intro.eye[0], eye[0], g), mix(intro.eye[1], eye[1], g)]
        const up = Math.exp(mix(Math.log(intro.eyeUp), Math.log(Math.max(0.5, eyeAlt - ground(eye))), e))
        const to: LonLat = [mix(intro.look[0], look[0], g), mix(intro.look[1], look[1], g)]
        map.jumpTo(map.calculateCameraOptionsFromTo(new LngLat(at[0], at[1]), ground(at) + up, new LngLat(to[0], to[1]), mix(intro.lookAlt, lookAlt, g)))
        lens = mix(intro.fov, lens, e)
      } else {
        // a friend's Hogfather shakes the ground with his strides: the whole view jolts a couple of centimetres, now and
        // then (never under Reduce Motion, when it's 0)
        const shake = riders.shake()
        map.jumpTo(map.calculateCameraOptionsFromTo(new LngLat(eye[0], eye[1]), eyeAlt - shake, new LngLat(look[0], look[1]), lookAlt - shake))
      }
      if (Math.abs(lens - map.getVerticalFieldOfView()) > 0.05) map.setVerticalFieldOfView(lens)
      placedOnce = true
      if (import.meta.env.DEV) Object.assign(window, { __chaseMs: Math.round(performance.now() - perf0) })
    }
    raf = nextFrame(loop)
    return () => {
      dropFrame(raf)
      worm?.dispose()
      map.off('render', onRender)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('dblclick', onReset)
      el.style.cursor = ''
      // when the ride ends or the map itself is made again (the theme, or 2D and 3D), it has already gone, the riders with it
      if (mapRef.current !== map) return
      if (map.getLayer(riders.id)) map.removeLayer(riders.id)
      // out of the fog: the overview gets its clear sky back
      if (skyFog > 0 && !bare) map.setSky(packSky(watchedRef.current ? null : roadPacksNow()))
      map.setCenterClampedToGround(true)
      // the lens eases back as the overview flies out (see the overview's camera above)
      leftChase.current = performance.now()
      if (reduced) map.setVerticalFieldOfView(fov)
      else lensBack.current = easeLens(map, fov, ZOOM_OUT_MS)
    }
    // the tick is read through `samples`; the loop itself starts once per chase
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chase, ready, points, nature])

  return (
    <div className={cn('relative w-full', fill && 'h-full')} style={fill ? undefined : { height }}>
      <div ref={box} className={cn('journey-tiles size-full overflow-hidden bg-panel-2', !fill && 'rounded-xl')} data-testid="journey-tiles" data-third-person={chase || undefined} />
      {chase && !drawn && <StartCover rounded={!fill} />}
      {/* a full pet's words (core/wardrobe/pet-growth.ts), while the pointer moves over the 3D view; a friend's being watched too */}
      {chase && <CrownBanner pet={watched?.look.pet ?? ownPet} target={box} className={fill ? 'left-4 right-auto top-20 h-auto w-[min(40%,18rem)]' : 'left-3 right-auto top-3 h-auto w-[min(45%,16rem)]'} />}
      {/* golden hour (a road pack): warm light over the whole scene, as the Pixel Road's palette warms its own; it tints, never hides */}
      {chase && golden && !nature && (
        <div
          className={cn('pointer-events-none absolute inset-0', !fill && 'rounded-xl')}
          style={{ background: 'linear-gradient(to bottom, rgb(255 168 88 / 0.3), rgb(255 196 128 / 0.14) 55%, rgb(255 214 160 / 0.1))', mixBlendMode: 'multiply' }}
          data-testid="golden-hour"
          aria-hidden
        />
      )}
      {chase && (
        <div
          ref={tag}
          className={cn('pointer-events-none absolute left-0 top-0 transition-opacity duration-500', labels ? 'opacity-100' : 'opacity-0')}
          style={{ visibility: 'hidden' }}
          data-testid="coach-tag"
          aria-hidden
        >
          <div className="flex -translate-x-1/2 -translate-y-full items-center gap-1.5 whitespace-nowrap rounded-full border border-line/70 bg-panel/85 py-0.5 pl-1.5 pr-2 text-[11px] font-semibold text-ink shadow-md backdrop-blur-sm">
            <span className="size-2 rounded-full" style={{ background: avatarColors(personaId).background }} />
            {coachName}
          </div>
        </div>
      )}
      {chase && friendTags}
      {/* in the whole window: under the title chip, clear of the controls and the road ahead on the right (on a phone, under the interval too) */}
      {showPhotoNote && (
        <div
          role="status"
          className={cn(
            'absolute flex max-w-xs items-start gap-2 rounded-xl border border-line/70 bg-panel/85 py-2 pl-3 pr-2 text-xs text-ink-dim shadow-lg backdrop-blur-sm',
            fill ? 'left-3 top-28 sm:top-[5.5rem]' : 'left-3 top-3',
          )}
          data-testid="photo-note"
        >
          <span>No sharp aerial photos are published for this area, so the ground here is from 10 m satellite images.</span>
          <button
            type="button"
            className="-my-0.5 shrink-0 rounded p-0.5 text-ink-faint hover:bg-panel-2 hover:text-ink"
            aria-label="Close this note"
            onClick={() => {
              photoNoteClosed.add(course.id)
              setNoteClosed(true)
            }}
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  )
}

/** How long the 3D view has before its cover says anything, and before it says it's slow. */
const COVER_SAYS_MS = 1_200
const COVER_SLOW_MS = 9_000

/** Over the 3D view until it first draws, in place of the map's bare background: a slow computer can take a while. */
function StartCover({ rounded }: { rounded: boolean }) {
  // on foot there's no Pixel Road to go to
  const climb = useRide((s) => s.journeyCourse?.summit !== undefined)
  const [step, setStep] = useState(0)
  useEffect(() => {
    const timers = [COVER_SAYS_MS, COVER_SLOW_MS].map((ms, i) => setTimeout(() => setStep(i + 1), ms))
    return () => timers.forEach(clearTimeout)
  }, [])
  return (
    <div className={cn('pointer-events-none absolute inset-0 grid place-items-center bg-panel-2 px-6 text-center text-sm text-ink-dim', rounded && 'rounded-xl')} role="status" data-testid="tiles-starting">
      {step === 1 && <span>Getting the 3D view ready…</span>}
      {step === 2 && <span>The 3D view is taking a while.{climb ? '' : ' Pixel Road works in the meantime.'}</span>}
    </div>
  )
}
