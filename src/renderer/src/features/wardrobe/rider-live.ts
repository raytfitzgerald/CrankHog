import * as THREE from 'three'
import type { Look } from '@core/wardrobe'
import { disposeTree } from '../journeys/rider/dispose'
import { currentPace } from '../journeys/frame-pace'
import { RiderRig } from '../journeys/rider/rider-rig'
import { Extras3D, needsExtras, setParticleViewport } from '../journeys/rider/wardrobe/extras-3d/frame'
import { shopFraming, VIEWS } from './rider-still'

// The Locker's and the Trough's picture of the rider on the bike in 3D, under
// the avatar: pedalling along at an easy pace, as the Pixel Road's picture
// beside it rides along, with what rides with them (the bits, the wheels, a
// pet, a trail, an aura) doing what it does. The three-quarter view the stills
// take (rider-still.ts), on a road whose centre line streams by. It draws about
// 30 times a second while it's on screen and the window is up, and holds still
// under Reduce Motion: the rider mid-stroke, as the still was.

export interface RidingView {
  /** Dresses the rider in a look; the newest asked for wins. */
  setLook(look: Look): Promise<void>
  /** Stops drawing while off screen; resumes. */
  setPaused(paused: boolean): void
  dispose(): void
}

/** An easy ride on the flat. */
const RIDE = { cadence: 85, speedMps: 7, standing: false, grip: 'hoods' as const, effort: 0.7 }
/** About 30 frames a second: plenty for pedalling, and half the GPU's work of every frame. */
const FRAME_MS = 33
/** The centre line's dashes: how long, the gap between, and how far out from the rider's line, m. */
const DASH_M = 1.2
const DASH_EVERY_M = 3
const LINE_X = 0.85
const DASHES = 9

export async function createRidingView(canvas: HTMLCanvasElement, look: Look, opts: { reduceMotion?: boolean } = {}): Promise<RidingView> {
  const still = opts.reduceMotion === true
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' })
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#9cc7ec')
  scene.add(new THREE.HemisphereLight('#dfeeff', '#56603f', 2.1))
  const sun = new THREE.DirectionalLight('#fff4e0', 2.4)
  sun.position.set(-0.5, 1, 0.3)
  scene.add(sun)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: '#4a4d52', roughness: 0.9 }))
  ground.rotation.x = -Math.PI / 2
  scene.add(ground)
  // the centre line, streaming back past the rider (one geometry and one material for all of it)
  const line = new THREE.Group()
  const dash = new THREE.PlaneGeometry(0.08, DASH_M)
  dash.rotateX(-Math.PI / 2)
  const paint = new THREE.MeshStandardMaterial({ color: '#e8e2cc', roughness: 0.8 })
  for (let i = 0; i < DASHES; i++) {
    const m = new THREE.Mesh(dash, paint)
    m.position.set(LINE_X, 0.003, (i - DASHES / 2) * DASH_EVERY_M)
    line.add(m)
  }
  scene.add(line)
  const camera = new THREE.PerspectiveCamera(30, 4 / 3, 0.05, 100)

  let rig: RiderRig | null = null
  let extras: Extras3D | null = null
  let shown: Look = look
  let paused = false
  let disposed = false
  let raf = 0
  let last = performance.now()
  let drawn = -Infinity
  /** How far the road has gone by, m, for the centre line. */
  let rolled = 0
  const drawing = new THREE.Vector2()

  const size = () => {
    const w = Math.max(1, canvas.clientWidth)
    const h = Math.max(1, canvas.clientHeight)
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  size()

  /** The three-quarter view, stood back for a shop bike's size. */
  const aim = () => {
    const v = VIEWS.three
    const fit = rig ? shopFraming(shown, rig) : null
    const { pos, target } = fit ? fit(v) : { pos: new THREE.Vector3(...v.pos), target: new THREE.Vector3(...v.target) }
    camera.position.copy(pos)
    camera.lookAt(target)
  }

  const frame = (now: number) => {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000))
    last = now
    if (rig) {
      if (still) {
        // mid-stroke, with the near (left) pedal coming over the top, as the still had it
        Object.assign(rig as unknown as { crank: number; crankRate: number }, { crank: 0.9, crankRate: 0 })
        rig.update(0.001, { ...RIDE, cadence: 0.0001, speedMps: 0, still: true })
      } else rig.update(dt, { ...RIDE, preview: true })
    }
    // off the bike there's nothing to react to: everything shows what it does on a loop (held still under Reduce Motion)
    extras?.update(still ? 0 : dt, { speedMps: RIDE.speedMps, effort: 0, gradePct: 0, moving: !still, still, preview: true })
    if (!still) {
      rolled = (rolled + RIDE.speedMps * dt) % DASH_EVERY_M
      line.position.z = -rolled
    }
    aim()
    setParticleViewport(renderer.getDrawingBufferSize(drawing).y)
    renderer.render(scene, camera)
    if (extras) extras.drawPasses(renderer, scene, camera)
  }

  const loop = (now: number) => {
    raf = 0
    if (disposed || paused) return
    // nothing drawn while the window is minimized or hidden (the Mac app's page can't tell by itself), the loop waiting
    if (now - drawn >= FRAME_MS && currentPace() !== 'paused') {
      drawn = now
      frame(now)
    }
    if (!still) raf = requestAnimationFrame(loop)
  }
  /** Draws again: the loop if it's stopped, or the one frame Reduce Motion gets. */
  const kick = () => {
    if (disposed || paused || raf) return
    last = performance.now()
    drawn = -Infinity
    raf = requestAnimationFrame(loop)
  }
  const resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => (size(), kick())) : null
  resize?.observe(canvas)

  let wanted = 0
  const build = async (l: Look) => {
    const ticket = ++wanted
    const next = await RiderRig.create({ jersey: l.jersey.base, shorts: l.pants.base, skin: l.body.skin, helmet: l.helmet.shell, frame: l.bike.colour }, l)
    if (disposed || ticket !== wanted) {
      next.dispose()
      return
    }
    // the wardrobe's extras, hung on the rig in its rest pose before it rides
    const nextExtras = needsExtras(l) ? new Extras3D(next) : null
    nextExtras?.wear(l)
    extras?.dispose()
    rig?.dispose()
    rig = next
    extras = nextExtras
    shown = l
    scene.add(next.root)
    if (nextExtras) scene.add(nextExtras.group)
    // settled into the saddle before the first frame shows
    for (let i = 0; i < 4; i++) next.update(0.25, { ...RIDE, cadence: 0, speedMps: 0 })
    kick()
  }
  try {
    await build(look)
  } catch (e) {
    disposed = true
    resize?.disconnect()
    disposeTree(scene)
    renderer.dispose()
    renderer.forceContextLoss()
    throw e
  }

  return {
    setLook: (l) => build(l).catch((e: unknown) => console.error('[wardrobe] the 3D rider could not be dressed', e)),
    setPaused(p) {
      paused = p
      if (p && raf) {
        cancelAnimationFrame(raf)
        raf = 0
      }
      kick()
    },
    dispose() {
      if (disposed) return
      disposed = true
      if (raf) cancelAnimationFrame(raf)
      resize?.disconnect()
      extras?.dispose()
      extras = null
      rig?.dispose()
      rig = null
      disposeTree(scene)
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
