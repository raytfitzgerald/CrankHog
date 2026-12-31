// The finish screen's picture (December 2026, Jackson's ask): the rider on the couch in their own outfit, their bike
// against the wall with the towel on it, their pet curled up asleep on the rug by their feet, and any friends who rode
// along squeezed in beside them in theirs. On the road's own rig and the avatar's face, so whatever the wardrobe wears shows here too.
// Every 15 s or so the rider glances over at the bike, and away again. Under Reduce Motion it's a still.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import type { Clarity, CouchArm, CouchPose } from '@core/ride/clarity'
import { PET_FULL, type Look } from '@core/wardrobe'
import { Figure, fitDistance, kitOf } from '../../avatar/avatar-3d'
import { bannerWear, dropItemLights, seenBox } from '../../community/crew/crew-banner-3d'
import { dropFrame, nextDecorationFrame } from '../../journeys/next-frame'
import { disposeTree } from '../../journeys/rider/dispose'
import { RiderRig } from '../../journeys/rider/rider-rig'
import { Extras3D, needsExtras, prepareExtras, setParticleViewport } from '../../journeys/rider/wardrobe/extras-3d/frame'
import { PetActs3D } from '../../journeys/rider/wardrobe/extras-3d/pet-acts-3d'
import { curlUp, posedBox } from '../../journeys/rider/wardrobe/extras-3d/pets/curl'
import { MAKERS, type PetId } from '../../journeys/rider/wardrobe/extras-3d/pets/makers'
import { pourPet } from '../../journeys/rider/wardrobe/extras-3d/pets/pour'
import { buildRoom } from './room'

export interface CouchSitter {
  look: Look
  pose: CouchPose
}

export interface CouchPlan {
  clarity: Pick<Clarity, 'sky' | 'many'>
  /** The rider first, then the friends. */
  sitters: readonly CouchSitter[]
}

export interface CouchScene {
  show(plan: CouchPlan): Promise<void>
  setPaused(paused: boolean): void
  dispose(): void
}

type V3 = readonly [number, number, number]
const X = new THREE.Vector3(1, 0, 0)
const Y = new THREE.Vector3(0, 1, 0)
const Z = new THREE.Vector3(0, 0, 1)

/** The cushions' top, m. */
const SEAT = 0.44
/** Where the hand, the elbow's bend and the fingers go for the right arm, in the sitter's frame; the left mirrors x. */
const ARMS: Record<CouchArm, { hand: V3; elbow: V3; fingers: V3; curl: number }> = {
  back: { hand: [-0.6, 0.925, -0.25], elbow: [-0.3, -1, -0.4], fingers: [-1, -0.25, 0.35], curl: 0.2 },
  lap: { hand: [-0.27, 0.655, 0.3], elbow: [-1, 0.1, -0.5], fingers: [0.35, -0.3, 1], curl: 0.3 },
  limp: { hand: [-0.36, 0.5, 0.1], elbow: [-1, 0.2, -0.6], fingers: [-0.2, -0.25, 1], curl: 0.25 },
  belly: { hand: [-0.03, 0.72, 0.17], elbow: [-1, -0.1, 0.1], fingers: [1, -0.05, 0.15], curl: 0.15 },
  // from the head itself, wherever the slump has left it
  head: { hand: [-0.1, -0.035, 0.17], elbow: [-0.8, -1, 0.3], fingers: [0.62, 0.78, 0], curl: 0.2 },
}

/** Where one, two or three sit along the couch, m, the rider first. */
const SEATS: Record<number, readonly number[]> = { 1: [0.02], 2: [-0.42, 0.42], 3: [-0.64, 0.02, 0.66] }
export const COUCH_SEATS = 3

