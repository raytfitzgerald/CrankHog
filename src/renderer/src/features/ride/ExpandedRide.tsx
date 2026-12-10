import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Minimize2 } from 'lucide-react'
import { isShortcut } from '../../app/hotkeys'
import { pulledPorkOnPage } from '../../brand/hog/pulled-pork-on-page'
import { useRide } from '../../stores/ride'
import { useSettings } from '../../stores/settings'
import { Button } from '../../ui/Button'
import { Segmented } from '../../ui/Segmented'
import { cn } from '../../ui/cn'
import { formatDuration } from '../../ui/format'
import { CueBanner } from './CueBanner'
import { RideButtons } from './RideButtons'
import { useIdle } from '../../ui/use-idle'
import { Cockpit, glass, IntervalCard, RoadAhead } from './ExpandedHud'
import { VIEW_LABELS, type PanelView } from './ride-views'
import { PixelRoadFill } from '../pixel-road/PixelRoad'
import { BubbleFloor } from '../pixel-road/use-bubble-place'

const TileMap = lazy(() => import('../journeys/TileMap').then((m) => ({ default: m.TileMap })))

// The ride panel blown up to the whole window: the map, or in 3D the rider
// (and the coach, where Settings → Coach puts them) seen from behind, or the
// Pixel Road, with the instruments over it (ExpandedHud.tsx): a cockpit
// along the bottom, the interval top centre on a workout, the road ahead top
// right on a journey. What they show is the rider's choice (Settings → Full-window
// view). Mute, lap, pause and finish sit under the view switcher, fading with
// it when the mouse is still. Esc or F goes back to the ride screen.
//
// The Pixel Road's riders ride low in its frame, where the cockpit would cover
// them, so there the cockpit has a bar of its own under the picture, as a
// 16-bit game's numbers do, and the cue banner goes up in the sky, on a solid
// box, under the title and the interval: beside the road ahead, not under it,
// so it stays high. The coach's bubble stays under the controls and the banner
// while there's room over the coach (use-bubble-place). A picture too short to
// spare any sky (a phone held sideways) has the riders up among the controls:
// there the banner goes over the foot of the bar instead, and the coach says
// their lines in it, as on the map and in 3D, with no bubble.
//
// A ride moment taken while it's up is of its own sections (data-snap): on the
// Pixel Road the picture below everything over it, and the cockpit; the map
// and 3D mark none, so they take none (moments/compose.ts).

