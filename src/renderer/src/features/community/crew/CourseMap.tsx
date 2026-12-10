// A crew race's course on a real map (MapLibre, the journey map's OpenFreeMap
// tiles), the road coloured by grade, start and finish marked. Loaded only
// when the Race tab shows a course; with no network or no WebGL it hands back
// to the outline drawn offline (onFail).
import 'maplibre-gl/dist/maplibre-gl.css'
import { useEffect, useRef } from 'react'
import { Map as MapLibre, Marker, setWorkerUrl, type LngLatBoundsLike } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import type { Route } from '@core/routes/model'
import { MAP_STYLE_BASE } from '@shared/map-tiles'
import { useTheme } from '../../../app/theme'
import { gradeLines } from '../../../routes/geometry'
import { GRADE_CLASSES } from '../../../routes/grade'

setWorkerUrl(workerUrl)

const START_TIMEOUT_MS = 12_000

const cssColor = (name: string, fallback: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback

export function CourseMap({ route, height = 280, onFail }: { route: Route; height?: number; onFail: () => void }) {
  const box = useRef<HTMLDivElement | null>(null)
  const theme = useTheme()
  const failed = useRef(onFail)
  useEffect(() => {
    failed.current = onFail
  })

  useEffect(() => {
    const el = box.current
    if (!el || route.points.length < 2) return
    let started = false
    const fail = () => {
      if (!started) failed.current()
    }
    const timer = setTimeout(fail, START_TIMEOUT_MS)
    let m: MapLibre
    try {
      m = new MapLibre({ container: el, style: `${MAP_STYLE_BASE}/${theme === 'dark' ? 'dark' : 'positron'}`, attributionControl: { compact: true }, fadeDuration: 0, cooperativeGestures: true })
    } catch {
      clearTimeout(timer)
      failed.current()
      return
    }
    m.on('error', () => {
      if (!started) fail()
    })
    m.on('load', () => {
      started = true
      clearTimeout(timer)
      const lines = gradeLines(route.points, route.profile)
      const colors = GRADE_CLASSES.map((_, i) => cssColor(`--color-grade-${i}`, '#888'))
      m.addSource('course', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: lines.map((l) => ({ type: 'Feature', properties: { color: colors[l.cls] ?? '#888' }, geometry: { type: 'LineString', coordinates: l.coords } })) },
      })
      m.addLayer({ id: 'course-casing', type: 'line', source: 'course', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': cssColor('--color-bg', '#000'), 'line-width': 7 } })
      m.addLayer({ id: 'course', type: 'line', source: 'course', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': 4 } })
      const first = route.points[0]!
      const last = route.points.at(-1)!
      const dot = (label: string) => {
        const d = document.createElement('div')
        d.className = 'rounded-full border-2 border-bg bg-ink px-1.5 text-[10px] font-semibold leading-4 text-bg'
        d.textContent = label
        return d
      }
      new Marker({ element: dot('Start') }).setLngLat([first.lon, first.lat]).addTo(m)
      if (Math.hypot(first.lat - last.lat, first.lon - last.lon) > 0.0005) new Marker({ element: dot('Finish') }).setLngLat([last.lon, last.lat]).addTo(m)
      const b = route.bounds
      m.fitBounds([[b.minLon, b.minLat], [b.maxLon, b.maxLat]] as LngLatBoundsLike, { padding: 28, duration: 0 })
    })
    return () => {
      clearTimeout(timer)
      m.remove()
    }
  }, [route, theme])

  return <div ref={box} className="w-full overflow-hidden rounded-2xl border border-line" style={{ height }} role="img" aria-label={`${route.name} on a map`} data-testid="race-course-map" />
}