const FRAME_MS = 30
const FOV = 26
/** The bike against the wall: no longer or taller than this, m (a tandem, a horse, a chariot come in a size smaller). */
const BIKE_AT = { x: 1.72, z: 0.12, turn: -0.95, long: 1.95, tall: 1.35 }
/** The pet, asleep on the rug by the rider's feet, whoever it is (a dragon comes in a size smaller). */
const PET_SPOT = { x: -0.84, z: 0.98 }
/** The most of the rug it takes up, m: as it starts, and once its treats have filled it out (core/wardrobe/pet-growth.ts). */
const PET_ROOM = { from: 0.78, to: 1.02 }
/** Curled up, a small one would be lost down there: it's shown bigger than on the road, less so the bigger it is. */
const near = (size: number): number => 1 + 0.8 * Math.max(0, 1 - size / 0.9)
/** Treats grow a pet up to four times its size; a living room has room for this much. */
const PET_MOST = 2.2

const SITTING = { speedMps: 0, effort: 0, gradePct: 0, moving: false, still: false, preview: true, noFire: true }
const SITTING_STILL = { ...SITTING, still: true }

/** White in the middle, black by the edge. */
function softEdge(): THREE.Texture {
  const n = 32
  const px = new Uint8Array(n * n * 4)
  for (let i = 0; i < n * n; i++) {
    const d = Math.hypot((i % n) / (n - 1) - 0.5, Math.floor(i / n) / (n - 1) - 0.5) * 2
    px.fill(255 * (1 - THREE.MathUtils.smoothstep(d, 0.35, 1)), i * 4, i * 4 + 4)
  }
  const t = new THREE.DataTexture(px, n, n)
  t.magFilter = t.minFilter = THREE.LinearFilter
  t.needsUpdate = true
  return t
}

interface Sat {
  rig: RiderRig
  figure: Figure
  extras: Extras3D | null
  pose: CouchPose
  x: number
  tight: boolean
  seed: number
  steam: THREE.Sprite[]
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

/** Two glances in half a minute, 0 to 1. */
const glance = (t: number): number => {
  const g = (t + 6) % 15
  return THREE.MathUtils.smoothstep(g, 9.5, 10.1) * (1 - THREE.MathUtils.smoothstep(g, 12.2, 12.6))
}

function steamTexture(): THREE.Texture {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')
  if (g) {
    const q = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    q.addColorStop(0, 'rgba(255,255,255,.55)')
    q.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = q
    g.fillRect(0, 0, 64, 64)
  }
  return new THREE.CanvasTexture(c)
}

/** What's inside the couch, seat and front, isn't drawn: a cloak or a tunic hangs where the cushion is. */
const IN_COUCH = [new THREE.Plane(Y, -(SEAT - 0.02)), new THREE.Plane(Z, -0.42)]

function satOn(root: THREE.Object3D): void {
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material
    if (m) for (const x of [m].flat()) Object.assign(x, { clippingPlanes: IN_COUCH, clipIntersection: true })
  })
}

/** Shadows from and onto everything solid under `root`. */
function shaded(root: THREE.Object3D): void {
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh || (Array.isArray(m.material) ? m.material : [m.material]).some((x) => x.transparent)) return
    m.castShadow = m.receiveShadow = true
    // a body slumped is well away from where its modelled bounds say it is
    if ((o as THREE.SkinnedMesh).isSkinnedMesh) o.frustumCulled = false
  })
}

/**
 * Draws into `canvas` (sized by CSS; follows devicePixelRatio, capped at 2).
 * `onLost` when the graphics are taken away.
 */