export function ExpandedRide({ view, views, onView, onClose }: { view: PanelView; views: PanelView[]; onView: (v: PanelView) => void; onClose: () => void }) {
  const course = useRide((s) => s.journeyCourse)
  const tick = useRide((s) => s.plan?.journey ?? null)
  const workout = useRide((s) => s.workout !== null)
  const prefs = useSettings((s) => s.hud.cockpit)
  const idle = useIdle(3_000)
  const [controls, controlsH] = useHeight()
  const road = view === 'road'
  const [scene, sceneH] = useHeight()
  const short = road && sceneH > 0 && sceneH < SHORT_PICTURE
  const { layer, floor, snap } = useBands(`${view} ${prefs.roadAhead} ${short}`)

  // focus comes into the window as it appears, which on the map and in 3D can be after the first render (once the
  // journey's first tick is in), and goes back to the expand button as it closes
  const into = useCallback((el: HTMLDivElement | null) => el?.focus({ preventScroll: true }), [])
  useEffect(
    () => () => {
      if (document.activeElement && document.activeElement !== document.body) return
      document.querySelector<HTMLElement>('[data-testid="ride-expand"]')?.focus({ preventScroll: true })
    },
    [],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Esc that closed the finish dialog (it marks the key handled), or a key pressed in it, stays with the dialog,
      // as Esc that closes the pulled pork stays with that; a held F is one press, not open-close-open
      if (e.defaultPrevented || !isShortcut(e) || pulledPorkOnPage()) return
      if (e.key === 'Escape' || e.key === 'f' || e.key === 'F') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  if (!road && (!course || !tick)) return null
  const cockpit = (
    <div className="pointer-events-auto mx-auto flex w-full max-w-3xl flex-col gap-1.5" data-snap={road || undefined}>
      {!road && <CueBanner solid />}
      <Cockpit idle={idle} />
    </div>
  )
  return createPortal(
    <div
      ref={into}
      tabIndex={-1}
      className={cn('fixed inset-0 z-50 flex flex-col bg-bg text-ink outline-none', idle && 'cursor-none')}
      role="region"
      aria-label="Full-window ride view"
      data-testid="ride-expanded"
      data-view={view}
      data-idle={idle || undefined}
    >
      <div ref={scene} className="relative min-h-0 flex-1">
        {road ? (
          <BubbleFloor.Provider value={floor}>
            <PixelRoadFill bubble={!short} />
            {/* a ride moment's picture of the road: everything below the controls, the cue banner and the road ahead */}
            <div ref={snap} className="pointer-events-none absolute inset-x-0 bottom-0" data-snap data-testid="expanded-snap" />
          </BubbleFloor.Provider>
        ) : (
          <Suspense fallback={<div className="size-full bg-panel-2" />}>
            <TileMap course={course!} tick={tick!} zoom="today" tilt={view === '3d'} height={0} fill labels={!idle} onFail={onClose} />
          </Suspense>
        )}
      </div>
      {road && (
        <div className={cn('relative border-t border-line bg-bg pt-3', SAFE_BAR)} data-testid="expanded-bar">
          {cockpit}
          {short && (
            // over the foot of the cockpit (the workout's profile, or the journey line): never the riders, nor the numbers;
            // stacked over it, or Chrome paints the cockpit's backdrop blur on top
            <div className={cn('pointer-events-none absolute inset-x-0 bottom-0 z-10', SAFE_BAR)}>
              <div className="pointer-events-auto mx-auto w-full max-w-3xl" data-testid="bar-cue">
                <CueBanner solid coachLines />
              </div>
            </div>
          )}
        </div>
      )}

      {/* on the Pixel Road, the cue banner up in the sky with the controls; otherwise the cockpit, along the bottom */}
      <div ref={layer} className={cn('pointer-events-none absolute inset-0 flex flex-col gap-2', SAFE, road ? 'justify-start' : 'justify-between')}>
        {/* a phone: the title and the controls on one row, the interval under them, then the cue banner; wider: the
            interval between them, and the banner under those two, while the controls and the road ahead go down the
            right (two rows, the second sized only by what's left of them, so the banner comes straight under the first) */}
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:grid-rows-[auto_1fr] sm:gap-3">
          <div className="flex min-w-0 flex-col items-start gap-2" data-band>
            <TitleChip />
          </div>
          <div className="col-span-2 row-start-2 flex justify-center sm:col-span-1 sm:col-start-2 sm:row-start-1" data-band>
            {workout && prefs.interval && <IntervalCard />}
          </div>
          <div className="col-start-2 row-start-1 flex flex-col items-end gap-2 sm:col-start-3 sm:row-span-2 sm:row-start-1">
            {/* the view switcher and the ride's buttons: they fade when the mouse is still, and the road ahead slides up into the corner */}
            <div ref={controls} className={cn('flex flex-col items-end gap-2 transition-opacity duration-500', idle ? 'pointer-events-none opacity-0' : 'pointer-events-auto')} data-band>
              <div className="flex items-center gap-2">
                {views.length > 1 && (
                  <div className="rounded-xl bg-panel/85 shadow-lg backdrop-blur-sm">
                    <Segmented
                      ariaLabel="Ride view"
                      value={view}
                      onChange={onView}
                      options={views.map((v) => ({
                        value: v,
                        ...VIEW_LABELS[v],
                      }))}
                    />
                  </div>
                )}
                <Button
                  size="iconSm"
                  variant="secondary"
                  className="bg-panel/85 shadow-lg backdrop-blur-sm"
                  onClick={onClose}
                  aria-label="Leave the expanded view"
                  title="Back to the ride screen (Esc or F)"
                  data-testid="ride-collapse"
                >
                  <Minimize2 className="size-4" />
                </Button>
              </div>
              <div className="flex items-center gap-2" data-testid="expanded-ride-buttons">
                <RideButtons overlay />
              </div>
            </div>
            {prefs.roadAhead && (
              <div
                className="hidden transition-transform duration-500 ease-out motion-reduce:transition-none sm:block"
                // up by the controls and the gap under them (gap-2)
                style={idle ? { transform: `translateY(-${controlsH + 8}px)` } : undefined}
                data-testid="road-ahead-slot"
                data-clear
              >
                <RoadAhead />
              </div>
            )}
          </div>
          {road && !short && (
            <div className="pointer-events-auto col-span-2 row-start-3 mx-auto w-full max-w-3xl sm:col-span-2 sm:col-start-1 sm:row-start-2" data-band>
              <CueBanner solid />
            </div>
          )}
        </div>
        {!road && cockpit}
      </div>
    </div>,
    // in the app's root, whatever the view, so switching views keeps the same elements; and the pulled pork's ripple,
    // which washes over the app, takes the Pixel Road with it
    document.getElementById('root') ?? document.body,
  )
}

/**
 * A picture shorter than this, px, has no sky to spare: drawn at one CSS pixel per art pixel (a phone held sideways),
 * the riders come up among the controls and the interval, with no room for the banner or the bubble between.
 */
const SHORT_PICTURE = 260

/** The window's edges, clear of a phone's notch and home indicator. */
const SAFE = 'pt-[max(0.75rem,env(safe-area-inset-top))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))]'
const SAFE_BAR = 'pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))]'

/** An element's height as it changes, px, through a ref that follows the element when it's replaced. */
function useHeight(): [(el: HTMLElement | null) => void, number] {
  const [el, setEl] = useState<HTMLElement | null>(null)
  const [height, setHeight] = useState(0)
  useEffect(() => {
    if (!el) return
    // told once straight away, then on every change
    const watch = new ResizeObserver(() => setHeight(el.offsetHeight))
    watch.observe(el)
    return () => watch.disconnect()
  }, [el])
  return [setEl, height]
}

/** How far down an element reaches from the top of the layer it's in, px (0 when it shows nothing). */
const reach = (el: HTMLElement): number => (el.offsetHeight > 0 ? el.offsetTop + el.offsetHeight : 0)

/**
 * Measures, as they come and go, how far down the window the controls and the cue banner reach (`data-band`, in the
 * layer over the picture), which the coach's bubble stays under (`floor`), and with the road ahead too (`data-clear`),
 * where a ride moment's picture of the road starts (`snap`'s top). By layout, not on screen, so the road ahead sliding
 * up as the controls fade changes nothing. Found again when what's in the layer changes (`shape`): the view, the road
 * ahead turned on or off, or the banner moving to the bar.
 */
function useBands(shape: string) {
  const [layer, setLayer] = useState<HTMLElement | null>(null)
  const floor = useRef(0)
  const snap = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!layer) return
    const band = [...layer.querySelectorAll<HTMLElement>('[data-band]')]
    const clear = [...layer.querySelectorAll<HTMLElement>('[data-clear]')]
    const measure = () => {
      const under = Math.max(0, ...band.map(reach))
      floor.current = under
      if (snap.current) snap.current.style.top = `${Math.max(under, ...clear.map(reach))}px`
    }
    const watch = new ResizeObserver(measure)
    for (const el of [layer, ...band, ...clear]) watch.observe(el)
    return () => watch.disconnect()
  }, [layer, shape])
  return { layer: setLayer, floor, snap }
}