export function createCouchScene(canvas: HTMLCanvasElement, opts: { still: boolean; onLost?: () => void }): CouchScene {
  const { still } = opts
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.localClippingEnabled = true
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const studio = new RoomEnvironment()
  const env = pmrem.fromScene(studio, 0.04)
  studio.dispose()
  pmrem.dispose()
  scene.environment = env.texture
  const camera = new THREE.PerspectiveCamera(FOV, 2, 0.1, 40)
  const room = buildRoom(scene)
  const steam = steamTexture()

  let sat: Sat[] = []
  let bike: THREE.Object3D | null = null
  let pet: { acts: PetActs3D; holder: THREE.Group; breathe: (t: number) => void } | null = null
  let ticket = 0
  let gone = false
  let paused = false
  let raf = 0
  let last = 0
  let clock = 0

  const sit = (s: Sat, t: number, dt: number) => {
    const { rig, pose } = s
    const at = t + s.seed * 2.3
    const breath = still ? 0 : Math.sin((at / 4.2) * Math.PI * 2)
    const g = still ? 0 : glance(at)
    const yaw = pose.yaw * (1 - g) + 42 * g
    const pitch = pose.pitch * (1 - g)
    const knees = s.tight ? 0.62 : 1
    rig.posed(() => {
      rig.toRest()
      const hip = rig.bone('pelvis').getWorldPosition(v(0, 0, 0))
      rig.model.position.set(0, SEAT + 0.075 - hip.y, 0.2 - hip.z)
      rig.root.updateMatrixWorld(true)
      rig.turnBone('pelvis', X, -56)
      rig.turnBone('spine_01', X, 20)
      rig.turnBone('spine_02', X, 21 + breath * 0.5 + pose.lean * 0.5)
      rig.turnBone('spine_03', X, 15 - breath * 1.1 + pose.lean * 0.5)
      rig.turnBone('clavicle_l', Z, breath * 0.9 - 7)
      rig.turnBone('clavicle_r', Z, 7 - breath * 0.9)
      rig.turnBone('neck_01', X, pitch * 0.5 + 3)
      rig.turnBone('Head', X, pitch * 0.5)
      rig.turnBone('neck_01', Y, yaw * 0.4)
      rig.turnBone('Head', Y, yaw * 0.6)
      rig.turnBone('Head', Z, pose.tilt)
      for (const [side, sx] of [['l', 1], ['r', -1]] as const) {
        const ankle = v(sx * (0.12 + 0.2 * knees) * 1.12, 0.085, 0.62 + (sx > 0 ? 0.07 : 0))
        rig.reach('leg', side, ankle, v(sx * 0.8 * knees, 1, 0.5), ankle.clone().add(v(sx * 0.055, -0.058, 0.12)))
        const which = sx > 0 ? pose.left : pose.right
        const arm = ARMS[which]
        const mirrored = (p: V3) => v(-sx * p[0], p[1], p[2])
        const hand = mirrored(arm.hand)
        hand.y += breath * 0.004
        if (which === 'head') hand.add(rig.bone('Head').getWorldPosition(v(0, 0, 0)))
        rig.curlHand(side, arm.curl)
        rig.reach('arm', side, hand, mirrored(arm.elbow), hand.clone().add(mirrored(arm.fingers).normalize().multiplyScalar(0.1)))
      }
    })
    rig.root.position.set(s.x, 0, 0)
    rig.root.updateMatrixWorld(true)
    const blink = !still && at % 5.1 < 0.16
    s.figure.face.set(blink ? 'closed' : g > 0.5 ? 'open' : pose.eyes, 'flat', dt)
    rig.animateExtras(dt, 0, 0)
    s.extras?.update(still ? 0 : dt, still ? SITTING_STILL : SITTING)
    const top = rig.overHead(v(0, 0, 0))
    s.steam.forEach((p, i) => {
      const k = still ? 0.3 + i * 0.15 : (at / 4.5 + i / s.steam.length) % 1
      p.position.set(top.x + Math.sin(k * 5 + i * 2) * 0.05 + (i - 2) * 0.02, top.y - 0.07 + k * 0.36, top.z - 0.02)
      p.scale.setScalar(0.07 + k * 0.17)
      p.material.opacity = Math.sin(k * Math.PI) * 0.28
    })
  }

  const size = () => {
    const w = canvas.clientWidth || 1
    const h = canvas.clientHeight || 1
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    // wide, the words have the left of the picture; narrow, the couch fills it
    const wide = camera.aspect > 1.35
    const many = sat.length > 1
    const x = wide ? -0.44 : many ? -0.22 : -0.36
    camera.position.set(x + 0.1, 1.28, fitDistance(FOV, camera.aspect, wide ? 2 : 1.7, wide ? 4.68 : many ? 2.75 : 2.6))
    camera.lookAt(x, wide ? 0.86 : 0.76, 0)
    camera.updateProjectionMatrix()
    setParticleViewport(h * renderer.getPixelRatio())
  }

  const draw = (dt: number) => {
    clock += dt
    for (const s of sat) sit(s, clock, dt)
    if (!still) pet?.breathe(clock)
    renderer.render(scene, camera)
  }

  const loop = (now: number) => {
    raf = 0
    if (gone || paused || still) return
    raf = nextDecorationFrame(loop, FRAME_MS)
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0
    last = now
    draw(dt)
  }
  /** Draws from here on, or once when it's a still. */
  const kick = () => {
    if (gone || sat.length === 0) return
    if (still) return draw(1)
    last = 0
    if (!raf && !paused) raf = nextDecorationFrame(loop)
  }

  /** Lets go of who's here. */
  const clear = () => {
    room.towel.removeFromParent()
    if (pet) {
      pet.acts.dispose()
      pet.holder.removeFromParent()
      disposeTree(pet.holder)
      pet = null
    }
    for (const s of sat) {
      s.extras?.dispose()
      for (const p of s.steam) {
        p.removeFromParent()
        p.material.dispose()
      }
      s.rig.dispose()
    }
    sat = []
    if (bike) {
      bike.removeFromParent()
      disposeTree(bike)
    }
    bike = null
  }

  /** The rider's pet, curled up asleep on the rug by their feet; none when it can't be built (the rider sits without it). */
  const buildPet = (look: Look) => {
    const id = `pet.${look.pet.kind}`
    if (!(id in MAKERS)) return null
    const holder = new THREE.Group()
    const acts = new PetActs3D(holder)
    try {
      const made = pourPet(id as PetId, false)
      const curled = curlUp(id, made)
      // its hat, its crown and the size its treats have made it
      acts.wear(id, curled.obj, made.head, look.pet.hat, false, look.pet.fed ?? 0)
      acts.apply(null, true, made.head, false, PET_MOST)
      const dim = posedBox(holder).getSize(v(0, 0, 0))
      const room = PET_ROOM.from + (PET_ROOM.to - PET_ROOM.from) * Math.min(1, (look.pet.fed ?? 0) / PET_FULL)
      const across = Math.max(dim.x, dim.z)
      const k = Math.min(near(across), room / across, (room * 0.5) / dim.y)
      holder.scale.setScalar(k)
      holder.position.set(PET_SPOT.x, 0.024, PET_SPOT.z)
      shaded(holder)
      // the lamp is across the room: where it lies on the rug is dark under it, and a little light falls on its face
      const under = new THREE.Mesh(new THREE.PlaneGeometry(dim.x * 1.15, dim.z * 1.2), new THREE.MeshBasicMaterial({ color: '#1a0a06', alphaMap: softEdge(), transparent: true, opacity: 0.75, depthWrite: false }))
      under.rotation.x = -Math.PI / 2
      under.position.y = 0.004 / k
      const glow = new THREE.PointLight('#ffe6c8', 1.1, 2)
      glow.position.set(-0.15 / k, 0.85 / k, 0.95 / k)
      holder.add(under, glow)
      return { acts, holder, breathe: curled.breathe }
    } catch (e) {
      console.warn('[clarity] the pet could not be built', e)
      acts.dispose()
      disposeTree(holder)
      return null
    }
  }

  /** Takes the bike off its rider and leaves it against the wall, the towel over its bars. */
  const parkBike = (rig: RiderRig) => {
    const b = rig.bikeGroup
    const bar = rig.barPoint.clone()
    b.removeFromParent()
    b.position.set(0, 0, 0)
    b.quaternion.identity()
    b.scale.setScalar(1)
    const box = seenBox(b, new THREE.Box3())
    const long = box.max.z - box.min.z
    const k = Math.min(1, BIKE_AT.long / long, BIKE_AT.tall / box.max.y)
    b.scale.setScalar(k)
    // a long one stands with its middle where a road bike's would be
    const off = v(0, 0, (-(box.max.z + box.min.z) / 2) * k).applyAxisAngle(Y, BIKE_AT.turn)
    b.position.set(BIKE_AT.x + off.x, 0, BIKE_AT.z + off.z)
    b.rotation.set(0, BIKE_AT.turn, 0)
    b.add(room.towel)
    room.towel.position.copy(bar).add(v(-0.09, 0.025, 0))
    shaded(b)
    scene.add(b)
    return b
  }

  const seat = async (one: CouchSitter, i: number, of: number): Promise<Sat> => {
    // no trail or glow in a living room, and the pet has a spot of its own
    const worn: Look = i === 0 ? { ...bannerWear(one.look), bits: one.look.bits, wheels: one.look.wheels } : bannerWear(one.look)
    const rig = await RiderRig.create(kitOf(worn), worn, { closeUp: true, petAside: true })
    const figure = new Figure(rig, worn)
    let extras: Extras3D | null = null
    if (needsExtras(worn)) {
      extras = new Extras3D(rig)
      extras.wear(worn)
      dropItemLights(rig.root, extras.group)
    }
    const puffs = Array.from({ length: 5 }, () => new THREE.Sprite(new THREE.SpriteMaterial({ map: steam, transparent: true, depthWrite: false })))
    return { rig, figure, extras, pose: one.pose, x: SEATS[of]![i]!, tight: of > 1, seed: i, steam: puffs }
  }

  const onLost = (e: Event) => {
    e.preventDefault()
    if (!gone) opts.onLost?.()
  }
  canvas.addEventListener('webglcontextlost', onLost)
  const resized = new ResizeObserver(() => {
    if (gone) return
    size()
    if (sat.length > 0 && (still || paused)) draw(0)
  })
  resized.observe(canvas)

  return {
    async show(plan) {
      const mine = ++ticket
      const people = plan.sitters.slice(0, COUCH_SEATS)
      const [next] = await Promise.all([Promise.all(people.map((p, i) => seat(p, i, people.length))), prepareExtras(people[0]!.look)])
      if (gone || mine !== ticket) {
        for (const s of next) {
          s.extras?.dispose()
          s.rig.dispose()
        }
        return
      }
      clear()
      sat = next
      next.forEach((s, i) => {
        if (s.rig.shadow) s.rig.shadow.visible = false
        if (i === 0) {
          pet = buildPet(people[0]!.look)
          bike = parkBike(s.rig)
        } else s.rig.bikeGroup.visible = false
        shaded(s.rig.root)
        satOn(s.rig.root)
        if (s.extras) satOn(s.extras.group)
        scene.add(s.rig.root, ...s.steam)
        if (s.extras) scene.add(s.extras.group)
      })
      if (pet) scene.add(pet.holder)
      size()
      // posed once first, so the lamp's shadows are of people sitting down
      for (const s of sat) sit(s, clock, 1)
      room.set(plan.clarity.sky, plan.clarity.many)
      draw(0)
      kick()
    },
    setPaused(on) {
      if (paused === on) return
      paused = on
      if (on) {
        dropFrame(raf)
        raf = 0
      } else kick()
    },
    dispose() {
      if (gone) return
      gone = true
      dropFrame(raf)
      resized.disconnect()
      canvas.removeEventListener('webglcontextlost', onLost)
      clear()
      disposeTree(room.towel)
      room.dispose()
      disposeTree(scene)
      steam.dispose()
      env.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