function TitleChip() {
  const name = useRide((s) => s.snapshot?.name ?? s.workout?.plan.name ?? s.journeyCourse?.name ?? '')
  const elapsed = useRide((s) => s.snapshot?.elapsedS ?? 0)
  const remaining = useRide((s) => s.plan?.remainingS ?? null)
  const active = useRide((s) => s.active)
  const state = useRide((s) => s.snapshot?.state ?? 'idle')
  return (
    <div className={cn(glass, 'pointer-events-auto flex max-w-full items-center gap-1.5 px-3 py-1 text-xs')} data-testid="expanded-title">
      {/* the recording bar's dot: recording, paused (and said so, as the buttons fade), or waiting for the first pedal stroke */}
      {active && (
        <span
          className={cn('size-2 shrink-0 rounded-full', state === 'waiting' ? 'bg-ink-faint' : state === 'paused' ? 'bg-warn' : 'animate-pulse bg-bad')}
          title={state === 'waiting' ? 'Start pedaling to begin' : state === 'paused' ? 'Paused' : 'Recording'}
        />
      )}
      {active && state === 'paused' && <span className="shrink-0 font-semibold text-warn">Paused ·</span>}
      <span className="truncate">
        <span className="font-semibold">{name}</span>
        <span className="tabular text-ink-dim">
          {' '}
          · {formatDuration(elapsed)}
          {remaining !== null && ` · ${formatDuration(remaining)} to go`}
        </span>
      </span>
    </div>
  )
}
